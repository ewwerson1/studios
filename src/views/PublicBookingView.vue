
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import BookingServiceSelector from '../components/booking/BookingServiceSelector.vue'
import BookingCalendar from '../components/booking/BookingCalendar.vue'
import BookingTimeSlots from '../components/booking/BookingTimeSlots.vue'
import BookingCustomerForm from '../components/booking/BookingCustomerForm.vue'
import BookingConfirmation from '../components/booking/BookingConfirmation.vue'

import publicBookingService from '../services/publicBookingService.js'

import {
  formatDuration,
  formatPhone,
  isValidFullName,
  normalizeFullName,
  normalizePhone,
} from '../utils/bookingStorage.js'

/* -------------------------------------------------------------------------- */
/* Etapas do agendamento                                                      */
/* -------------------------------------------------------------------------- */

const etapaAtual = ref(1)

const etapas = [
  'Escolha os serviços',
  'Data e horário',
  'Seus dados',
]

function estadoEtapa(index) {
  const numero = index + 1

  if (etapaAtual.value > numero) return 'concluida'
  if (etapaAtual.value === numero) return 'atual'

  return 'pendente'
}

async function avancarEtapa() {
  pageError.value = ''
  formError.value = ''

  // Etapa 1: seleção dos procedimentos.
  if (etapaAtual.value === 1) {
    if (!selectedProcedures.value.length) {
      pageError.value = 'Selecione pelo menos um procedimento para continuar.'
      return
    }

    etapaAtual.value = 2

    await nextTick()

    if (visibleRange.value) {
      await loadCalendarAvailability(visibleRange.value)
    }

    return
  }

  // Etapa 2: seleção da data e do horário.
  if (etapaAtual.value === 2) {
    if (!selectedDate.value) {
      pageError.value = 'Escolha uma data para continuar.'
      return
    }

    if (slotsLoading.value) {
      pageError.value = 'Aguarde a atualização dos horários disponíveis.'
      return
    }

    if (!selectedTime.value || !selectedSlot.value) {
      pageError.value = 'Escolha um horário disponível para continuar.'
      return
    }

    etapaAtual.value = 3

    await nextTick()
  }
}

function voltarEtapa() {
  if (etapaAtual.value <= 1) return

  etapaAtual.value--
  pageError.value = ''
  formError.value = ''
}

/* -------------------------------------------------------------------------- */
/* Estado dos dados                                                           */
/* -------------------------------------------------------------------------- */

const procedures = ref([])

const selectedProcedureIds = ref([])

const selectedDate = ref('')
const selectedTime = ref('')

const slots = ref([])
const availableDates = ref([])
const openDates = ref([])
const visibleRange = ref(null)

const customerName = ref('')
const customerPhone = ref('')
const whatsappConsent = ref(false)

const formError = ref('')
const pageError = ref('')

const pageLoading = ref(true)
const calendarLoading = ref(false)
const slotsLoading = ref(false)
const saving = ref(false)

const completedBooking = ref(null)

const timeSlotsSection = ref(null)

let calendarRequest = 0
let slotsRequest = 0

/* -------------------------------------------------------------------------- */
/* Dados calculados                                                           */
/* -------------------------------------------------------------------------- */

const selectedProcedures = computed(() => {
  const ids = new Set(selectedProcedureIds.value.map(String))

  return procedures.value.filter((item) =>
    ids.has(String(item.id)),
  )
})

const totalDuration = computed(() =>
  selectedProcedures.value.reduce(
    (sum, item) => sum + (Number(item.duracao) || 0),
    0,
  ),
)

const totalPrice = computed(() =>
  selectedProcedures.value.reduce(
    (sum, item) => sum + (Number(item.preco) || 0),
    0,
  ),
)

const selectedSlot = computed(() =>
  slots.value.find((slot) =>
    slot.value === selectedTime.value && slot.available,
  ) || null,
)

/* -------------------------------------------------------------------------- */
/* Utilitários                                                                */
/* -------------------------------------------------------------------------- */

function extractData(response) {
  return response?.data || {}
}

function normalizeProcedure(item) {
  return {
    id: String(item._id || item.id || ''),
    nome: item.name || item.nome || '',
    categoria: item.category || item.categoria || 'Outros',
    duracao: Number(item.durationMinutes ?? item.duracao) || 0,
    preco: Number(item.price ?? item.preco) || 0,
  }
}

function formatTime(value) {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Recife',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value))
}

