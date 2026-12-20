<script setup>
import { computed, ref, watch } from 'vue'
import AvailabilityIntervalsEditor from './AvailabilityIntervalsEditor.vue'
import {
  WEEK_DAYS,
  normalizeAvailabilitySettings,
  validateBlockedIntervals,
  validateDateRange,
  validateIntervals,
} from '../../utils/availabilitySettings'

const props = defineProps({
  aberto: { type: Boolean, default: false },
  settings: { type: Object, default: () => ({}) },
  salvando: { type: Boolean, default: false },
})

const emit = defineEmits(['fechar', 'salvar'])

const abaAtiva = ref('semanal')
const draft = ref(normalizeAvailabilitySettings(props.settings))
const selectedDate = ref(toDateKey(new Date()))
const dateMode = ref('weekly')
const dateIntervals = ref([])
const dateBlockedIntervals = ref([])
const dateNote = ref('')

// Formulário de regras que valem para um intervalo completo de datas.
const rangeStartDate = ref('')
const rangeEndDate = ref('')
const rangeMode = ref('closed')
const rangeIntervals = ref([])
const rangeBlockedIntervals = ref([])
const rangeNote = ref('')
const editingRangeId = ref(null)

const erro = ref('')
const sucesso = ref('')

function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createRangeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `period-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`
}

