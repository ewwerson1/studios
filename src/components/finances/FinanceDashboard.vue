<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FinanceMetricCard from './FinanceMetricCard.vue'
import FinanceChart from './FinanceChart.vue'
import FinanceProcedureRanking from './FinanceProcedureRanking.vue'
import FinanceReceivables from './FinanceReceivables.vue'
import FinancePaymentHistory from './FinancePaymentHistory.vue'

const AGENDA_STORAGE_KEY = 'agenda_rosa_v1'

const periodOptions = [
  { value: 'day', label: 'Diário' },
  { value: 'week', label: 'Semanal' },
  { value: 'month', label: 'Mensal' },
  { value: 'year', label: 'Anual' },
]

const chartOptions = [
  { value: 'area', label: 'Área' },
  { value: 'line', label: 'Linha' },
  { value: 'bar', label: 'Barras' },
]

function midnight(date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const text = String(value)
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  const parsed = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(text)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

function readAppointments() {
  try {
    const saved = JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch (error) {
    console.warn('Não foi possível ler os dados da Agenda:', error)
    return []
  }
}

const appointments = ref(readAppointments())
const selectedPeriod = ref('month')
const anchorDate = ref(midnight(new Date()))
const chartStyle = ref('area')

function refreshData() {
  appointments.value = readAppointments()
}

let refreshTimer = null
onMounted(() => {
  window.addEventListener('storage', refreshData)
  window.addEventListener('focus', refreshData)
  // Permite atualizar o painel caso a Agenda grave dados enquanto a tela permanece aberta.
  refreshTimer = window.setInterval(refreshData, 5000)
})

onBeforeUnmount(() => {
  window.removeEventListener('storage', refreshData)
  window.removeEventListener('focus', refreshData)
  if (refreshTimer) window.clearInterval(refreshTimer)
})

const fmtMoeda = (value) => new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL', maximumFractionDigits: 2,
}).format(Number(value) || 0)

function fmtData(value) {
  const date = parseDate(value)
  return date ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Data não informada'
}