function formatDateLabel(value) {
  if (!value) return ''

  const [year, month, day] = value.split('-').map(Number)

  return new Date(year, month - 1, day).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

/* -------------------------------------------------------------------------- */
/* Carregamento inicial                                                       */
/* -------------------------------------------------------------------------- */

async function loadBootstrap() {
  pageLoading.value = true
  pageError.value = ''

  try {
    const response = await publicBookingService.getBootstrap()
    const data = extractData(response)

    procedures.value = (data.procedures || []).map(normalizeProcedure)

    if (visibleRange.value) {
      await loadCalendarAvailability(visibleRange.value)
    }
  } catch (error) {
    console.error('Erro ao carregar o agendamento público:', error)

    pageError.value =
      error?.response?.data?.message ||
      'Não foi possível carregar os serviços do Studio S. Verifique sua conexão e tente novamente.'
  } finally {
    pageLoading.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Disponibilidade do calendário                                              */
/* -------------------------------------------------------------------------- */

async function loadCalendarAvailability(range = visibleRange.value) {
  if (!range?.startDate || !range?.endDate || !procedures.value.length) {
    return
  }

  const requestId = ++calendarRequest

  calendarLoading.value = true

  try {
    const response = await publicBookingService.getCalendar({
      ...range,
      durationMinutes: totalDuration.value || 30,
    })

    if (requestId !== calendarRequest) return

    const data = extractData(response)

    const dates = Array.isArray(data.dates)
      ? data.dates
      : []

    availableDates.value = dates
      .filter((item) => item.available)
      .map((item) => item.date)

    openDates.value = dates
      .filter((item) => item.open)
      .map((item) => item.date)
  } catch (error) {
    if (requestId === calendarRequest) {
      console.error('Erro ao consultar disponibilidade:', error)

      pageError.value =
        error?.response?.data?.message ||
        'Não foi possível consultar a disponibilidade. Tente novamente.'
    }
  } finally {
    if (requestId === calendarRequest) {
      calendarLoading.value = false
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Horários disponíveis                                                       */
/* -------------------------------------------------------------------------- */

async function loadDaySlots(date = selectedDate.value) {
  const requestId = ++slotsRequest

  if (!date || !totalDuration.value) {
    slots.value = []
    return
  }

  slotsLoading.value = true

  try {
    const response = await publicBookingService.getSlots({
      date,
      durationMinutes: totalDuration.value,
    })

    if (requestId !== slotsRequest) return

    slots.value = extractData(response).slots || []
  } catch (error) {
    if (requestId === slotsRequest) {
      console.error('Erro ao consultar horários:', error)

      pageError.value =
        error?.response?.data?.message ||
        'Não foi possível carregar os horários desta data.'

      slots.value = []
    }
  } finally {
    if (requestId === slotsRequest) {
      slotsLoading.value = false
    }
  }
}

function onCalendarRangeChange(range) {
  visibleRange.value = range
  loadCalendarAvailability(range)
}

/* -------------------------------------------------------------------------- */
/* Dados da cliente                                                           */
/* -------------------------------------------------------------------------- */

function onNameInput(value) {
  customerName.value = String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/^\s+/, '')
    .toLocaleUpperCase('pt-BR')

  formError.value = ''
  pageError.value = ''
}

function onPhoneInput(value) {
  customerPhone.value = formatPhone(value)
  formError.value = ''
  pageError.value = ''
}

function onWhatsappConsentChange(value) {
  whatsappConsent.value = Boolean(value)
}

function validateCustomer() {
  if (!isValidFullName(customerName.value)) {
    formError.value =
      'Informe seu nome completo, com pelo menos nome e sobrenome.'

    return false
  }

  const phoneDigits = normalizePhone(customerPhone.value)

  if (phoneDigits.length !== 10 && phoneDigits.length !== 11) {
    formError.value = 'Informe um telefone válido com DDD.'
    return false
  }

  formError.value = ''

  return true
}

/* -------------------------------------------------------------------------- */
/* Confirmação do agendamento                                                 */
/* -------------------------------------------------------------------------- */

function mapBookingToConfirmation(booking) {
  return {
    ...booking,

    procedimentos: (booking.procedimentos || []).map((item) => ({
      id: String(item.id || item.procedureId || ''),
      nome: item.nome || item.name || 'Procedimento',
      categoria: item.categoria || item.category || 'Outros',
      duracao: Number(item.duracao ?? item.durationMinutes) || 0,
      preco: Number(item.preco ?? item.price) || 0,
    })),

    hora: booking.hora || formatTime(booking.inicio),
    horaFim: booking.horaFim || formatTime(booking.fim),

    duracao: Number(
      booking.duracao ?? booking.totalDurationMinutes,
    ) || totalDuration.value,

    valorTotal: Number(
      booking.valorTotal ?? booking.price,
    ) || totalPrice.value,

    telefone: booking.telefone || customerPhone.value,
    cliente: booking.cliente || normalizeFullName(customerName.value),
  }
}

async function bookAppointment() {
  pageError.value = ''

  if (etapaAtual.value !== 3) return

  if (!selectedProcedures.value.length) {
    pageError.value = 'Selecione pelo menos um procedimento.'
    etapaAtual.value = 1
    return
  }

  if (!selectedDate.value || !selectedTime.value || !selectedSlot.value) {
    pageError.value = 'Escolha uma data e um horário disponível.'
    etapaAtual.value = 2
    return
  }

  if (!validateCustomer()) return

  saving.value = true

  try {
    const response = await publicBookingService.create({
      name: normalizeFullName(customerName.value),
      phone: customerPhone.value,

      procedureIds: selectedProcedures.value.map((item) => item.id),

      startAt: selectedSlot.value.startAt,
      whatsappConsent: whatsappConsent.value,
    })

    const booking = extractData(response).booking

    if (!booking) {
      throw new Error('A API não retornou a confirmação do agendamento.')
    }

    completedBooking.value = mapBookingToConfirmation(booking)
  } catch (error) {
    console.error('Erro ao confirmar agendamento público:', error)

    pageError.value =
      error?.response?.data?.message ||
      error?.message ||
      'Ocorreu um erro ao concluir o agendamento.'

    // Atualiza os horários porque outro cliente pode ter reservado
    // o horário escolhido enquanto a cliente preenchia seus dados.
    await loadDaySlots()
    await loadCalendarAvailability()
  } finally {
    saving.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Novo agendamento                                                           */
/* -------------------------------------------------------------------------- */

function resetBooking() {
  completedBooking.value = null

  etapaAtual.value = 1

  selectedProcedureIds.value = []
  selectedDate.value = ''
  selectedTime.value = ''

  slots.value = []
  availableDates.value = []
  openDates.value = []
  visibleRange.value = null

  customerName.value = ''
  customerPhone.value = ''
  whatsappConsent.value = false

  formError.value = ''
  pageError.value = ''

  loadBootstrap()
}

/* -------------------------------------------------------------------------- */
/* Observadores                                                               */
/* -------------------------------------------------------------------------- */

// Ao alterar os procedimentos, recalcula a duração e consulta novamente
// os horários, mantendo a seleção de data.
watch(selectedProcedureIds, async () => {
  selectedTime.value = ''
  pageError.value = ''

  await loadCalendarAvailability()
  await loadDaySlots()
}, { deep: true })

watch(selectedDate, async (date) => {
  selectedTime.value = ''

  await loadDaySlots(date)

  if (date && etapaAtual.value === 2) {
    await nextTick()

    timeSlotsSection.value?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }
})

/* -------------------------------------------------------------------------- */
/* Ciclo de vida                                                              */
/* -------------------------------------------------------------------------- */

onMounted(loadBootstrap)

onBeforeUnmount(() => {
  calendarRequest += 1
  slotsRequest += 1
})
</script>

<template>
  <BookingConfirmation
    v-if="completedBooking"
    :booking="completedBooking"
    @new-booking="resetBooking"
  />

  <main
    v-else
    class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-7 text-zinc-100 sm:px-6 sm:py-10 lg:px-8"
  >
    <!-- Fundo -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div class="absolute -left-44 -top-48 h-[32rem] w-[32rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute -right-48 top-[30%] h-[34rem] w-[34rem] rounded-full bg-violet-700/10 blur-[140px]"></div>
      <div class="absolute -bottom-52 left-[20%] h-[30rem] w-[30rem] rounded-full bg-rose-700/[0.07] blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-6xl flex-col gap-6 sm:gap-8">

      <!-- Cabeçalho -->
      <header class="flex flex-col gap-5 border-b border-white/[0.07] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e291be]/20 bg-gradient-to-br from-[#51253f] to-[#301827] shadow-lg shadow-[#cc5b9d]/10">
            <span class="font-serif text-2xl italic text-[#f2c4df]">S</span>
          </div>

          <div>
            <p class="text-[13px] font-bold tracking-[2.4px] text-[#f4edf3]">
              STUDIO <span class="text-[#d982b5]">S</span>
            </p>

            <p class="mt-1 text-[8px] tracking-[1.5px] text-[#8e808e]">
              AGENDAMENTO ONLINE
            </p>
          </div>
        </div>

        <div class="sm:text-right">
          <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-[#bd8eaa]">
            Um momento para você
          </p>

          <p class="mt-1 text-xs text-zinc-500">
            Escolha seus serviços e reserve seu horário.
          </p>
        </div>
      </header>

      <!-- Carregamento inicial -->
      <div
        v-if="pageLoading"
        class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 px-5 py-10 text-center"
      >
        <div class="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[#d982b5]/20 border-t-[#d982b5]"></div>

        <p class="text-sm text-zinc-300">
          Carregando serviços e horários...
        </p>
      </div>

      <template v-else>

        <!-- Mensagem de erro geral -->
        <div
          v-if="pageError"
          role="alert"
          class="flex flex-col gap-3 rounded-xl border border-rose-300/15 bg-rose-400/[0.05] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p class="text-xs leading-relaxed text-rose-200">
            {{ pageError }}
          </p>

          <button
            v-if="!procedures.length"
            type="button"
            class="w-fit shrink-0 rounded-lg border border-rose-300/20 px-3 py-2 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-300/10"
            @click="loadBootstrap"
          >
            Tentar novamente
          </button>
        </div>

        <!-- Etapas -->
        <section class="grid gap-3 sm:grid-cols-3" aria-label="Etapas do agendamento">
          <div
            v-for="(label, index) in etapas"
            :key="label"
            class="relative flex items-center gap-3 overflow-hidden rounded-xl border px-3.5 py-3 transition duration-300"
            :class="estadoEtapa(index) === 'atual'
              ? 'border-[#d982b5]/35 bg-[#d982b5]/[0.09] shadow-[0_5px_20px_rgba(217,130,181,0.06)]'
              : estadoEtapa(index) === 'concluida'
                ? 'border-emerald-300/20 bg-emerald-300/[0.045]'
                : 'border-white/[0.06] bg-white/[0.015]'"
          >
            <span
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition"
              :class="estadoEtapa(index) === 'atual'
                ? 'bg-[#d982b5]/20 text-[#f0c5df] ring-1 ring-[#d982b5]/30'
                : estadoEtapa(index) === 'concluida'
                  ? 'bg-emerald-300/15 text-emerald-200'
                  : 'bg-white/[0.06] text-zinc-500'"
            >
              {{ estadoEtapa(index) === 'concluida' ? '✓' : `0${index + 1}` }}
            </span>

            <div class="min-w-0">
              <p
                class="truncate text-[11px] font-semibold"
                :class="estadoEtapa(index) === 'atual'
                  ? 'text-[#f0c5df]'
                  : estadoEtapa(index) === 'concluida'
                    ? 'text-emerald-200'
                    : 'text-zinc-500'"
              >
                {{ label }}
              </p>

              <p class="mt-1 text-[9px] text-zinc-600">
                {{ estadoEtapa(index) === 'atual'
                  ? 'Etapa atual'
                  : estadoEtapa(index) === 'concluida'
                    ? 'Concluída'
                    : 'Aguardando' }}
              </p>
            </div>

            <div
              v-if="estadoEtapa(index) === 'atual'"
              class="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#a94e83] to-[#d982b5]"
            ></div>
          </div>
        </section>

        <!-- Conteúdo das etapas -->
        <div
          class="grid items-start gap-5 xl:grid-cols-[minmax(0,1.08fr)_minmax(350px,0.92fr)] xl:gap-6"
        >

          <!-- Área principal -->
          <div class="min-w-0 space-y-5">

            <!-- ETAPA 1: PROCEDIMENTOS -->
            <section
              v-if="etapaAtual === 1"
              class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 transition sm:p-5"
            >
              <div class="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
                    ETAPA 01
                  </p>

                  <h1 class="mt-1 text-lg font-semibold tracking-tight text-zinc-100">
                    O que você deseja fazer?
                  </h1>

                  <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    Escolha um ou vários procedimentos para o seu atendimento.
                  </p>
                </div>

                <span class="shrink-0 rounded-lg border border-[#d982b5]/15 bg-[#d982b5]/[0.06] px-2.5 py-1.5 text-[10px] text-[#e3afd0]">
                  {{ selectedProcedures.length }} selecionado(s)
                </span>
              </div>

              <BookingServiceSelector
                v-model="selectedProcedureIds"
                :procedures="procedures"
              />

              <div
                v-if="selectedProcedures.length"
                class="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.055] px-4 py-3"
              >
                <div>
                  <p class="text-[9px] font-bold uppercase tracking-[0.13em] text-[#bb8da8]">
                    Duração total
                  </p>

                  <p class="mt-1 text-base font-semibold text-[#f0c5df]">
                    {{ formatDuration(totalDuration) }}
                  </p>
                </div>

                <div class="text-right">
                  <p class="text-[9px] font-bold uppercase tracking-[0.13em] text-[#bb8da8]">
                    Valor estimado
                  </p>

                  <p class="mt-1 text-base font-semibold text-zinc-100">
                    {{ totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}
                  </p>
                </div>
              </div>
            </section>

            <!-- ETAPA 2: DATA E HORÁRIOS -->
            <template v-else-if="etapaAtual === 2">
              <section class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
                <div class="mb-4">
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
                    ETAPA 02
                  </p>

                  <h2 class="mt-1 text-lg font-semibold tracking-tight text-zinc-100">
                    Quando você gostaria de vir?
                  </h2>

                  <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
                    Escolha um dia para consultar os horários disponíveis.
                  </p>
                </div>

                <BookingCalendar
                  v-model="selectedDate"
                  :available-dates="availableDates"
                  :open-dates="openDates"
                  :loading="calendarLoading"
                  @visible-range="onCalendarRangeChange"
                />
              </section>

              <div ref="timeSlotsSection" class="scroll-mt-6">
                <BookingTimeSlots
                  v-model="selectedTime"
                  :date="selectedDate"
                  :duration="totalDuration"
                  :slots="slots"
                />

                <p
                  v-if="slotsLoading"
                  class="mt-2 text-center text-[10px] text-zinc-500"
                >
                  Atualizando horários disponíveis...
                </p>
              </div>
            </template>

            <!-- ETAPA 3: DADOS DA CLIENTE -->
            <section
              v-else-if="etapaAtual === 3"
              class="space-y-4"
            >
              <div class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
                <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
                  ETAPA 03
                </p>

                <h2 class="mt-1 text-lg font-semibold tracking-tight text-zinc-100">
                  Quase tudo pronto!
                </h2>

                <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
                  Informe seus dados para finalizar seu agendamento.
                </p>
              </div>

              <BookingCustomerForm
                :name="customerName"
                :phone="customerPhone"
                :whatsapp-consent="whatsappConsent"
                :suggestions="[]"
                :selected-client-id="''"
                :error="formError"
                @name-input="onNameInput"
                @phone-input="onPhoneInput"
                @whatsapp-consent="onWhatsappConsentChange"
              />

              <div class="rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-4">
                <div class="flex items-start gap-3">
                  <span class="mt-0.5 text-[#d982b5]">✦</span>

                  <p class="text-[10px] leading-relaxed text-zinc-400">
                    Seus dados serão utilizados para identificar seu cadastro
                    e organizar o atendimento no Studio S. Se você autorizar, também enviaremos a confirmação deste agendamento pelo WhatsApp.
                  </p>
                </div>
              </div>
            </section>

          </div>

          <!-- Resumo e navegação -->
          <aside class="min-w-0 space-y-5 xl:sticky xl:top-6">

            <section class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4 sm:p-5">
              <div class="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
                    RESUMO
                  </p>

                  <h2 class="mt-1 text-sm font-semibold text-zinc-100">
                    Seu agendamento
                  </h2>
                </div>

                <span class="rounded-lg bg-[#d982b5]/[0.08] px-2.5 py-1.5 text-[9px] font-semibold text-[#e3afd0]">
                  {{ etapaAtual }} de 3
                </span>
              </div>

              <!-- Serviços escolhidos -->
              <div>
                <p class="mb-3 text-[9px] font-bold uppercase tracking-[0.13em] text-zinc-600">
                  Procedimentos
                </p>

                <div
                  v-if="!selectedProcedures.length"
                  class="rounded-lg border border-dashed border-white/[0.08] px-3 py-4 text-center text-[10px] text-zinc-600"
                >
                  Nenhum procedimento selecionado.
                </div>

                <div v-else class="space-y-3">
                  <div
                    v-for="procedure in selectedProcedures"
                    :key="procedure.id"
                    class="flex items-start justify-between gap-3 text-[11px]"
                  >
                    <div class="min-w-0">
                      <p class="font-medium text-zinc-300">
                        {{ procedure.nome }}
                      </p>

                      <p class="mt-1 text-[9px] text-zinc-600">
                        {{ formatDuration(procedure.duracao) }}
                      </p>
                    </div>

                    <strong class="shrink-0 text-zinc-300">
                      {{ procedure.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}
                    </strong>
                  </div>
                </div>
              </div>

              <div class="my-4 h-px bg-white/[0.06]"></div>

              <!-- Duração -->
              <div class="flex items-center justify-between gap-3 text-xs">
                <span class="text-zinc-500">Duração total</span>

                <strong class="text-zinc-200">
                  {{ formatDuration(totalDuration) }}
                </strong>
              </div>

              <!-- Data e horário -->
              <div class="mt-3 flex items-start justify-between gap-3 text-xs">
                <span class="text-zinc-500">Data</span>

                <strong class="text-right capitalize text-zinc-200">
                  {{ selectedDate ? formatDateLabel(selectedDate) : 'Não selecionada' }}
                </strong>
              </div>

              <div class="mt-3 flex items-center justify-between gap-3 text-xs">
                <span class="text-zinc-500">Horário</span>

                <strong class="text-[#e3afd0]">
                  {{ selectedTime || 'Não selecionado' }}
                </strong>
              </div>

              <div class="my-4 h-px bg-white/[0.06]"></div>

              <!-- Total -->
              <div class="flex items-center justify-between gap-3">
                <span class="text-xs text-zinc-400">
                  Valor estimado
                </span>

                <strong class="text-lg font-semibold text-[#e3afd0]">
                  {{ totalPrice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) }}
                </strong>
              </div>

              <!-- Aviso -->
              <p
                v-if="etapaAtual === 1"
                class="mt-4 text-[10px] leading-relaxed text-zinc-600"
              >
                Selecione os procedimentos desejados para continuar.
              </p>

              <p
                v-else-if="etapaAtual === 2"
                class="mt-4 text-[10px] leading-relaxed text-zinc-600"
              >
                Escolha uma data e um horário que comporte todos os procedimentos.
              </p>

              <p
                v-else
                class="mt-4 text-[10px] leading-relaxed text-zinc-600"
              >
                Confira os dados acima antes de confirmar sua reserva.
              </p>

              <!-- Navegação etapa 1 -->
              <button
                v-if="etapaAtual === 1"
                type="button"
                class="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110"
                @click="avancarEtapa"
              >
                Continuar
                <span>→</span>
              </button>

              <!-- Navegação etapa 2 -->
              <div
                v-else-if="etapaAtual === 2"
                class="mt-5 grid grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  class="rounded-xl border border-white/[0.09] px-3 py-3.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
                  @click="voltarEtapa"
                >
                  ← Voltar
                </button>

                <button
                  type="button"
                  :disabled="calendarLoading || slotsLoading"
                  class="rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-3 py-3.5 text-xs font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  @click="avancarEtapa"
                >
                  Continuar →
                </button>
              </div>

              <!-- Navegação etapa 3 -->
              <div
                v-else
                class="mt-5 space-y-2"
              >
                <button
                  type="button"
                  :disabled="saving"
                  class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                  @click="bookAppointment"
                >
                  {{ saving ? 'Confirmando...' : 'Confirmar agendamento' }}

                  <span v-if="!saving">↗</span>
                </button>

                <button
                  type="button"
                  :disabled="saving"
                  class="w-full rounded-xl border border-white/[0.09] px-4 py-3 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.05] hover:text-white disabled:opacity-40"
                  @click="voltarEtapa"
                >
                  ← Voltar para data e horário
                </button>
              </div>

              <p class="mt-4 text-center text-[9px] leading-relaxed text-zinc-600">
                Ao confirmar, você concorda em compartilhar seu nome e telefone para organização do atendimento. O envio de mensagens pelo WhatsApp é opcional e depende da sua autorização.
              </p>
            </section>

          </aside>
        </div>
      </template>

      <!-- Rodapé -->
      <footer class="border-t border-white/[0.06] pt-4 text-center text-[9px] tracking-[0.12em] text-zinc-700">
        STUDIO S <span class="text-[#d982b5]">•</span> AGENDAMENTO ONLINE
      </footer>
    </div>
  </main>
</template>
