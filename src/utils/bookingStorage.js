import {
  DEFAULT_SLOT_INTERVAL_MINUTES,
  getAvailabilityForDate,
  loadAvailabilitySettings,
  normalizeAvailabilitySettings,
  timeToMinutes,
} from './availabilitySettings.js'

export const AGENDA_STORAGE_KEY = 'agenda_rosa_v1'
export const CATALOG_STORAGE_KEY = 'studio_s_procedimentos_demo_v1'
export const CLIENTS_STORAGE_KEY = 'studio_s_clients_v1'

const DEMO_PROCEDURES = [
  { id: 'massagem-10-sem-ventosa', nome: 'Massagem 10 min · sem ventosa', categoria: 'Massagem', duracao: 10, preco: 35 },
  { id: 'massagem-20-sem-ventosa', nome: 'Massagem 20 min · sem ventosa', categoria: 'Massagem', duracao: 20, preco: 52 },
  { id: 'massagem-30-sem-ventosa', nome: 'Massagem 30 min · sem ventosa', categoria: 'Massagem', duracao: 30, preco: 68 },
  { id: 'massagem-40-sem-ventosa', nome: 'Massagem 40 min · sem ventosa', categoria: 'Massagem', duracao: 40, preco: 84 },
  { id: 'massagem-10-com-ventosa', nome: 'Massagem 10 min · com ventosa', categoria: 'Massagem', duracao: 10, preco: 42 },
  { id: 'massagem-20-com-ventosa', nome: 'Massagem 20 min · com ventosa', categoria: 'Massagem', duracao: 20, preco: 60 },
  { id: 'massagem-30-com-ventosa', nome: 'Massagem 30 min · com ventosa', categoria: 'Massagem', duracao: 30, preco: 78 },
  { id: 'massagem-40-com-ventosa', nome: 'Massagem 40 min · com ventosa', categoria: 'Massagem', duracao: 40, preco: 96 },
  { id: 'spa-dos-pes', nome: 'Spa dos pés', categoria: 'Pés', duracao: 60, preco: 75 },
  { id: 'manicure', nome: 'Manicure', categoria: 'Mãos', duracao: 45, preco: 40 },
  { id: 'pedicure', nome: 'Pedicure', categoria: 'Pés', duracao: 50, preco: 45 },
  { id: 'manicure-pedicure', nome: 'Manicure + pedicure', categoria: 'Mãos e pés', duracao: 90, preco: 78 },
  { id: 'nail-design', nome: 'Nail design', categoria: 'Unhas', duracao: 120, preco: 130 },
  { id: 'manutencao-unhas', nome: 'Manutenção de unhas', categoria: 'Unhas', duracao: 90, preco: 90 },
]


function readArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    console.warn(`Não foi possível ler ${key}:`, error)
    return []
  }
}

export function loadBookingProcedures() {
  const saved = readArray(CATALOG_STORAGE_KEY)
  return saved.length ? saved.filter((item) => item && item.id && item.nome) : DEMO_PROCEDURES
}

export function loadBookingAppointments() {
  return readArray(AGENDA_STORAGE_KEY).filter((item) => item && item.inicio)
}

export function loadBookingClients() {
  return readArray(CLIENTS_STORAGE_KEY).filter((item) => item && item.id)
}

export function saveBookingAppointments(appointments) {
  try {
    localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(appointments))
    return true
  } catch (error) {
    console.error('Não foi possível salvar o agendamento:', error)
    return false
  }
}

export function saveBookingClients(clients) {
  try {
    localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients))
    return true
  } catch (error) {
    console.error('Não foi possível salvar o cliente:', error)
    return false
  }
}

export function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 11)
}

export function formatPhone(value) {
  const digits = normalizePhone(value)
  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function normalizeFullName(value) {
  return String(value || '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleUpperCase('pt-BR')
}

export function isValidFullName(value) {
  const words = normalizeFullName(value).split(' ').filter(Boolean)
  return words.length >= 2 && words.every((word) => word.length >= 2)
}

export function createBookingClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `cliente-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

export function createBookingId() {
  return Date.now() + Math.floor(Math.random() * 1000)
}

export function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function toLocalISO(date) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`
}

export function makeLocalDateTime(dateKey, minutesFromMidnight) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const hour = Math.floor(minutesFromMidnight / 60)
  const minute = minutesFromMidnight % 60
  return new Date(year, month - 1, day, hour, minute, 0, 0)
}

export function getProcedureDuration(procedures) {
  return procedures.reduce((sum, item) => sum + Math.max(0, Number(item.duracao) || 0), 0)
}

