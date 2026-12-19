<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BookingServiceSelector from '../components/booking/BookingServiceSelector.vue'
import BookingCalendar from '../components/booking/BookingCalendar.vue'
import BookingTimeSlots from '../components/booking/BookingTimeSlots.vue'
import BookingCustomerForm from '../components/booking/BookingCustomerForm.vue'
import BookingConfirmation from '../components/booking/BookingConfirmation.vue'
import {
  createBookingClientId,
  createBookingId,
  createClientRecord,
  formatDuration,
  formatPhone,
  getAvailableSlots,
  getDaySlots,
  getProcedureDuration,
  isValidFullName,
  loadBookingAppointments,
  loadBookingClients,
  loadBookingProcedures,
  normalizeFullName,
  normalizePhone,
  saveBookingAppointments,
  saveBookingClients,
  toLocalISO,
} from '../utils/bookingStorage'
import { AVAILABILITY_STORAGE_KEY, loadAvailabilitySettings } from '../utils/availabilitySettings'

const procedures = ref(loadBookingProcedures())
const appointments = ref(loadBookingAppointments())
const clients = ref(loadBookingClients())
const availabilitySettings = ref(loadAvailabilitySettings())

const selectedProcedureIds = ref([])
const selectedDate = ref('')
const selectedTime = ref('')
const customerName = ref('')
const customerPhone = ref('')
const selectedClient = ref(null)
const suggestionsOpen = ref(true)
const formError = ref('')
const pageError = ref('')
const saving = ref(false)
const completedBooking = ref(null)
const timeSlotsSection = ref(null)

const selectedProcedures = computed(() => {
  const ids = new Set(selectedProcedureIds.value.map(String))
  return procedures.value.filter((item) => ids.has(String(item.id)))
})

const totalDuration = computed(() => getProcedureDuration(selectedProcedures.value))
const totalPrice = computed(() => selectedProcedures.value.reduce((sum, item) => sum + (Number(item.preco) || 0), 0))

// Inclui horários livres e bloqueados para que a cliente entenda os intervalos ocupados.
const daySlots = computed(() => selectedDate.value && totalDuration.value > 0
  ? getDaySlots(selectedDate.value, totalDuration.value, appointments.value, new Date(), availabilitySettings.value)
  : [])
const availableSlots = computed(() => daySlots.value.filter((slot) => slot.available))
const selectedSlot = computed(() => daySlots.value.find((slot) => slot.value === selectedTime.value && slot.available) || null)

const suggestions = computed(() => {
  const term = normalizeFullName(customerName.value)
  if (selectedClient.value || term.length < 3) return []
  return clients.value
    .filter((client) => normalizeFullName(client.nome).includes(term))
    .sort((a, b) => normalizeFullName(a.nome).localeCompare(normalizeFullName(b.nome), 'pt-BR'))
    .slice(0, 5)
})

const progress = computed(() => {
  let score = 0
  if (selectedProcedures.value.length) score++
  if (selectedDate.value && selectedTime.value && selectedSlot.value) score++
  if (isValidFullName(customerName.value) && normalizePhone(customerPhone.value).length >= 10) score++
  return score
})

function refreshStorage() {
  procedures.value = loadBookingProcedures()
  appointments.value = loadBookingAppointments()
  clients.value = loadBookingClients()
  availabilitySettings.value = loadAvailabilitySettings()
}

function handleStorage(event) {
  if (!event.key || [
    'agenda_rosa_v1',
    'studio_s_procedimentos_demo_v1',
    'studio_s_clients_v1',
    AVAILABILITY_STORAGE_KEY,
  ].includes(event.key)) {
    refreshStorage()
  }
}

function handleAvailabilityUpdated(event) {
  // Atualiza imediatamente quando as configurações são salvas nesta mesma aba.
  availabilitySettings.value = event?.detail || loadAvailabilitySettings()
  if (selectedDate.value && selectedTime.value) {
    const freshSlots = getDaySlots(
      selectedDate.value,
      totalDuration.value,
      appointments.value,
      new Date(),
      availabilitySettings.value,
    )
    if (!freshSlots.some((slot) => slot.value === selectedTime.value && slot.available)) {
      selectedTime.value = ''
    }
  }
}

function handleWindowFocus() {
  // Ao voltar para a página, busca novamente as configurações persistidas.
  refreshStorage()
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') refreshStorage()
}

function onNameInput(value) {
  const formatted = String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/^\s+/, '')
    .toLocaleUpperCase('pt-BR')
  customerName.value = formatted
  suggestionsOpen.value = true
  formError.value = ''

  if (selectedClient.value && normalizeFullName(formatted) !== normalizeFullName(selectedClient.value.nome)) {
    selectedClient.value = null
    customerPhone.value = ''
  }
}

