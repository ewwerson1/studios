<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import transactionService from '../../services/transactionService.js'
import appointmentService from '../../services/appointmentService.js'
import FinanceMetricCard from './FinanceMetricCard.vue'
import FinanceChart from './FinanceChart.vue'
import FinanceProcedureRanking from './FinanceProcedureRanking.vue'
import FinanceReceivables from './FinanceReceivables.vue'
import FinancePaymentHistory from './FinancePaymentHistory.vue'
import FinanceTransactionModal from './FinanceTransactionModal.vue'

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

const PAYMENT_METHOD_LABELS = {
  dinheiro: 'Dinheiro',
  pix: 'PIX',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  transferencia: 'Transferência',
  outro: 'Outro',
}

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

function extractList(response, key) {
  if (Array.isArray(response?.data?.[key])) return response.data[key]
  if (Array.isArray(response?.[key])) return response[key]
  return []
}

const transactions = ref([])
const appointments = ref([])
const loading = ref(true)
const loadError = ref('')
const selectedPeriod = ref('month')
const anchorDate = ref(midnight(new Date()))
const chartStyle = ref('area')

const transactionModalOpen = ref(false)
const transactionBeingEdited = ref(null)
const transactionSaving = ref(false)
const transactionError = ref('')

let loadRequestId = 0

const fmtMoeda = (value) => new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 2,
}).format(Number(value) || 0)

function fmtData(value) {
  const date = parseDate(value)
  return date
    ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Data não informada'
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
    return start.toLocaleDateString('pt-BR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    })
  }

  if (selectedPeriod.value === 'week') {
    const lastDay = new Date(end)
    lastDay.setDate(lastDay.getDate() - 1)
    return `${start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} — ${lastDay.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`
  }

  if (selectedPeriod.value === 'year') return String(start.getFullYear())
  return start.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
})

async function loadFinanceData() {
  const requestId = ++loadRequestId
  loading.value = true
  loadError.value = ''

  try {
    const [transactionsResponse, appointmentsResponse] = await Promise.all([
      // Carrega todas as transações para não esconder entradas pendentes antigas.
      // O filtro do período selecionado é aplicado nos dados computados abaixo.
      transactionService.getAll(),
      // A lista completa é necessária para mostrar todos os saldos ainda a receber.
      appointmentService.getAll(),
    ])

    if (requestId !== loadRequestId) return

    transactions.value = extractList(transactionsResponse, 'transactions')
    appointments.value = extractList(appointmentsResponse, 'appointments')
  } catch (error) {
    if (requestId !== loadRequestId) return

    console.error('Erro ao carregar o Financeiro:', error)
    loadError.value = error?.response?.data?.message || error?.message || 'Não foi possível carregar os dados financeiros.'
  } finally {
    if (requestId === loadRequestId) loading.value = false
  }
}

onMounted(loadFinanceData)
watch([selectedPeriod, anchorDate], loadFinanceData)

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

function getAppointmentDetails(transaction) {
  const appointment = transaction.appointment && typeof transaction.appointment === 'object'
    ? transaction.appointment
    : null
  const snapshot = transaction.appointmentSnapshot || {}
  const procedures = Array.isArray(appointment?.procedures) ? appointment.procedures : []

  const service = procedures.length
    ? procedures.map((item) => item.name).filter(Boolean).join(' + ')
    : appointment?.serviceName || snapshot.serviceName || ''

  const client = appointment?.client?.name || snapshot.clientName || ''

  return { appointment, procedures, client, service, snapshot }
}

const periodTransactions = computed(() => transactions.value
  .filter((transaction) => isInSelectedPeriod(transaction.date))
  .sort((a, b) => (parseDate(b.date)?.getTime() || 0) - (parseDate(a.date)?.getTime() || 0)))

const receivedTransactions = computed(() => periodTransactions.value.filter((item) =>
  item.type === 'entrada' && item.status === 'pago',
))

const paidExpenses = computed(() => periodTransactions.value.filter((item) =>
  item.type === 'saida' && item.status === 'pago',
))

const appointmentReceivables = computed(() => appointments.value
  .filter((appointment) => appointment.status !== 'cancelado' && appointment.paymentStatus !== 'pago')
  .map((appointment) => {
    const details = getAppointmentDetails({
      appointment,
      appointmentSnapshot: {
        clientName: appointment.client?.name || '',
        serviceName: appointment.serviceName || '',
      },
    })
    const total = Math.max(0, Number(appointment.price) || 0)
    const date = parseDate(appointment.startAt)

    return {
      id: `appointment-${appointment._id || appointment.id}`,
      client: details.client || 'Cliente não informada',
      service: details.service || 'Procedimento não informado',
      date: appointment.startAt,
      paid: 0,
      balance: total,
      overdue: Boolean(date && midnight(date) < midnight(new Date()) && total > 0),
      source: 'appointment',
    }
  })
  .filter((item) => item.balance > 0))