function fmtDataHora(value) {
  const date = parseDate(value)
  if (!date) return 'Data não informada'
  return `${date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} · ${date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
}

function getPeriodRange() {
  const base = midnight(anchorDate.value)
  if (selectedPeriod.value === 'day') {
    const end = new Date(base)
    end.setDate(end.getDate() + 1)
    return { start: base, end }
  }
  if (selectedPeriod.value === 'week') {
    const start = new Date(base)
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    return { start, end }
  }
  if (selectedPeriod.value === 'year') {
    const start = new Date(base.getFullYear(), 0, 1)
    return { start, end: new Date(base.getFullYear() + 1, 0, 1) }
  }
  const start = new Date(base.getFullYear(), base.getMonth(), 1)
  return { start, end: new Date(base.getFullYear(), base.getMonth() + 1, 1) }
}

const periodRange = computed(getPeriodRange)

const periodLabel = computed(() => {
  const { start, end } = periodRange.value
  if (selectedPeriod.value === 'day') {
    return start.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })
  }
  if (selectedPeriod.value === 'week') {
    const lastDay = new Date(end)
    lastDay.setDate(lastDay.getDate() - 1)
    return `${start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} — ${lastDay.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`
  }
  if (selectedPeriod.value === 'year') return String(start.getFullYear())
  return start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
})

function navigatePeriod(direction) {
  const current = anchorDate.value
  if (selectedPeriod.value === 'day') {
    const next = new Date(current)
    next.setDate(next.getDate() + direction)
    anchorDate.value = next
  } else if (selectedPeriod.value === 'week') {
    const next = new Date(current)
    next.setDate(next.getDate() + direction * 7)
    anchorDate.value = next
  } else if (selectedPeriod.value === 'year') {
    anchorDate.value = new Date(current.getFullYear() + direction, 0, 1)
  } else {
    anchorDate.value = new Date(current.getFullYear(), current.getMonth() + direction, 1)
  }
}

function goToToday() {
  anchorDate.value = midnight(new Date())
}

function isInSelectedPeriod(value) {
  const date = parseDate(value)
  return Boolean(date && date >= periodRange.value.start && date < periodRange.value.end)
}

const allMovements = computed(() => {
  const result = []

  for (const appointment of appointments.value) {
    const payments = Array.isArray(appointment.pagamentos) ? appointment.pagamentos : []
    const validPayments = payments
      .map((payment, index) => ({
        id: payment.id ?? `${appointment.id}-payment-${index}`,
        amount: Number(payment.valor) || 0,
        method: payment.forma || '',
        date: payment.data || appointment.inicio,
        appointment,
        estimated: false,
      }))
      .filter((payment) => payment.amount > 0)

    if (validPayments.length) {
      result.push(...validPayments)
    } else if (Number(appointment.valorPago) > 0) {
      // Registros antigos sem movimentações detalhadas: usa a data do agendamento como estimativa.
      result.push({
        id: `${appointment.id}-legacy-payment`,
        amount: Number(appointment.valorPago),
        method: '',
        date: appointment.inicio,
        appointment,
        estimated: true,
      })
    }
  }

  return result.sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0))
})

const periodMovements = computed(() => allMovements.value.filter((movement) => isInSelectedPeriod(movement.date)))

const periodAppointments = computed(() => appointments.value.filter((appointment) =>
  appointment.status !== 'cancelado' && isInSelectedPeriod(appointment.inicio),
))

const receivables = computed(() => appointments.value
  .filter((appointment) => appointment.status !== 'cancelado')
  .map((appointment) => {
    const total = Math.max(0, Number(appointment.valorTotal) || 0)
    const paid = Math.max(0, Number(appointment.valorPago) || 0)
    const balance = Math.max(0, total - paid)
    const date = parseDate(appointment.inicio)
    return {
      id: appointment.id,
      client: appointment.cliente || 'Cliente não informado',
      service: appointment.servico || (appointment.procedimentos || []).map((item) => item.nome).join(' + ') || 'Procedimento não informado',
      date: appointment.inicio,
      paid,
      balance,
      overdue: Boolean(date && midnight(date) < midnight(new Date()) && balance > 0),
    }
  })
  .filter((item) => item.balance > 0)
  .sort((a, b) => (parseDate(a.date)?.getTime() || 0) - (parseDate(b.date)?.getTime() || 0)))

const totalReceived = computed(() => periodMovements.value.reduce((sum, movement) => sum + movement.amount, 0))
const totalReceivable = computed(() => receivables.value.reduce((sum, item) => sum + item.balance, 0))
const totalScheduled = computed(() => periodAppointments.value.reduce((sum, appointment) => sum + (Number(appointment.valorTotal) || 0), 0))
const averageReceived = computed(() => {
  const uniqueAppointments = new Set(periodMovements.value.map((movement) => String(movement.appointment.id)))
  return uniqueAppointments.size ? totalReceived.value / uniqueAppointments.size : 0
})

const metricCards = computed(() => [
  {
    title: 'Recebido no período', value: fmtMoeda(totalReceived.value),
    description: `${periodMovements.value.length} recebimento(s) registrado(s)`, icon: '↗', tone: 'green',
  },
  {
    title: 'Ainda tenho a receber', value: fmtMoeda(totalReceivable.value),
    description: `${receivables.value.length} atendimento(s) com saldo pendente`, icon: '◷', tone: 'pink',
  },
  {
    title: 'Valor dos agendamentos', value: fmtMoeda(totalScheduled.value),
    description: `${periodAppointments.value.length} atendimento(s) no período`, icon: '▦', tone: 'violet',
  },
  {
    title: 'Recebimento médio', value: fmtMoeda(averageReceived.value),
    description: 'Média por atendimento com pagamento', icon: '◉', tone: 'amber',
  },
])

function getProcedureParts(appointment) {
  const procedures = Array.isArray(appointment.procedimentos) ? appointment.procedimentos : []
  if (procedures.length) {
    return procedures.map((procedure) => ({
      name: procedure.nome || 'Procedimento sem nome',
      category: procedure.categoria || 'Sem categoria',
      price: Math.max(0, Number(procedure.preco) || 0),
    }))
  }
  return [{ name: appointment.servico || 'Procedimento não identificado', category: 'Sem categoria', price: Math.max(0, Number(appointment.valorTotal) || 0) }]
}

function allocatePayment(amount, parts) {
  if (!parts.length) return []
  if (parts.length === 1) return [{ ...parts[0], allocated: amount }]
  const totalWeight = parts.reduce((sum, part) => sum + part.price, 0)
  const weights = totalWeight > 0 ? parts.map((part) => part.price / totalWeight) : parts.map(() => 1 / parts.length)
  let remaining = Math.round(amount * 100) / 100
  return parts.map((part, index) => {
    const allocated = index === parts.length - 1
      ? remaining
      : Math.round(amount * weights[index] * 100) / 100
    remaining = Math.round((remaining - allocated) * 100) / 100
    return { ...part, allocated }
  })
}

const procedureRanking = computed(() => {
  const map = new Map()
  for (const movement of periodMovements.value) {
    const appointment = movement.appointment
    const parts = allocatePayment(movement.amount, getProcedureParts(appointment))
    for (const part of parts) {
      const key = `${part.name}::${part.category}`
      if (!map.has(key)) map.set(key, { name: part.name, category: part.category, received: 0, appointments: new Set() })
      const entry = map.get(key)
      entry.received += part.allocated
      entry.appointments.add(String(appointment.id))
    }
  }
  const rows = [...map.values()].map((entry) => ({
    name: entry.name,
    category: entry.category,
    received: Number(entry.received.toFixed(2)),
    appointments: entry.appointments.size,
  })).sort((a, b) => b.received - a.received)
  const max = rows[0]?.received || 1
  return rows.map((row) => ({ ...row, share: Math.max(4, (row.received / max) * 100) }))
})

const categoryRanking = computed(() => {
  const map = new Map()
  for (const movement of periodMovements.value) {
    const parts = allocatePayment(movement.amount, getProcedureParts(movement.appointment))
    for (const part of parts) map.set(part.category, (map.get(part.category) || 0) + part.allocated)
  }
  return [...map.entries()]
    .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
    .sort((a, b) => b.value - a.value)
})

function buildBuckets() {
  const { start } = periodRange.value
  let labels = []
  let values = []
  let getIndex = () => -1

  if (selectedPeriod.value === 'day') {
    labels = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}h`)
    values = Array(24).fill(0)
    getIndex = (date) => date.getHours()
  } else if (selectedPeriod.value === 'week') {
    labels = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(start)
      day.setDate(day.getDate() + index)
      return day.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' }).replace('.', '')
    })
    values = Array(7).fill(0)
    getIndex = (date) => Math.floor((midnight(date).getTime() - start.getTime()) / 86_400_000)
  } else if (selectedPeriod.value === 'year') {
    labels = Array.from({ length: 12 }, (_, index) => new Date(start.getFullYear(), index, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''))
    values = Array(12).fill(0)
    getIndex = (date) => date.getMonth()
  } else {
    const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    labels = Array.from({ length: daysInMonth }, (_, index) => String(index + 1).padStart(2, '0'))
    values = Array(daysInMonth).fill(0)
    getIndex = (date) => date.getDate() - 1
  }

  for (const movement of periodMovements.value) {
    const date = parseDate(movement.date)
    if (!date) continue
    const index = getIndex(date)
    if (index >= 0 && index < values.length) values[index] += movement.amount
  }

  return { labels, values: values.map((value) => Number(value.toFixed(2))) }
}