function onPhoneInput(value) {
  customerPhone.value = formatPhone(value)
  formError.value = ''
}

function chooseExistingClient(client) {
  selectedClient.value = client
  customerName.value = normalizeFullName(client.nome)
  customerPhone.value = formatPhone(client.telefone)
  suggestionsOpen.value = false
  formError.value = ''
}

function clearExistingClient() {
  selectedClient.value = null
  customerPhone.value = ''
  suggestionsOpen.value = true
}

// Alterar serviços recalcula os horários, mas preserva o dia escolhido.
watch(selectedProcedureIds, () => {
  selectedTime.value = ''
  pageError.value = ''
}, { deep: true })

watch(selectedDate, async (date) => {
  selectedTime.value = ''
  if (!date) return

  await nextTick()
  timeSlotsSection.value?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
})

watch(daySlots, (slots) => {
  if (!selectedTime.value) return
  const selected = slots.find((slot) => slot.value === selectedTime.value)
  if (!selected?.available) selectedTime.value = ''
})

function validateCustomer() {
  if (!isValidFullName(customerName.value)) {
    formError.value = 'Informe seu nome completo, com pelo menos nome e sobrenome.'
    return false
  }

  const phoneDigits = normalizePhone(customerPhone.value)
  if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
    formError.value = 'Informe um telefone válido com DDD.'
    return false
  }

  const existingByPhone = clients.value.find((client) => normalizePhone(client.telefone) === phoneDigits)
  if (existingByPhone && selectedClient.value?.id !== existingByPhone.id) {
    if (normalizeFullName(existingByPhone.nome) !== normalizeFullName(customerName.value)) {
      formError.value = 'Este telefone já está associado a outro cadastro. Confira o nome ou entre em contato com o Studio.'
      return false
    }
    selectedClient.value = existingByPhone
  }

  if (selectedClient.value && normalizePhone(selectedClient.value.telefone) !== phoneDigits) {
    formError.value = 'O telefone não corresponde ao cadastro selecionado.'
    return false
  }

  formError.value = ''
  return true
}

function getOrCreateClient() {
  const phoneDigits = normalizePhone(customerPhone.value)
  const normalizedName = normalizeFullName(customerName.value)
  const byPhone = clients.value.find((client) => normalizePhone(client.telefone) === phoneDigits)

  if (selectedClient.value) return selectedClient.value
  if (byPhone) return byPhone

  const newClient = createClientRecord({
    id: createBookingClientId(),
    nome: normalizedName,
    telefone: customerPhone.value,
  })

  const updatedClients = [...clients.value, newClient]
  if (!saveBookingClients(updatedClients)) {
    throw new Error('Não foi possível salvar seus dados. Tente novamente.')
  }
  clients.value = updatedClients
  return newClient
}