const manualReceivables = computed(() => transactions.value
  .filter((transaction) => transaction.source !== 'appointment'
    && transaction.type === 'entrada'
    && transaction.status === 'pendente')
  .map((transaction) => ({
    id: `transaction-${transaction._id || transaction.id}`,
    client: 'Lançamento manual',
    service: transaction.description || transaction.category,
    date: transaction.date,
    paid: 0,
    balance: Math.max(0, Number(transaction.amount) || 0),
    overdue: Boolean(parseDate(transaction.date)
      && midnight(parseDate(transaction.date)) < midnight(new Date())),
    source: 'manual',
  })))

const receivables = computed(() => [...appointmentReceivables.value, ...manualReceivables.value]
  .sort((a, b) => (parseDate(a.date)?.getTime() || 0) - (parseDate(b.date)?.getTime() || 0)))

const periodAppointments = computed(() => appointments.value.filter((appointment) =>
  appointment.status !== 'cancelado' && isInSelectedPeriod(appointment.startAt),
))

const totalReceived = computed(() => receivedTransactions.value.reduce(
  (sum, transaction) => sum + (Number(transaction.amount) || 0), 0,
))

const totalExpenses = computed(() => paidExpenses.value.reduce(
  (sum, transaction) => sum + (Number(transaction.amount) || 0), 0,
))

const totalReceivable = computed(() => receivables.value.reduce(
  (sum, item) => sum + item.balance, 0,
))

const totalScheduled = computed(() => periodAppointments.value.reduce(
  (sum, appointment) => sum + (Number(appointment.price) || 0), 0,
))

const metricCards = computed(() => [
  {
    title: 'Recebido no período',
    value: fmtMoeda(totalReceived.value),
    description: `${receivedTransactions.value.length} entrada(s) paga(s)`,
    icon: '↗',
    tone: 'green',
  },
  {
    title: 'Despesas pagas',
    value: fmtMoeda(totalExpenses.value),
    description: `${paidExpenses.value.length} saída(s) paga(s)`,
    icon: '↘',
    tone: 'amber',
  },
  {
    title: 'Ainda tenho a receber',
    value: fmtMoeda(totalReceivable.value),
    description: `${receivables.value.length} pendência(s)`,
    icon: '◷',
    tone: 'pink',
  },
  {
    title: 'Valor dos agendamentos',
    value: fmtMoeda(totalScheduled.value),
    description: `${periodAppointments.value.length} atendimento(s) no período`,
    icon: '▦',
    tone: 'violet',
  },
])

function getProcedureParts(transaction) {
  if (transaction.source !== 'appointment') return []

  const { procedures, service, appointment, snapshot } = getAppointmentDetails(transaction)

  if (procedures.length) {
    return procedures.map((procedure) => ({
      name: procedure.name || 'Procedimento sem nome',
      category: procedure.category || 'Sem categoria',
      price: Math.max(0, Number(procedure.price) || 0),
    }))
  }

  return [{
    name: service || snapshot.serviceName || appointment?.serviceName || 'Atendimento anterior',
    category: 'Atendimento',
    price: Math.max(0, Number(transaction.amount) || 0),
  }]
}