const trendChartOption = computed(() => {
  const { labels, values } = buildBuckets()
  const seriesType = chartStyle.value === 'area' ? 'line' : chartStyle.value
  const isBar = seriesType === 'bar'
  return {
    animationDuration: 650,
    grid: { top: 24, right: 18, bottom: 8, left: 8, containLabel: true },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#211722',
      borderColor: 'rgba(226,145,190,0.22)',
      textStyle: { color: '#f4eaf1', fontSize: 11 },
      axisPointer: { type: isBar ? 'shadow' : 'line', lineStyle: { color: 'rgba(217,130,181,.45)' } },
      formatter: (params) => {
        const point = Array.isArray(params) ? params[0] : params
        return `<div style="font-size:11px;color:#bdaaba;margin-bottom:5px">${point.axisValue}</div><strong style="font-size:13px;color:#f2c4df">${fmtMoeda(point.value)}</strong>`
      },
    },
    xAxis: {
      type: 'category', boundaryGap: isBar, data: labels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } },
      axisLabel: { color: '#827582', fontSize: 10, interval: selectedPeriod.value === 'month' ? 2 : 'auto' },
    },
    yAxis: {
      type: 'value', min: 0,
      axisLabel: { color: '#827582', fontSize: 10, formatter: (value) => value >= 1000 ? `R$ ${(value / 1000).toFixed(1)}k` : `R$ ${value}` },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.055)', type: 'dashed' } },
    },
    series: [{
      name: 'Recebido', type: seriesType, data: values,
      smooth: true, symbol: 'circle', symbolSize: 7,
      showSymbol: selectedPeriod.value !== 'month' || chartStyle.value !== 'area',
      lineStyle: { width: 3, color: '#d982b5', shadowColor: 'rgba(217,130,181,.25)', shadowBlur: 12 },
      itemStyle: { color: '#e7a9cd', borderColor: '#3b2134', borderWidth: 2, borderRadius: isBar ? [6, 6, 0, 0] : 0 },
      areaStyle: chartStyle.value === 'area' ? { color: 'rgba(217,130,181,.20)' } : undefined,
      barMaxWidth: 25,
      emphasis: { focus: 'series', itemStyle: { color: '#f0bddc' } },
    }],
  }
})

