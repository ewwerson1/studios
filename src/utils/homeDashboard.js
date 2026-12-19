const AGENDA_STORAGE_KEY = 'agenda_rosa_v1'
const CLIENTS_STORAGE_KEY = 'studio_s_clients_v1'
const PROFILE_STORAGE_KEY = 'studio_s_profile_demo_v1'

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

export function formatCurrency(value) {
  return brl.format(Number(value) || 0)
}

function readJSON(key, fallback = null) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch (error) {
    console.warn(`Não foi possível ler ${key}:`, error)
    return fallback
  }
}

function asArray(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.clients)) return value.clients
  if (Array.isArray(value?.clientes)) return value.clientes
  if (Array.isArray(value?.items)) return value.items
  if (Array.isArray(value?.data)) return value.data
  return []
}

function parseLocalDate(value) {
  if (!value) return null
  const text = String(value)
  // Os registros da Agenda usam ISO local sem timezone.
  const date = new Date(text.length === 10 ? `${text}T00:00:00` : text)
  return Number.isNaN(date.getTime()) ? null : date
}

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function startOfWeek(date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  const day = result.getDay()
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1))
  return result
}

function getProfileName(profile) {
  const data = profile?.profile || profile?.user || profile || {}
  const fullName = data.fullName || data.nomeCompleto || data.name || data.nome || data.displayName
  if (typeof fullName === 'string' && fullName.trim()) {
    return fullName.trim().split(/\s+/)[0]
  }
  return 'seja bem-vinda'
}

function appointmentStatus(item, now) {
  if (item.status === 'cancelado') return 'cancelado'
  if (item.status === 'concluido') return 'concluido'
  const start = parseLocalDate(item.inicio)
  const end = parseLocalDate(item.fim)
  if (!start || !end) return item.status || 'agendado'
  if (now >= start && now < end) return 'andamento'
  if (now >= end) return 'encerrado'
  return 'agendado'
}

function serviceNames(item) {
  if (Array.isArray(item.procedimentos) && item.procedimentos.length) {
    return item.procedimentos.map((procedure) => procedure?.nome).filter(Boolean).join(' · ')
  }
  return item.servico || 'Procedimento não informado'
}

function getPayments(item) {
  const movements = Array.isArray(item.pagamentos) ? item.pagamentos : []
  if (movements.length) {
    return movements.map((movement) => ({
      amount: Number(movement.valor) || 0,
      date: parseLocalDate(movement.data),
    }))
  }

  // Compatibilidade com registros antigos que só possuem valorPago.
  const paid = Number(item.valorPago) || 0
  const appointmentDate = parseLocalDate(item.inicio)
  return paid > 0 ? [{ amount: paid, date: appointmentDate }] : []
}

function normalizeAppointment(item, now) {
  const start = parseLocalDate(item.inicio)
  const end = parseLocalDate(item.fim)
  const status = appointmentStatus(item, now)
  return {
    ...item,
    start,
    end,
    status,
    dateLabel: start
      ? start.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
      : 'Data não informada',
    timeLabel: start
      ? start.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
      : '--:--',
    durationLabel: start && end
      ? `${Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000))} min`
      : '',
    serviceLabel: serviceNames(item),
    total: Number(item.valorTotal) || 0,
    paid: Number(item.valorPago) || 0,
  }
}

function getProcedureTotals(appointments, monthPrefix) {
  const totals = new Map()

  appointments.forEach((item) => {
    if (!item.inicio?.startsWith(monthPrefix) || item.status === 'cancelado') return
    const procedures = Array.isArray(item.procedimentos) ? item.procedimentos : []

    if (!procedures.length) {
      const name = item.servico || 'Outros serviços'
      totals.set(name, (totals.get(name) || 0) + (Number(item.valorTotal) || 0))
      return
    }

    procedures.forEach((procedure) => {
      const name = procedure?.nome || 'Procedimento'
      const price = Number(procedure?.preco) || 0
      totals.set(name, (totals.get(name) || 0) + price)
    })
  })

  return [...totals.entries()]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
}

export function buildHomeDashboard(now = new Date()) {
  const rawAppointments = asArray(readJSON(AGENDA_STORAGE_KEY, []))
  const appointments = rawAppointments
    .map((item) => normalizeAppointment(item, now))
    .filter((item) => item.start)

  const clients = asArray(readJSON(CLIENTS_STORAGE_KEY, []))
  const profile = readJSON(PROFILE_STORAGE_KEY, {})
  const today = dateKey(now)
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const weekStart = startOfWeek(now)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 7)

  const activeAppointments = appointments.filter((item) => item.status !== 'cancelado')
  const todayAppointments = activeAppointments
    .filter((item) => dateKey(item.start) === today)
    .sort((a, b) => a.start - b.start)

  const upcomingAppointments = activeAppointments
    .filter((item) => item.start >= now && item.status === 'agendado')
    .sort((a, b) => a.start - b.start)
    .slice(0, 5)

  const weekAppointments = activeAppointments.filter(
    (item) => item.start >= weekStart && item.start < weekEnd,
  )

  const monthAppointments = activeAppointments.filter((item) => item.inicio?.startsWith(monthPrefix))

  const payments = activeAppointments.flatMap((item) => getPayments(item))
  const receivedToday = payments
    .filter((movement) => movement.date && dateKey(movement.date) === today)
    .reduce((total, movement) => total + movement.amount, 0)
  const receivedMonth = payments
    .filter((movement) => movement.date && dateKey(movement.date).startsWith(monthPrefix))
    .reduce((total, movement) => total + movement.amount, 0)

  const receivable = activeAppointments.reduce(
    (total, item) => total + Math.max(0, item.total - item.paid),
    0,
  )
  const expectedMonth = monthAppointments.reduce((total, item) => total + item.total, 0)
  const completedMonth = monthAppointments.filter((item) => item.status === 'concluido' || item.status === 'encerrado').length

  return {
    ownerName: getProfileName(profile),
    todayLabel: now.toLocaleDateString('pt-BR', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    }),
    greeting: now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite',
    todayAppointments,
    upcomingAppointments,
    metrics: {
      todayCount: todayAppointments.length,
      weekCount: weekAppointments.length,
      clientsCount: clients.length,
      receivedToday,
      receivedMonth,
      receivable,
      expectedMonth,
      completedMonth,
    },
    procedures: getProcedureTotals(appointments, monthPrefix),
  }
}