function allocatePayment(amount, parts) {
  if (!parts.length) return []
  if (parts.length === 1) return [{ ...parts[0], allocated: amount }]

  const totalWeight = parts.reduce((sum, part) => sum + part.price, 0)
  const weights = totalWeight > 0
    ? parts.map((part) => part.price / totalWeight)
    : parts.map(() => 1 / parts.length)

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

  for (const transaction of receivedTransactions.value) {
    const parts = allocatePayment(Number(transaction.amount) || 0, getProcedureParts(transaction))

    for (const part of parts) {
      const key = `${part.name}::${part.category}`
      if (!map.has(key)) {
        map.set(key, {
          name: part.name,
          category: part.category,
          received: 0,
          appointments: new Set(),
        })
      }

      const entry = map.get(key)
      entry.received += part.allocated

      const appointmentId = transaction.appointment?._id || transaction.appointment
      if (appointmentId) entry.appointments.add(String(appointmentId))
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

  for (const transaction of receivedTransactions.value) {
    if (transaction.source === 'appointment') {
      const parts = allocatePayment(Number(transaction.amount) || 0, getProcedureParts(transaction))
      for (const part of parts) {
        map.set(part.category, (map.get(part.category) || 0) + part.allocated)
      }
    } else {
      const category = transaction.category || 'Outras entradas'
      map.set(category, (map.get(category) || 0) + (Number(transaction.amount) || 0))
    }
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
    labels = Array.from({ length: 12 }, (_, index) => new Date(start.getFullYear(), index, 1)
      .toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''))
    values = Array(12).fill(0)
    getIndex = (date) => date.getMonth()
  } else {
    const daysInMonth = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    labels = Array.from({ length: daysInMonth }, (_, index) => String(index + 1).padStart(2, '0'))
    values = Array(daysInMonth).fill(0)
    getIndex = (date) => date.getDate() - 1
  }

  for (const transaction of receivedTransactions.value) {
    const date = parseDate(transaction.date)
    if (!date) continue

    const index = getIndex(date)
    if (index >= 0 && index < values.length) values[index] += Number(transaction.amount) || 0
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
      type: 'category',
      boundaryGap: isBar,
      data: labels,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } },
      axisLabel: { color: '#827582', fontSize: 10, interval: selectedPeriod.value === 'month' ? 2 : 'auto' },
    },
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        color: '#827582',
        fontSize: 10,
        formatter: (value) => value >= 1000 ? `R$ ${(value / 1000).toFixed(1)}k` : `R$ ${value}`,
      },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.055)', type: 'dashed' } },
    },
    series: [{
      name: 'Recebido',
      type: seriesType,
      data: values,
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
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
    backgroundColor: '#211722',
    borderColor: 'rgba(226,145,190,0.22)',
    textStyle: { color: '#f4eaf1', fontSize: 11 },
    formatter: (item) => `${item.name}<br/><strong>${fmtMoeda(item.value)}</strong> · ${item.percent}%`,
  },
  legend: {
    bottom: 0,
    left: 'center',
    textStyle: { color: '#9d8d9d', fontSize: 10 },
    itemWidth: 8,
    itemHeight: 8,
    itemGap: 14,
  },
  series: [{
    name: 'Receita por categoria',
    type: 'pie',
    radius: ['52%', '72%'],
    center: ['50%', '43%'],
    avoidLabelOverlap: true,
    itemStyle: { borderColor: '#19121d', borderWidth: 4, borderRadius: 5 },
    label: { show: true, color: '#d8cbd7', fontSize: 10, formatter: '{d}%' },
    labelLine: { length: 10, length2: 8, lineStyle: { color: 'rgba(255,255,255,.22)' } },
    emphasis: { scale: true, scaleSize: 7, label: { fontSize: 12, fontWeight: 'bold' } },
    data: categoryRanking.value,
  }],
}))

const visibleMovements = computed(() => periodTransactions.value.slice(0, 30).map((transaction) => {
  const details = getAppointmentDetails(transaction)
  const linked = transaction.source === 'appointment'

  return {
    id: String(transaction._id || transaction.id),
    client: linked ? (details.client || 'Cliente não identificada') : transaction.description,
    service: linked ? (details.service || 'Atendimento') : (transaction.category || 'Lançamento manual'),
    description: transaction.description,
    category: transaction.category,
    amount: Number(transaction.amount) || 0,
    method: PAYMENT_METHOD_LABELS[transaction.paymentMethod] || transaction.paymentMethod || 'Não informado',
    date: transaction.date,
    type: transaction.type,
    status: transaction.status,
    source: transaction.source || 'manual',
    estimated: Boolean(transaction.estimatedDate),
    canManage: transaction.source !== 'appointment',
    raw: transaction,
  }
}))

function openCreateTransaction() {
  transactionBeingEdited.value = null
  transactionError.value = ''
  transactionModalOpen.value = true
}

function openEditTransaction(movement) {
  if (!movement?.canManage) return
  transactionBeingEdited.value = movement.raw
  transactionError.value = ''
  transactionModalOpen.value = true
}

function closeTransactionModal() {
  if (transactionSaving.value) return
  transactionModalOpen.value = false
  transactionBeingEdited.value = null
  transactionError.value = ''
}

async function saveTransaction(payload) {
  if (transactionSaving.value) return
  transactionSaving.value = true
  transactionError.value = ''

  try {
    if (transactionBeingEdited.value?._id || transactionBeingEdited.value?.id) {
      const id = transactionBeingEdited.value._id || transactionBeingEdited.value.id
      await transactionService.update(id, payload)
    } else {
      await transactionService.create(payload)
    }

    transactionModalOpen.value = false
    transactionBeingEdited.value = null
    await loadFinanceData()
  } catch (error) {
    console.error('Erro ao salvar lançamento financeiro:', error)
    transactionError.value = error?.response?.data?.message || error?.message || 'Não foi possível salvar o lançamento.'
  } finally {
    transactionSaving.value = false
  }
}