const categoryChartOption = computed(() => ({
  color: ['#d982b5', '#a78bfa', '#69d6b0', '#e8b86d', '#8e83b8', '#d88b8b', '#82b4cf'],
  tooltip: {
    trigger: 'item',
    backgroundColor: '#211722', borderColor: 'rgba(226,145,190,0.22)',
    textStyle: { color: '#f4eaf1', fontSize: 11 },
    formatter: (item) => `${item.name}<br/><strong>${fmtMoeda(item.value)}</strong> · ${item.percent}%`,
  },
  legend: {
    bottom: 0, left: 'center',
    textStyle: { color: '#9d8d9d', fontSize: 10 },
    itemWidth: 8, itemHeight: 8, itemGap: 14,
  },
  series: [{
    name: 'Receita por categoria', type: 'pie', radius: ['52%', '72%'], center: ['50%', '43%'],
    avoidLabelOverlap: true,
    itemStyle: { borderColor: '#19121d', borderWidth: 4, borderRadius: 5 },
    label: { show: true, color: '#d8cbd7', fontSize: 10, formatter: '{d}%' },
    labelLine: { length: 10, length2: 8, lineStyle: { color: 'rgba(255,255,255,.22)' } },
    emphasis: { scale: true, scaleSize: 7, label: { fontSize: 12, fontWeight: 'bold' } },
    data: categoryRanking.value,
  }],
}))

const visibleMovements = computed(() => periodMovements.value.slice(0, 12).map((movement) => ({
  id: movement.id,
  client: movement.appointment.cliente || 'Cliente não informado',
  service: movement.appointment.servico || 'Procedimento não informado',
  amount: movement.amount,
  method: movement.method,
  date: movement.date,
  estimated: movement.estimated,
})))