export function formatDuration(minutes) {
  const value = Math.max(0, Number(minutes) || 0)
  const hours = Math.floor(value / 60)
  const rest = value % 60
  if (hours && rest) return `${hours}h ${rest}min`
  if (hours) return `${hours}h`
  return `${rest} min`
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0)
}

function parseDateKey(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) return null
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day, 0, 0, 0, 0)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function getAppointmentInterval(appointment) {
  const start = new Date(appointment.inicio)
  if (Number.isNaN(start.getTime())) return null

  let end = appointment.fim ? new Date(appointment.fim) : null
  if (!end || Number.isNaN(end.getTime()) || end <= start) {
    const procedures = Array.isArray(appointment.procedimentos) ? appointment.procedimentos : []
    const procedureDuration = getProcedureDuration(procedures)
    const duration = procedureDuration || Number(appointment.duracao) || 30
    end = new Date(start.getTime() + duration * 60_000)
  }

  return { start, end }
}

/**
 * Retorna os possíveis horários de início dentro dos períodos configurados.
 * Horários ocupados, bloqueados ou passados continuam visíveis e desabilitados.
 * O quinto argumento permite passar uma configuração já carregada e reativa.
 */
export function getDaySlots(
  dateKey,
  durationMinutes,
  appointments = [],
  now = new Date(),
  availabilitySettings = loadAvailabilitySettings(),
) {
  const date = parseDateKey(dateKey)
  const duration = Math.max(0, Number(durationMinutes) || 0)
  if (!date || duration <= 0) return []

  const todayKey = toDateKey(now)
  if (dateKey < todayKey) return []

  const settings = normalizeAvailabilitySettings(availabilitySettings)
  const dayAvailability = getAvailabilityForDate(dateKey, settings)
  if (!dayAvailability.open || !dayAvailability.intervals.length) return []

  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
  const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0)

  const busyIntervals = (appointments || [])
    .filter((item) => String(item.status || '').toLocaleLowerCase('pt-BR') !== 'cancelado')
    .map(getAppointmentInterval)
    .filter(Boolean)
    .filter(({ start, end }) => start < dayEnd && end > dayStart)

  const blockedIntervals = dayAvailability.blockedIntervals.map((interval) => ({
    start: timeToMinutes(interval.start),
    end: timeToMinutes(interval.end),
  }))
  const slotStep = settings.slotIntervalMinutes || DEFAULT_SLOT_INTERVAL_MINUTES
  const slots = []

  for (const workingInterval of dayAvailability.intervals) {
    const intervalStart = timeToMinutes(workingInterval.start)
    const intervalEnd = timeToMinutes(workingInterval.end)

    // O atendimento precisa caber inteiro em um único período de expediente.
    for (let minute = intervalStart; minute + duration <= intervalEnd; minute += slotStep) {
      const start = makeLocalDateTime(dateKey, minute)
      const end = new Date(start.getTime() + duration * 60_000)
      const value = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`

      let reason = ''
      if (dateKey === todayKey && start <= now) {
        reason = 'past'
      } else if (blockedIntervals.some((blocked) => minute < blocked.end && minute + duration > blocked.start)) {
        reason = 'blocked'
      } else if (busyIntervals.some(({ start: busyStart, end: busyEnd }) => start < busyEnd && end > busyStart)) {
        reason = 'occupied'
      }

      slots.push({
        value,
        start,
        end,
        available: reason === '',
        reason,
        reasonLabel: reason === 'past'
          ? 'Já passou'
          : reason === 'blocked'
            ? 'Bloqueado'
            : reason === 'occupied'
              ? 'Ocupado'
              : 'Disponível',
      })
    }
  }

  return slots.sort((a, b) => a.start.getTime() - b.start.getTime())
}

/** Revalida a disponibilidade no momento de confirmar a reserva. */
export function getAvailableSlots(
  dateKey,
  durationMinutes,
  appointments,
  now = new Date(),
  availabilitySettings = loadAvailabilitySettings(),
) {
  return getDaySlots(dateKey, durationMinutes, appointments, now, availabilitySettings)
    .filter((slot) => slot.available)
}

export function createClientRecord({ id, nome, telefone }) {
  const now = new Date().toISOString()
  return {
    id,
    nome: normalizeFullName(nome),
    telefone: formatPhone(telefone),
    email: '',
    nascimento: '',
    cpf: '',
    endereco: '',
    contatoEmergencia: '',
    observacoes: 'Cadastro criado pelo agendamento online.',
    anamnese: {},
    createdAt: now,
    updatedAt: now,
  }
}