function bookAppointment() {
  pageError.value = ''
  refreshStorage()

  if (!selectedProcedures.value.length) {
    pageError.value = 'Selecione pelo menos um serviço.'
    return
  }
  if (!selectedDate.value || !selectedTime.value || !selectedSlot.value) {
    pageError.value = 'Escolha uma data e um horário disponível.'
    return
  }
  if (!validateCustomer()) return

  // Reconsulta e valida o intervalo imediatamente antes de gravar.
  const latestSlots = getAvailableSlots(
    selectedDate.value,
    totalDuration.value,
    appointments.value,
    new Date(),
    availabilitySettings.value,
  )
  const latestSlot = latestSlots.find((slot) => slot.value === selectedTime.value)
  if (!latestSlot) {
    selectedTime.value = ''
    pageError.value = 'Esse horário acabou de ficar indisponível. Escolha outro horário.'
    return
  }

  saving.value = true
  try {
    const client = getOrCreateClient()
    const start = latestSlot.start
    const end = latestSlot.end
    const selected = selectedProcedures.value.map((item) => ({ ...item }))
    const appointment = {
      id: createBookingId(),
      cliente: client.nome,
      clienteId: client.id,
      telefone: client.telefone,
      procedimentos: selected,
      servico: selected.map((item) => item.nome).join(' + '),
      obs: 'Agendamento solicitado pelo formulário online.',
      status: 'agendado',
      inicio: toLocalISO(start),
      fim: toLocalISO(end),
      ajusteManual: false,
      valorTotal: selected.reduce((sum, item) => sum + (Number(item.preco) || 0), 0),
      valorPago: 0,
      pagamentos: [],
      origem: 'agendamento_online',
      createdAt: new Date().toISOString(),
    }

    const updatedAppointments = [...appointments.value, appointment]
    if (!saveBookingAppointments(updatedAppointments)) {
      throw new Error('Não foi possível confirmar seu horário. Tente novamente.')
    }

    appointments.value = updatedAppointments
    completedBooking.value = {
      ...appointment,
      hora: selectedTime.value,
      horaFim: `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
      duracao: totalDuration.value,
    }
  } catch (error) {
    pageError.value = error.message || 'Ocorreu um erro ao concluir o agendamento.'
  } finally {
    saving.value = false
  }
}

function resetBooking() {
  completedBooking.value = null
  selectedProcedureIds.value = []
  selectedDate.value = ''
  selectedTime.value = ''
  customerName.value = ''
  customerPhone.value = ''
  selectedClient.value = null
  suggestionsOpen.value = true
  formError.value = ''
  pageError.value = ''
  refreshStorage()
}

onMounted(() => {
  refreshStorage()
  window.addEventListener('storage', handleStorage)
  window.addEventListener('studio-s:availability-updated', handleAvailabilityUpdated)
  window.addEventListener('focus', handleWindowFocus)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', handleStorage)
  window.removeEventListener('studio-s:availability-updated', handleAvailabilityUpdated)
  window.removeEventListener('focus', handleWindowFocus)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
</script>

<template>
  <BookingConfirmation
    v-if="completedBooking"
    :booking="completedBooking"
    @new-booking="resetBooking"
  />

  <main v-else class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-7 text-zinc-100 sm:px-6 sm:py-10 lg:px-8">
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -left-44 -top-48 h-[32rem] w-[32rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute -right-48 top-[30%] h-[34rem] w-[34rem] rounded-full bg-violet-700/10 blur-[140px]"></div>
      <div class="absolute -bottom-52 left-[20%] h-[30rem] w-[30rem] rounded-full bg-rose-700/[0.07] blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 sm:gap-8">
      <header class="flex flex-col gap-5 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e291be]/20 bg-gradient-to-br from-[#51253f] to-[#301827] shadow-lg shadow-[#cc5b9d]/10">
            <span class="font-serif text-2xl italic text-[#f2c4df]">S</span>
          </div>
          <div>
            <p class="text-[13px] font-bold tracking-[2.4px] text-[#f4edf3]">STUDIO <span class="text-[#d982b5]">S</span></p>
            <p class="mt-1 text-[8px] tracking-[1.5px] text-[#8e808e]">AGENDAMENTO ONLINE</p>
          </div>
        </div>
        <div class="sm:text-right">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-[#bd8eaa]">Um momento para você</p>
          <p class="mt-1 text-xs text-zinc-500">Escolha seus serviços e reserve seu horário.</p>
        </div>
      </header>

      <section class="grid gap-3 sm:grid-cols-3">
        <div
          v-for="(label, index) in ['Escolha os serviços', 'Data e horário', 'Seus dados']"
          :key="label"
          class="flex items-center gap-3 rounded-xl border px-3.5 py-3 transition"
          :class="progress > index
            ? 'border-[#d982b5]/25 bg-[#d982b5]/[0.07]'
            : 'border-white/[0.06] bg-white/[0.015]'"
        >
          <span
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
            :class="progress > index ? 'bg-[#d982b5]/20 text-[#f0c5df]' : 'bg-white/[0.06] text-zinc-500'"
          >
            {{ progress > index ? '✓' : `0${index + 1}` }}
          </span>
          <span class="text-[11px] font-medium" :class="progress > index ? 'text-[#f0c5df]' : 'text-zinc-500'">{{ label }}</span>
        </div>
      </section>

      <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.08fr)_minmax(390px,0.92fr)] xl:gap-6">
        <div class="min-w-0 space-y-5">
          <section class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
            <div class="mb-5 flex items-start justify-between gap-3">
              <div>
                <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">01 · Serviços</p>
                <h1 class="mt-1 text-lg font-semibold tracking-tight text-zinc-100">O que você deseja fazer?</h1>
                <p class="mt-1 text-[11px] text-zinc-500">Você pode escolher mais de um serviço.</p>
              </div>
              <span class="rounded-lg border border-[#d982b5]/15 bg-[#d982b5]/[0.06] px-2.5 py-1.5 text-[10px] text-[#e3afd0]">{{ selectedProcedures.length }} selecionado(s)</span>
            </div>

            <BookingServiceSelector v-model="selectedProcedureIds" :procedures="procedures" />

            <div v-if="selectedProcedures.length" class="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.055] px-4 py-3">
              <div>
                <p class="text-[9px] font-bold uppercase tracking-[0.13em] text-[#bb8da8]">Tempo médio total</p>
                <p class="mt-1 text-base font-semibold text-[#f0c5df]">{{ formatDuration(totalDuration) }}</p>
              </div>
              <div class="text-right">
                <p class="text-[9px] font-bold uppercase tracking-[0.13em] text-[#bb8da8]">Valor estimado</p>
                <p class="mt-1 text-base font-semibold text-zinc-100">{{ totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}</p>
              </div>
            </div>
          </section>

          <section class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
            <div class="mb-4">
              <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">02 · Data</p>
              <h2 class="mt-1 text-lg font-semibold tracking-tight text-zinc-100">Quando você gostaria de vir?</h2>
              <p class="mt-1 text-[11px] text-zinc-500">Escolha um dia para abrir os horários disponíveis e ocupados.</p>
            </div>
            <BookingCalendar
              v-model="selectedDate"
              :appointments="appointments"
              :duration="totalDuration"
              :availability-settings="availabilitySettings"
            />
          </section>

          <div ref="timeSlotsSection" class="scroll-mt-6">
            <BookingTimeSlots
              v-model="selectedTime"
              :date="selectedDate"
              :duration="totalDuration"
              :slots="daySlots"
            />
          </div>
        </div>

        <div class="min-w-0 space-y-5 xl:sticky xl:top-6">
          <BookingCustomerForm
            :name="customerName"
            :phone="customerPhone"
            :suggestions="suggestionsOpen ? suggestions : []"
            :selected-client-id="selectedClient?.id || ''"
            :error="formError"
            @name-input="onNameInput"
            @phone-input="onPhoneInput"
            @select-client="chooseExistingClient"
            @clear-client="clearExistingClient"
          />

          <section class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
            <div class="mb-4">
              <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">Resumo</p>
              <h2 class="mt-1 text-sm font-semibold text-zinc-100">Confira seu agendamento</h2>
            </div>

            <div v-if="!selectedProcedures.length" class="rounded-lg border border-dashed border-white/[0.08] px-3 py-4 text-center text-[11px] text-zinc-600">
              Os serviços escolhidos aparecerão aqui.
            </div>
            <div v-else class="space-y-3">
              <div v-for="procedure in selectedProcedures" :key="procedure.id" class="flex items-start justify-between gap-3 text-[11px]">
                <span class="text-zinc-400">{{ procedure.nome }}</span>
                <span class="shrink-0 text-zinc-500">{{ formatDuration(procedure.duracao) }}</span>
              </div>
              <div class="h-px bg-white/[0.06]"></div>
              <div class="flex justify-between text-xs"><span class="text-zinc-500">Duração total</span><strong class="text-zinc-200">{{ formatDuration(totalDuration) }}</strong></div>
              <div v-if="selectedDate && selectedTime" class="flex justify-between text-xs"><span class="text-zinc-500">Data e hora</span><strong class="text-right capitalize text-[#e3afd0]">{{ new Date(`${selectedDate}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }) }} · {{ selectedTime }}</strong></div>
              <div class="flex justify-between text-xs"><span class="text-zinc-500">Total estimado</span><strong class="text-[#e3afd0]">{{ totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}</strong></div>
            </div>

            <p v-if="pageError" role="alert" class="mt-4 rounded-lg border border-rose-300/15 bg-rose-400/[0.05] px-3 py-2.5 text-[11px] leading-relaxed text-rose-200">
              {{ pageError }}
            </p>

            <button
              type="button"
              :disabled="saving"
              class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:translate-y-0"
              @click="bookAppointment"
            >
              {{ saving ? 'Confirmando...' : 'Confirmar agendamento' }}
              <span v-if="!saving">↗</span>
            </button>
            <p class="mt-3 text-center text-[9px] leading-relaxed text-zinc-600">Ao confirmar, você concorda em compartilhar seu nome e telefone para organização do atendimento.</p>
          </section>

          <div class="flex items-start gap-2 px-1 text-[10px] leading-relaxed text-zinc-600">
            <span class="mt-0.5 text-[#d982b5]">✦</span>
            <p>Seus dados são utilizados para identificar seu cadastro e organizar seu horário no Studio S.</p>
          </div>
        </div>
      </div>

      <footer class="border-t border-white/[0.06] pt-4 text-center text-[9px] tracking-[0.12em] text-zinc-700">
        STUDIO S <span class="text-[#d982b5]">•</span> AGENDAMENTO ONLINE
      </footer>
    </div>
  </main>
</template>