function exportReport() {
  const header = ['Data', 'Cliente', 'Procedimentos', 'Forma de pagamento', 'Valor recebido']
  const rows = periodMovements.value.map((movement) => [
    movement.date || '',
    movement.appointment.cliente || '',
    movement.appointment.servico || '',
    movement.method || 'Não informado',
    movement.amount.toFixed(2).replace('.', ','),
  ])
  const escapeCell = (value) => `"${String(value).replace(/"/g, '""')}"`
  const csv = [header, ...rows].map((row) => row.map(escapeCell).join(';')).join('\r\n')
  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `studio-s-financeiro-${selectedPeriod.value}-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-1/4 h-[34rem] w-[34rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem] rounded-full bg-violet-700/10 blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem] rounded-full bg-rose-700/10 blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
      <!-- Cabeçalho -->
      <header class="flex flex-col gap-5 border-b border-white/[0.07] pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div class="mb-3 flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-[#e18abb] shadow-[0_0_12px_rgba(225,138,187,.65)]"></span>
            <span class="text-[10px] font-bold tracking-[0.22em] text-[#c58aaa]">STUDIO S · GESTÃO FINANCEIRA</span>
          </div>
          <h1 class="text-3xl font-semibold tracking-tight text-zinc-100 sm:text-4xl">Financeiro<span class="text-[#d982b5]">.</span></h1>
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">Acompanhe seus recebimentos, valores pendentes e o desempenho de cada procedimento.</p>
          <p class="mt-3 text-[11px] capitalize text-zinc-600">{{ new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) }}</p>
        </div>

        <button type="button" class="inline-flex w-fit items-center gap-2 rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/[0.08] px-4 py-3 text-xs font-semibold text-[#edc3dc] transition hover:border-[#d982b5]/40 hover:bg-[#d982b5]/[0.14]" @click="exportReport">
          <span class="text-base">⇩</span>
          Exportar recebimentos CSV
        </button>
      </header>

      <!-- Período e navegação -->
      <section class="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#19121d]/75 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p class="text-[10px] font-bold tracking-[0.17em] text-zinc-500">VISÃO DO PERÍODO</p>
          <div class="mt-1.5 flex flex-wrap items-center gap-3">
            <h2 class="text-lg font-semibold capitalize text-zinc-100">{{ periodLabel }}</h2>
            <button type="button" class="text-[10px] font-semibold text-[#dca0c4] transition hover:text-[#f0c8df]" @click="goToToday">Voltar para hoje</button>
          </div>
        </div>

        <div class="flex flex-col gap-3 sm:items-end">
          <div class="inline-flex w-fit rounded-xl border border-white/[0.08] bg-[#100b13]/80 p-1">
            <button
              v-for="option in periodOptions"
              :key="option.value"
              type="button"
              :class="selectedPeriod === option.value ? 'bg-[#713653]/55 text-[#f2c7df] shadow-sm ring-1 ring-[#d982b5]/15' : 'text-zinc-500 hover:text-zinc-200'"
              class="rounded-lg px-3 py-2 text-[11px] font-semibold transition sm:px-4"
              @click="selectedPeriod = option.value"
            >{{ option.label }}</button>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" aria-label="Período anterior" class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-zinc-300 transition hover:border-[#d982b5]/25 hover:bg-[#d982b5]/[0.08]" @click="navigatePeriod(-1)">‹</button>
            <span class="min-w-24 text-center text-[11px] text-zinc-500">{{ selectedPeriod === 'day' ? 'Dia' : selectedPeriod === 'week' ? 'Semana' : selectedPeriod === 'year' ? 'Ano' : 'Mês' }} selecionado</span>
            <button type="button" aria-label="Próximo período" class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.025] text-zinc-300 transition hover:border-[#d982b5]/25 hover:bg-[#d982b5]/[0.08]" @click="navigatePeriod(1)">›</button>
          </div>
        </div>
      </section>

      <!-- Indicadores -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <FinanceMetricCard v-for="metric in metricCards" :key="metric.title" v-bind="metric" />
      </section>

      <!-- Gráficos -->
      <section class="grid min-w-0 grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(330px,0.8fr)]">
        <article class="min-w-0 rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 shadow-[0_14px_45px_rgba(0,0,0,0.12)] sm:p-6">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">EVOLUÇÃO FINANCEIRA</p>
              <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Recebimentos ao longo do tempo</h3>
              <p class="mt-1 text-xs text-zinc-500">Acompanhe quando os pagamentos entraram no caixa.</p>
            </div>
            <div class="inline-flex w-fit rounded-lg border border-white/[0.07] bg-black/10 p-1">
              <button v-for="option in chartOptions" :key="option.value" type="button" :class="chartStyle === option.value ? 'bg-[#713653]/55 text-[#f2c7df]' : 'text-zinc-500 hover:text-zinc-200'" class="rounded-md px-3 py-1.5 text-[10px] font-semibold transition" @click="chartStyle = option.value">{{ option.label }}</button>
            </div>
          </div>
          <div class="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p class="text-2xl font-semibold tracking-tight text-zinc-100 tabular-nums">{{ fmtMoeda(totalReceived) }}</p>
            <span class="text-[10px] text-zinc-500">recebido no período</span>
          </div>
          <div class="mt-2">
            <FinanceChart :option="trendChartOption" height="310px" />
          </div>
        </article>

        <article class="min-w-0 rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 shadow-[0_14px_45px_rgba(0,0,0,0.12)] sm:p-6">
          <div>
            <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">COMPOSIÇÃO DA RECEITA</p>
            <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Receita por categoria</h3>
            <p class="mt-1 text-xs text-zinc-500">Distribuição dos valores recebidos por tipo de serviço.</p>
          </div>
          <div v-if="categoryRanking.length" class="mt-3">
            <FinanceChart :option="categoryChartOption" height="300px" />
          </div>
          <div v-else class="flex min-h-[300px] flex-col items-center justify-center text-center">
            <span class="text-3xl text-[#d982b5]/50">◌</span>
            <p class="mt-3 text-sm font-medium text-zinc-300">Sem dados para este período</p>
            <p class="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">Registre pagamentos na Agenda para visualizar a distribuição da receita.</p>
          </div>
        </article>
      </section>

      <!-- Procedimentos e contas a receber -->
      <section class="grid min-w-0 grid-cols-1 gap-5 2xl:grid-cols-2">
        <FinanceProcedureRanking :procedures="procedureRanking" :format-currency="fmtMoeda" />
        <FinanceReceivables :items="receivables" :format-currency="fmtMoeda" :format-date="fmtData" />
      </section>

      <!-- Histórico -->
      <FinancePaymentHistory :movements="visibleMovements" :format-currency="fmtMoeda" :format-date-time="fmtDataHora" />

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> GESTÃO FINANCEIRA</span>
        <span class="normal-case tracking-normal text-zinc-600">Dados sincronizados com os agendamentos salvos neste navegador.</span>
      </footer>
    </div>
  </main>
</template>