async function deleteTransaction(movement) {
  if (!movement?.canManage) return

  const confirmed = window.confirm(`Deseja excluir o lançamento "${movement.description}"?`)
  if (!confirmed) return

  try {
    await transactionService.delete(movement.id)
    await loadFinanceData()
  } catch (error) {
    console.error('Erro ao excluir lançamento financeiro:', error)
    loadError.value = error?.response?.data?.message || error?.message || 'Não foi possível excluir o lançamento.'
  }
}

function exportReport() {
  const header = ['Data', 'Tipo', 'Descrição', 'Categoria', 'Forma de pagamento', 'Situação', 'Valor']
  const rows = periodTransactions.value.map((transaction) => [
    transaction.date || '',
    transaction.type === 'entrada' ? 'Entrada' : 'Saída',
    transaction.description || '',
    transaction.category || '',
    PAYMENT_METHOD_LABELS[transaction.paymentMethod] || transaction.paymentMethod || 'Não informado',
    transaction.status === 'pago' ? 'Pago' : 'Pendente',
    Number(transaction.amount || 0).toFixed(2).replace('.', ','),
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
          <p class="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">Acompanhe seus recebimentos, despesas, valores pendentes e o desempenho de cada procedimento.</p>
          <p class="mt-3 text-[11px] capitalize text-zinc-600">{{ new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) }}</p>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex w-fit items-center gap-2 rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/[0.08] px-4 py-3 text-xs font-semibold text-[#edc3dc] transition hover:border-[#d982b5]/40 hover:bg-[#d982b5]/[0.14]"
            @click="openCreateTransaction"
          >
            <span class="text-base">＋</span>
            Novo lançamento
          </button>
          <button
            type="button"
            class="inline-flex w-fit items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-xs font-semibold text-zinc-300 transition hover:border-[#d982b5]/25 hover:bg-[#d982b5]/[0.06]"
            @click="exportReport"
          >
            <span class="text-base">⇩</span>
            Exportar CSV
          </button>
        </div>
      </header>

      <div v-if="loadError" role="alert" class="flex flex-col gap-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs leading-relaxed text-rose-200">{{ loadError }}</p>
        <button type="button" class="w-fit rounded-lg border border-rose-300/20 px-3 py-2 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-300/10" @click="loadFinanceData">Tentar novamente</button>
      </div>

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

      <div v-if="loading" class="rounded-xl border border-white/[0.07] bg-[#19121d]/80 px-5 py-8 text-center text-xs text-zinc-400">
        Carregando movimentações e agendamentos...
      </div>

      <template v-else>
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
                <p class="mt-1 text-xs text-zinc-500">Entradas efetivamente pagas no período selecionado.</p>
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
              <p class="mt-1 text-xs text-zinc-500">Distribuição dos recebimentos por categoria ou procedimento.</p>
            </div>
            <div v-if="categoryRanking.length" class="mt-3">
              <FinanceChart :option="categoryChartOption" height="300px" />
            </div>
            <div v-else class="flex min-h-[300px] flex-col items-center justify-center text-center">
              <span class="text-3xl text-[#d982b5]/50">◌</span>
              <p class="mt-3 text-sm font-medium text-zinc-300">Sem dados para este período</p>
              <p class="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">Os recebimentos registrados aparecerão aqui.</p>
            </div>
          </article>
        </section>

        <!-- Procedimentos e contas a receber -->
        <section class="grid min-w-0 grid-cols-1 gap-5 2xl:grid-cols-2">
          <FinanceProcedureRanking :procedures="procedureRanking" :format-currency="fmtMoeda" />
          <FinanceReceivables :items="receivables" :format-currency="fmtMoeda" :format-date="fmtData" />
        </section>

        <!-- Histórico -->
        <FinancePaymentHistory
          :movements="visibleMovements"
          :format-currency="fmtMoeda"
          :format-date-time="fmtDataHora"
          @edit="openEditTransaction"
          @delete="deleteTransaction"
        />
      </template>

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> GESTÃO FINANCEIRA</span>
        <span class="normal-case tracking-normal text-zinc-600">Transações e agendamentos sincronizados com o banco de dados.</span>
      </footer>
    </div>

    <FinanceTransactionModal
      :aberto="transactionModalOpen"
      :transaction="transactionBeingEdited"
      :saving="transactionSaving"
      :external-error="transactionError"
      @close="closeTransactionModal"
      @save="saveTransaction"
    />
  </main>
</template>