function formatDate(dateKey) {
  if (!dateKey) return ''
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

const selectedDateLabel = computed(() => {
  if (!selectedDate.value) return 'Selecione uma data'
  return new Date(`${selectedDate.value}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  })
})

const selectedWeekday = computed(() => {
  if (!selectedDate.value) return 0
  return new Date(`${selectedDate.value}T12:00:00`).getDay()
})

const effectiveDateIntervals = computed(() => {
  if (dateMode.value === 'custom') return dateIntervals.value
  return draft.value.weekly[selectedWeekday.value]?.intervals || []
})

const dateRanges = computed(() => [...(draft.value.dateRanges || [])]
  .sort((a, b) => a.startDate.localeCompare(b.startDate)))

const rangeDescription = computed(() => {
  if (!rangeStartDate.value || !rangeEndDate.value) return 'Escolha a data inicial e final.'
  if (rangeStartDate.value === rangeEndDate.value) return formatDate(rangeStartDate.value)
  return `${formatDate(rangeStartDate.value)} até ${formatDate(rangeEndDate.value)}`
})

function hydrateDateForm() {
  if (!selectedDate.value) return
  const override = draft.value.dateOverrides[selectedDate.value]
  dateMode.value = override?.mode || 'weekly'
  dateIntervals.value = (override?.intervals || []).map((item) => ({ ...item }))
  dateBlockedIntervals.value = (override?.blockedIntervals || []).map((item) => ({ ...item }))
  dateNote.value = override?.note || ''
  erro.value = ''
  sucesso.value = ''
}

function resetRangeForm() {
  rangeStartDate.value = ''
  rangeEndDate.value = ''
  rangeMode.value = 'closed'
  rangeIntervals.value = []
  rangeBlockedIntervals.value = []
  rangeNote.value = ''
  editingRangeId.value = null
}

watch(() => props.aberto, (open) => {
  if (open) {
    draft.value = normalizeAvailabilitySettings(props.settings)
    abaAtiva.value = 'semanal'
    selectedDate.value = toDateKey(new Date())
    hydrateDateForm()
    resetRangeForm()
    erro.value = ''
    sucesso.value = ''
  }
})

watch(selectedDate, hydrateDateForm)

function applyDateRule() {
  if (!selectedDate.value) {
    erro.value = 'Escolha a data que deseja configurar.'
    return false
  }

  if (dateMode.value === 'custom') {
    const intervalError = validateIntervals(dateIntervals.value)
    if (intervalError) {
      erro.value = intervalError
      return false
    }
  }

  if (dateMode.value !== 'closed') {
    const blockError = validateBlockedIntervals(dateBlockedIntervals.value, effectiveDateIntervals.value)
    if (blockError) {
      erro.value = blockError
      return false
    }
  }

  // O modo weekly restaura a regra recorrente, mas a resolução final respeita
  // períodos especiais ativos; para abrir uma data dentro de período fechado,
  // use o modo custom com os horários desejados.
  draft.value.dateOverrides = {
    ...draft.value.dateOverrides,
    [selectedDate.value]: {
      mode: dateMode.value,
      intervals: dateMode.value === 'custom' ? dateIntervals.value.map((item) => ({ ...item })) : [],
      blockedIntervals: dateMode.value === 'closed' ? [] : dateBlockedIntervals.value.map((item) => ({ ...item })),
      note: dateNote.value.trim(),
    },
  }

  erro.value = ''
  sucesso.value = 'Exceção desta data preparada para salvar.'
  return true
}

function removeDateRule() {
  const next = { ...draft.value.dateOverrides }
  delete next[selectedDate.value]
  draft.value.dateOverrides = next
  dateMode.value = 'weekly'
  dateIntervals.value = []
  dateBlockedIntervals.value = []
  dateNote.value = ''
  erro.value = ''
  sucesso.value = 'A exceção foi removida. A regra de período ou semanal voltará a valer.'
}

function editRange(range) {
  editingRangeId.value = range.id
  rangeStartDate.value = range.startDate
  rangeEndDate.value = range.endDate
  rangeMode.value = range.mode
  rangeIntervals.value = range.intervals.map((item) => ({ ...item }))
  rangeBlockedIntervals.value = range.blockedIntervals.map((item) => ({ ...item }))
  rangeNote.value = range.note || ''
  erro.value = ''
  sucesso.value = ''
}

function applyRangeRule() {
  const dateError = validateDateRange(
    rangeStartDate.value,
    rangeEndDate.value,
    draft.value.dateRanges,
    editingRangeId.value,
  )
  if (dateError) {
    erro.value = dateError
    return false
  }

  if (rangeMode.value === 'custom') {
    const intervalError = validateIntervals(rangeIntervals.value)
    if (intervalError) {
      erro.value = intervalError
      return false
    }

    const blockError = validateBlockedIntervals(rangeBlockedIntervals.value, rangeIntervals.value)
    if (blockError) {
      erro.value = blockError
      return false
    }
  }

  const rule = {
    id: editingRangeId.value || createRangeId(),
    startDate: rangeStartDate.value,
    endDate: rangeEndDate.value,
    mode: rangeMode.value,
    intervals: rangeMode.value === 'custom' ? rangeIntervals.value.map((item) => ({ ...item })) : [],
    blockedIntervals: rangeMode.value === 'custom' ? rangeBlockedIntervals.value.map((item) => ({ ...item })) : [],
    note: rangeNote.value.trim(),
  }

  const existingIndex = draft.value.dateRanges.findIndex((item) => String(item.id) === String(rule.id))
  const next = [...draft.value.dateRanges]
  if (existingIndex >= 0) next.splice(existingIndex, 1, rule)
  else next.push(rule)

  draft.value.dateRanges = next.sort((a, b) => a.startDate.localeCompare(b.startDate))
  resetRangeForm()
  erro.value = ''
  sucesso.value = 'Período especial adicionado. Clique em “Salvar horários” para confirmar.'
  return true
}

function removeRange(rangeId) {
  draft.value.dateRanges = draft.value.dateRanges.filter((item) => String(item.id) !== String(rangeId))
  if (String(editingRangeId.value) === String(rangeId)) resetRangeForm()
  erro.value = ''
  sucesso.value = 'Período removido. Clique em “Salvar horários” para confirmar.'
}

function validateWeekly() {
  for (const day of WEEK_DAYS) {
    const rule = draft.value.weekly[day.value]
    if (!rule.enabled) continue
    const message = validateIntervals(rule.intervals)
    if (message) return `${day.label}: ${message}`
  }
  return ''
}

function saveAll() {
  erro.value = ''
  sucesso.value = ''

  // Se a pessoa preencheu/alterou um período e clicou direto em Salvar,
  // aplica o formulário antes de persistir o conjunto.
  if (abaAtiva.value === 'periodos' && (rangeStartDate.value || rangeEndDate.value || editingRangeId.value)) {
    if (!applyRangeRule()) return
  }

  const weeklyError = validateWeekly()
  if (weeklyError) {
    abaAtiva.value = 'semanal'
    erro.value = weeklyError
    return
  }

  if (abaAtiva.value === 'datas' && !applyDateRule()) return

  emit('salvar', normalizeAvailabilitySettings(draft.value))
}

function close() {
  erro.value = ''
  sucesso.value = ''
  emit('fechar')
}
</script>

<template>
  <div
    v-if="aberto"
    class="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
    @click.self="close"
    @keydown.esc="close"
  >
    <section class="flex max-h-[calc(100dvh-7rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#191319] shadow-2xl md:max-h-[calc(100dvh-2rem)]">
      <header class="flex items-start justify-between gap-4 border-b border-white/[0.07] px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <p class="text-[9px] font-bold uppercase tracking-[0.2em] text-[#c58aaa]">Configuração da agenda</p>
          <h2 class="mt-1 text-lg font-semibold text-zinc-100 sm:text-xl">Horários de atendimento</h2>
          <p class="mt-1 text-[11px] text-zinc-500">Configure o expediente semanal, exceções e períodos especiais de funcionamento.</p>
        </div>
        <button type="button" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-zinc-400 transition hover:bg-white/[0.06] hover:text-white" aria-label="Fechar" @click="close">×</button>
      </header>

      <div class="flex flex-wrap gap-2 border-b border-white/[0.06] px-4 py-3 sm:px-6">
        <button
          type="button"
          class="rounded-lg px-3 py-2 text-[11px] font-semibold transition"
          :class="abaAtiva === 'semanal' ? 'bg-[#d982b5]/15 text-[#f0c5df]' : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'"
          @click="abaAtiva = 'semanal'; erro = ''; sucesso = ''"
        >Expediente semanal</button>
        <button
          type="button"
          class="rounded-lg px-3 py-2 text-[11px] font-semibold transition"
          :class="abaAtiva === 'periodos' ? 'bg-[#d982b5]/15 text-[#f0c5df]' : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'"
          @click="abaAtiva = 'periodos'; erro = ''; sucesso = ''"
        >Períodos especiais <span v-if="draft.dateRanges.length" class="ml-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px]">{{ draft.dateRanges.length }}</span></button>
        <button
          type="button"
          class="rounded-lg px-3 py-2 text-[11px] font-semibold transition"
          :class="abaAtiva === 'datas' ? 'bg-[#d982b5]/15 text-[#f0c5df]' : 'text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200'"
          @click="abaAtiva = 'datas'; erro = ''; sucesso = ''"
        >Exceções por data</button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <!-- EXPEDIENTE SEMANAL -->
        <template v-if="abaAtiva === 'semanal'">
          <div class="mb-5 grid gap-3 rounded-xl border border-[#d982b5]/12 bg-[#d982b5]/[0.045] p-4 sm:grid-cols-[1fr_180px] sm:items-center">
            <div>
              <p class="text-xs font-semibold text-[#f0c5df]">Intervalo entre horários oferecidos</p>
              <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">Define de quantos em quantos minutos a cliente poderá iniciar um atendimento.</p>
            </div>
            <select v-model.number="draft.slotIntervalMinutes" class="w-full rounded-lg border border-white/[0.09] bg-[#100b13] px-3 py-2.5 text-xs text-zinc-100 outline-none focus:border-[#d982b5]/50">
              <option :value="15">A cada 15 minutos</option>
              <option :value="30">A cada 30 minutos</option>
              <option :value="60">A cada 1 hora</option>
            </select>
          </div>

          <div class="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 class="text-sm font-semibold text-zinc-100">Dias de funcionamento</h3>
              <p class="mt-1 text-[10px] text-zinc-500">Ative os dias em que as clientes poderão marcar.</p>
            </div>
            <span class="rounded-lg border border-white/[0.07] px-2.5 py-1.5 text-[9px] text-zinc-500">7 dias da semana</span>
          </div>

          <div class="space-y-3">
            <article v-for="day in WEEK_DAYS" :key="day.value" class="rounded-xl border border-white/[0.07] bg-white/[0.018] p-3.5 sm:p-4">
              <div class="mb-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d982b5]/[0.09] text-[10px] font-bold text-[#e6b6d2]">{{ day.short }}</span>
                  <div>
                    <p class="text-xs font-semibold text-zinc-200">{{ day.label }}</p>
                    <p class="mt-0.5 text-[9px] text-zinc-600">{{ draft.weekly[day.value].enabled ? 'Disponível para agendamento' : 'Dia fechado' }}</p>
                  </div>
                </div>
                <label class="inline-flex cursor-pointer items-center gap-2">
                  <span class="text-[10px] text-zinc-500">{{ draft.weekly[day.value].enabled ? 'Aberto' : 'Fechado' }}</span>
                  <input v-model="draft.weekly[day.value].enabled" type="checkbox" class="peer sr-only" />
                  <span class="relative h-6 w-11 rounded-full bg-zinc-700 transition peer-checked:bg-[#a94e83] after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5"></span>
                </label>
              </div>
              <AvailabilityIntervalsEditor
                v-model="draft.weekly[day.value].intervals"
                :disabled="!draft.weekly[day.value].enabled"
                title="Períodos disponíveis"
                description="Exemplo: 08:00–12:00 e 14:00–20:00."
                add-label="Adicionar intervalo"
              />
            </article>
          </div>
        </template>

        <!-- PERÍODOS ESPECIAIS -->
        <template v-else-if="abaAtiva === 'periodos'">
          <div class="mb-4 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-4">
            <p class="text-xs font-semibold text-[#f0c5df]">O que são períodos especiais?</p>
            <p class="mt-1 text-[10px] leading-relaxed text-zinc-400">Crie uma regra que vale para várias datas seguidas. Por exemplo: fechar uma semana de férias ou trabalhar em horário diferente durante uma semana inteira. A regra será aplicada a todos os dias, inclusive sábados e domingos, dentro do intervalo escolhido.</p>
          </div>

          <div class="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div class="space-y-4">
              <div class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <div class="mb-3">
                  <p class="text-xs font-semibold text-zinc-200">Período de validade</p>
                  <p class="mt-1 text-[10px] text-zinc-500">Escolha o primeiro e o último dia da regra.</p>
                </div>
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label class="block">
                    <span class="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-zinc-500">Data inicial</span>
                    <input v-model="rangeStartDate" type="date" class="w-full min-w-0 rounded-lg border border-white/[0.09] bg-[#100b13] px-2.5 py-3 text-xs text-zinc-100 outline-none focus:border-[#d982b5]/50" />
                  </label>
                  <label class="block">
                    <span class="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-zinc-500">Data final</span>
                    <input v-model="rangeEndDate" type="date" :min="rangeStartDate || undefined" class="w-full min-w-0 rounded-lg border border-white/[0.09] bg-[#100b13] px-2.5 py-3 text-xs text-zinc-100 outline-none focus:border-[#d982b5]/50" />
                  </label>
                </div>
                <p class="mt-3 text-[10px] font-medium capitalize text-[#e8bfd6]">{{ rangeDescription }}</p>
              </div>

              <div class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p class="mb-3 text-xs font-semibold text-zinc-200">Como será o expediente nesse período?</p>
                <div class="space-y-2">
                  <label class="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition" :class="rangeMode === 'closed' ? 'border-rose-300/25 bg-rose-300/[0.045]' : 'border-white/[0.06] hover:bg-white/[0.025]'">
                    <input v-model="rangeMode" type="radio" value="closed" class="mt-0.5 accent-rose-300" />
                    <span><strong class="block text-[11px] text-zinc-200">Fechar todo o período</strong><small class="mt-1 block text-[9px] text-zinc-500">Nenhum dia dentro dessas datas aceitará novos agendamentos.</small></span>
                  </label>
                  <label class="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition" :class="rangeMode === 'custom' ? 'border-[#d982b5]/30 bg-[#d982b5]/[0.06]' : 'border-white/[0.06] hover:bg-white/[0.025]'">
                    <input v-model="rangeMode" type="radio" value="custom" class="mt-0.5 accent-[#d982b5]" />
                    <span><strong class="block text-[11px] text-zinc-200">Definir expediente especial</strong><small class="mt-1 block text-[9px] text-zinc-500">Repete os mesmos horários em cada dia do período.</small></span>
                  </label>
                </div>
              </div>
            </div>

            <div class="space-y-4">
              <div v-if="rangeMode === 'custom'" class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <AvailabilityIntervalsEditor
                  v-model="rangeIntervals"
                  title="Horários de atendimento"
                  description="Estes períodos serão repetidos em cada dia do intervalo escolhido. Ex.: 09:00–12:00 e 13:00–18:00."
                  add-label="Adicionar horário"
                />
              </div>

              <div v-if="rangeMode === 'custom'" class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <AvailabilityIntervalsEditor
                  v-model="rangeBlockedIntervals"
                  title="Pausas diárias (opcional)"
                  description="Bloqueia o mesmo intervalo em todos os dias do período, desde que esteja dentro do expediente."
                  add-label="Adicionar pausa"
                />
              </div>

              <div v-if="rangeMode === 'closed'" class="rounded-xl border border-rose-300/15 bg-rose-300/[0.045] p-4">
                <p class="text-xs font-semibold text-rose-200">Período sem expediente</p>
                <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">As datas ficarão indisponíveis no agendamento online. Os atendimentos já existentes não serão apagados nem cancelados automaticamente.</p>
              </div>

              <label class="block rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <span class="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Observação interna (opcional)</span>
                <input v-model="rangeNote" type="text" maxlength="160" placeholder="Ex.: férias, reforma, horário de verão..." class="w-full rounded-lg border border-white/[0.09] bg-[#100b13] px-3 py-2.5 text-xs text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-[#d982b5]/50" />
              </label>

              <div class="flex flex-wrap items-center gap-2">
                <button v-if="editingRangeId" type="button" class="rounded-lg border border-white/[0.08] px-3 py-2.5 text-[10px] font-semibold text-zinc-400 transition hover:bg-white/[0.04]" @click="resetRangeForm">Cancelar edição</button>
                <button type="button" class="rounded-lg bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-4 py-2.5 text-[10px] font-semibold text-white transition hover:brightness-110" @click="applyRangeRule">
                  {{ editingRangeId ? 'Atualizar período' : 'Adicionar período' }}
                </button>
              </div>
            </div>
          </div>

          <div class="mt-6">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-semibold text-zinc-100">Períodos cadastrados</h3>
                <p class="mt-1 text-[10px] text-zinc-500">Você pode editar ou remover uma regra quando precisar.</p>
              </div>
              <span class="rounded-full border border-white/[0.08] px-2.5 py-1 text-[9px] text-zinc-500">{{ dateRanges.length }} {{ dateRanges.length === 1 ? 'período' : 'períodos' }}</span>
            </div>

            <div v-if="!dateRanges.length" class="rounded-xl border border-dashed border-white/[0.09] px-4 py-7 text-center">
              <p class="text-xs font-medium text-zinc-400">Nenhum período especial cadastrado.</p>
              <p class="mt-1 text-[10px] text-zinc-600">Adicione um período acima para fechar vários dias ou repetir um expediente especial.</p>
            </div>

            <div v-else class="space-y-2">
              <article v-for="range in dateRanges" :key="range.id" class="flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                <div class="flex min-w-0 items-start gap-3">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" :class="range.mode === 'closed' ? 'bg-rose-300/10 text-rose-200' : 'bg-[#d982b5]/10 text-[#e8bad5]'">
                    <span class="text-base">{{ range.mode === 'closed' ? '×' : '◷' }}</span>
                  </span>
                  <div class="min-w-0">
                    <p class="text-xs font-semibold text-zinc-200">{{ formatDate(range.startDate) }} <span class="text-zinc-600">—</span> {{ formatDate(range.endDate) }}</p>
                    <p class="mt-1 text-[10px]" :class="range.mode === 'closed' ? 'text-rose-200/80' : 'text-[#e8bad5]'">
                      {{ range.mode === 'closed' ? 'Fechado durante todo o período' : range.intervals.map((item) => `${item.start}–${item.end}`).join(' · ') }}
                    </p>
                    <p v-if="range.note" class="mt-1 truncate text-[10px] text-zinc-600">{{ range.note }}</p>
                  </div>
                </div>
                <div class="flex shrink-0 gap-2">
                  <button type="button" class="rounded-lg border border-white/[0.08] px-3 py-2 text-[10px] font-semibold text-zinc-400 transition hover:bg-white/[0.05] hover:text-white" @click="editRange(range)">Editar</button>
                  <button type="button" class="rounded-lg border border-rose-300/15 px-3 py-2 text-[10px] font-semibold text-rose-200/80 transition hover:bg-rose-300/[0.07]" @click="removeRange(range.id)">Remover</button>
                </div>
              </article>
            </div>
          </div>

          <div class="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3 text-[10px] leading-relaxed text-zinc-500">
            Os períodos especiais substituem a escala semanal nas datas abrangidas. Uma exceção configurada em uma data específica tem prioridade sobre o período. Não é permitido cadastrar dois períodos especiais com datas sobrepostas.
          </div>
        </template>

        <!-- EXCEÇÕES POR DATA -->
        <template v-else>
          <div class="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div class="space-y-4">
              <div class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <label class="block">
                  <span class="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Escolha a data</span>
                  <input v-model="selectedDate" type="date" class="w-full rounded-lg border border-white/[0.09] bg-[#100b13] px-3 py-3 text-xs text-zinc-100 outline-none focus:border-[#d982b5]/50" />
                </label>
                <p class="mt-3 text-[11px] font-medium capitalize text-[#e8bfd6]">{{ selectedDateLabel }}</p>
                <p class="mt-1 text-[10px] text-zinc-600">{{ WEEK_DAYS[selectedWeekday].label }} · esta regra vale somente para esta data.</p>
              </div>

              <div class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p class="mb-3 text-xs font-semibold text-zinc-200">Como será esse dia?</p>
                <div class="space-y-2">
                  <label class="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition" :class="dateMode === 'weekly' ? 'border-[#d982b5]/30 bg-[#d982b5]/[0.06]' : 'border-white/[0.06] hover:bg-white/[0.025]'">
                    <input v-model="dateMode" type="radio" value="weekly" class="mt-0.5 accent-[#d982b5]" />
                    <span><strong class="block text-[11px] text-zinc-200">Seguir o expediente semanal</strong><small class="mt-1 block text-[9px] text-zinc-500">Usa a escala semanal quando não existir um período especial. Para abrir uma data dentro de um período fechado, escolha “Definir horários diferentes”.</small></span>
                  </label>
                  <label class="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition" :class="dateMode === 'custom' ? 'border-[#d982b5]/30 bg-[#d982b5]/[0.06]' : 'border-white/[0.06] hover:bg-white/[0.025]'">
                    <input v-model="dateMode" type="radio" value="custom" class="mt-0.5 accent-[#d982b5]" />
                    <span><strong class="block text-[11px] text-zinc-200">Definir horários diferentes</strong><small class="mt-1 block text-[9px] text-zinc-500">Substitui os horários somente nesta data.</small></span>
                  </label>
                  <label class="flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition" :class="dateMode === 'closed' ? 'border-rose-300/25 bg-rose-300/[0.045]' : 'border-white/[0.06] hover:bg-white/[0.025]'">
                    <input v-model="dateMode" type="radio" value="closed" class="mt-0.5 accent-rose-300" />
                    <span><strong class="block text-[11px] text-zinc-200">Fechar o dia inteiro</strong><small class="mt-1 block text-[9px] text-zinc-500">Nenhuma cliente poderá marcar nessa data.</small></span>
                  </label>
                </div>
              </div>
            </div>

            <div class="space-y-4">
              <div v-if="dateMode === 'custom'" class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <AvailabilityIntervalsEditor v-model="dateIntervals" title="Horários especiais desta data" description="Exemplo: abrir somente das 10:00 às 16:00." add-label="Adicionar período" />
              </div>
              <div v-if="dateMode !== 'closed'" class="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <AvailabilityIntervalsEditor v-model="dateBlockedIntervals" title="Bloquear horários específicos" description="O período bloqueado não poderá receber agendamentos, mesmo que esteja dentro do expediente." add-label="Bloquear período" />
              </div>
              <div v-if="dateMode === 'closed'" class="rounded-xl border border-rose-300/15 bg-rose-300/[0.045] p-4">
                <p class="text-xs font-semibold text-rose-200">Dia indisponível</p>
                <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">A data ficará bloqueada no calendário de agendamento online. Os compromissos já existentes não serão apagados.</p>
              </div>
              <label class="block rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                <span class="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Observação interna (opcional)</span>
                <input v-model="dateNote" type="text" maxlength="160" placeholder="Ex.: compromisso pessoal, feriado..." class="w-full rounded-lg border border-white/[0.09] bg-[#100b13] px-3 py-2.5 text-xs text-zinc-100 outline-none placeholder:text-zinc-700 focus:border-[#d982b5]/50" />
              </label>
              <div class="flex flex-wrap gap-2">
                <button type="button" class="rounded-lg border border-white/[0.08] px-3 py-2 text-[10px] font-semibold text-zinc-400 transition hover:bg-white/[0.04]" @click="removeDateRule">Remover exceção</button>
                <button type="button" class="rounded-lg border border-[#d982b5]/20 bg-[#d982b5]/[0.07] px-3 py-2 text-[10px] font-semibold text-[#e8bad5] transition hover:bg-[#d982b5]/[0.12]" @click="applyDateRule">Aplicar à data</button>
              </div>
            </div>
          </div>
          <div class="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.018] p-3 text-[10px] leading-relaxed text-zinc-500">
            O fechamento de um dia ou os horários personalizados de uma data têm prioridade. Períodos especiais prevalecem sobre a escala semanal e sobre exceções antigas do tipo “Seguir o expediente semanal”. Remover a exceção faz a regra do período especial ou do expediente semanal voltar a valer.
          </div>
        </template>

        <p v-if="erro" role="alert" class="mt-4 rounded-lg border border-rose-300/15 bg-rose-300/[0.05] px-3 py-2.5 text-[10px] text-rose-200">{{ erro }}</p>
        <p v-if="sucesso" role="status" class="mt-4 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.05] px-3 py-2.5 text-[10px] text-emerald-200">{{ sucesso }}</p>
      </div>

      <footer class="flex flex-col-reverse gap-2 border-t border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p class="text-[9px] leading-relaxed text-zinc-600">As alterações também serão usadas pelo agendamento online.</p>
        <div class="flex gap-2">
          <button type="button" class="flex-1 rounded-xl border border-white/[0.08] px-4 py-3 text-[11px] font-semibold text-zinc-400 transition hover:bg-white/[0.04] sm:flex-none" @click="close">Cancelar</button>
          <button type="button" :disabled="salvando" class="flex-1 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3 text-[11px] font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:brightness-110 sm:flex-none" @click="saveAll">{{ salvando ? 'Salvando...' : 'Salvar horários' }}</button>
        </div>
      </footer>
    </section>
  </div>
</template>
