export const AVAILABILITY_STORAGE_KEY = 'studio_s_availability_v1'
export const DEFAULT_SLOT_INTERVAL_MINUTES = 30

export const WEEK_DAYS = [
  { value: 0, label: 'Domingo', short: 'Dom' },
  { value: 1, label: 'Segunda-feira', short: 'Seg' },
  { value: 2, label: 'Terça-feira', short: 'Ter' },
  { value: 3, label: 'Quarta-feira', short: 'Qua' },
  { value: 4, label: 'Quinta-feira', short: 'Qui' },
  { value: 5, label: 'Sexta-feira', short: 'Sex' },
  { value: 6, label: 'Sábado', short: 'Sáb' },
]

const DEFAULT_INTERVAL = [{ start: '07:00', end: '21:00' }]
const VALID_DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

export function createDefaultAvailabilitySettings() {
  const weekly = {}
  WEEK_DAYS.forEach(({ value }) => {
    weekly[value] = {
      enabled: true,
      intervals: DEFAULT_INTERVAL.map((interval) => ({ ...interval })),
    }
  })

  return {
    version: 2,
    slotIntervalMinutes: DEFAULT_SLOT_INTERVAL_MINUTES,
    weekly,
    dateOverrides: {},
    dateRanges: [],
  }
}

function isValidTime(value) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(value || ''))
}

export function isValidDateKey(value) {
  if (!VALID_DATE_KEY.test(String(value || ''))) return false
  const [year, month, day] = String(value).split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function timeToMinutes(value) {
  if (!isValidTime(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

function normalizeIntervals(intervals) {
  if (!Array.isArray(intervals)) return []

  return intervals
    .filter((item) => item && isValidTime(item.start) && isValidTime(item.end))
    .map((item) => ({ start: item.start, end: item.end }))
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start))
}

function createRangeId(index = 0) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `period-${Date.now()}-${index}-${Math.random().toString(16).slice(2, 8)}`
}

export function normalizeAvailabilitySettings(value) {
  const defaults = createDefaultAvailabilitySettings()
  const source = value && typeof value === 'object' ? value : {}
  const weeklySource = source.weekly && typeof source.weekly === 'object' ? source.weekly : {}
  const weekly = {}

  WEEK_DAYS.forEach(({ value: day }) => {
    const saved = weeklySource[day]
    weekly[day] = {
      enabled: saved ? Boolean(saved.enabled) : true,
      intervals: saved && Array.isArray(saved.intervals)
        ? normalizeIntervals(saved.intervals)
        : defaults.weekly[day].intervals,
    }
  })

  const dateOverrides = {}
  const overridesSource = source.dateOverrides && typeof source.dateOverrides === 'object'
    ? source.dateOverrides
    : {}

  Object.entries(overridesSource).forEach(([dateKey, override]) => {
    if (!isValidDateKey(dateKey) || !override || typeof override !== 'object') return
    const mode = ['weekly', 'closed', 'custom'].includes(override.mode) ? override.mode : 'weekly'
    dateOverrides[dateKey] = {
      mode,
      intervals: normalizeIntervals(override.intervals),
      blockedIntervals: normalizeIntervals(override.blockedIntervals),
      note: String(override.note || '').slice(0, 160),
    }
  })

  const rangesSource = Array.isArray(source.dateRanges) ? source.dateRanges : []
  const dateRanges = rangesSource
    .filter((range) => range && isValidDateKey(range.startDate) && isValidDateKey(range.endDate))
    .filter((range) => range.startDate <= range.endDate)
    .map((range, index) => ({
      id: String(range.id || createRangeId(index)),
      startDate: range.startDate,
      endDate: range.endDate,
      mode: range.mode === 'closed' ? 'closed' : 'custom',
      intervals: normalizeIntervals(range.intervals),
      blockedIntervals: normalizeIntervals(range.blockedIntervals),
      note: String(range.note || '').slice(0, 160),
    }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))

  const slotInterval = Number(source.slotIntervalMinutes)
  return {
    version: 2,
    slotIntervalMinutes: [15, 30, 60].includes(slotInterval)
      ? slotInterval
      : DEFAULT_SLOT_INTERVAL_MINUTES,
    weekly,
    dateOverrides,
    dateRanges,
  }
}

export function loadAvailabilitySettings() {
  if (typeof localStorage === 'undefined') return createDefaultAvailabilitySettings()

  try {
    const saved = JSON.parse(localStorage.getItem(AVAILABILITY_STORAGE_KEY) || 'null')
    return normalizeAvailabilitySettings(saved)
  } catch (error) {
    console.warn('Não foi possível carregar os horários de funcionamento:', error)
    return createDefaultAvailabilitySettings()
  }
}

export function saveAvailabilitySettings(value) {
  if (typeof localStorage === 'undefined') return false

  try {
    const normalized = normalizeAvailabilitySettings(value)
    localStorage.setItem(AVAILABILITY_STORAGE_KEY, JSON.stringify(normalized))

    // A API nativa "storage" não dispara na mesma aba que gravou o valor.
    // Este evento permite que telas públicas abertas na mesma aplicação atualizem imediatamente.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('studio-s:availability-updated', {
        detail: normalized,
      }))
    }

    return normalized
  } catch (error) {
    console.error('Não foi possível salvar os horários de funcionamento:', error)
    return false
  }
}

/**
 * Prioridade das regras:
 * 1. Exceção para uma data específica;
 * 2. Período especial com data inicial e final;
 * 3. Expediente semanal padrão.
 *
 * Uma exceção específica em modo "weekly" volta a usar a escala semanal,
 * mesmo que exista um período especial abrangendo aquela data.
 */
export function getAvailabilityForDate(dateKey, settings = loadAvailabilitySettings()) {
  if (!isValidDateKey(dateKey)) {
    return { open: false, intervals: [], blockedIntervals: [], mode: 'closed', source: 'invalid' }
  }

  const normalized = normalizeAvailabilitySettings(settings)
  const date = new Date(`${dateKey}T12:00:00`)
  const weekday = date.getDay()
  const weeklyRule = normalized.weekly[weekday]
  const specificOverride = normalized.dateOverrides[dateKey]

  // Exceções explícitas de fechamento ou expediente próprio têm prioridade máxima.
  if (specificOverride?.mode === 'closed') {
    return { open: false, intervals: [], blockedIntervals: [], mode: 'closed', source: 'date' }
  }

  if (specificOverride?.mode === 'custom') {
    const intervals = normalizeIntervals(specificOverride.intervals)
    return {
      open: intervals.length > 0,
      intervals,
      blockedIntervals: normalizeIntervals(specificOverride.blockedIntervals),
      mode: 'custom',
      source: 'date',
      note: specificOverride.note,
    }
  }

  // Períodos especiais precisam prevalecer sobre exceções antigas do tipo "weekly".
  // Uma exceção "weekly" não pode reabrir, por acidente, uma semana marcada como fechada.
  const matchingRange = [...normalized.dateRanges].reverse().find((range) => (
    dateKey >= range.startDate && dateKey <= range.endDate
  ))

  if (matchingRange?.mode === 'closed') {
    return {
      open: false,
      intervals: [],
      blockedIntervals: [],
      mode: 'closed',
      source: 'range',
      rangeId: matchingRange.id,
      note: matchingRange.note,
    }
  }

  if (matchingRange?.mode === 'custom') {
    const intervals = normalizeIntervals(matchingRange.intervals)
    const extraBlocked = specificOverride?.mode === 'weekly'
      ? normalizeIntervals(specificOverride.blockedIntervals)
      : []

    return {
      open: intervals.length > 0,
      intervals,
      blockedIntervals: [...normalizeIntervals(matchingRange.blockedIntervals), ...extraBlocked],
      mode: 'custom',
      source: 'range',
      rangeId: matchingRange.id,
      note: matchingRange.note,
    }
  }

  // Fora de um período especial, a exceção "weekly" usa a escala semanal
  // e pode manter bloqueios de horários específicos daquela data.
  if (specificOverride?.mode === 'weekly') {
    const intervals = weeklyRule?.enabled ? normalizeIntervals(weeklyRule.intervals) : []
    return {
      open: intervals.length > 0,
      intervals,
      blockedIntervals: normalizeIntervals(specificOverride.blockedIntervals),
      mode: 'weekly',
      source: 'date-weekly',
      note: specificOverride.note,
    }
  }

  const intervals = weeklyRule?.enabled ? normalizeIntervals(weeklyRule.intervals) : []
  return {
    open: intervals.length > 0,
    intervals,
    blockedIntervals: [],
    mode: 'weekly',
    source: 'weekly',
  }
}

export function isDateOpen(dateKey, settings = loadAvailabilitySettings()) {
  return getAvailabilityForDate(dateKey, settings).open
}

export function getAvailabilityBounds(settings = loadAvailabilitySettings()) {
  const normalized = normalizeAvailabilitySettings(settings)
  const allIntervals = []

  Object.values(normalized.weekly).forEach((day) => {
    if (day.enabled) allIntervals.push(...day.intervals)
  })

  Object.values(normalized.dateOverrides).forEach((override) => {
    if (override.mode === 'custom') allIntervals.push(...override.intervals)
  })

  normalized.dateRanges.forEach((range) => {
    if (range.mode === 'custom') allIntervals.push(...range.intervals)
  })

  const starts = allIntervals.map((item) => timeToMinutes(item.start)).filter(Number.isFinite)
  const ends = allIntervals.map((item) => timeToMinutes(item.end)).filter(Number.isFinite)

  if (!starts.length || !ends.length) return { start: '07:00:00', end: '21:00:00' }

  const format = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}:00`
  return {
    start: format(Math.min(...starts)),
    end: format(Math.max(...ends)),
  }
}

export function validateIntervals(intervals) {
  if (!Array.isArray(intervals) || intervals.length === 0) {
    return 'Adicione pelo menos um período de atendimento.'
  }

  const normalized = normalizeIntervals(intervals)
  if (normalized.length !== intervals.length) {
    return 'Preencha corretamente o início e o término de todos os períodos.'
  }

  for (const interval of normalized) {
    const start = timeToMinutes(interval.start)
    const end = timeToMinutes(interval.end)
    if (start >= end) return 'O horário final precisa ser posterior ao horário inicial.'
  }

  for (let index = 1; index < normalized.length; index += 1) {
    if (timeToMinutes(normalized[index].start) < timeToMinutes(normalized[index - 1].end)) {
      return 'Os períodos não podem se sobrepor. Ajuste os horários ou os intervalos.'
    }
  }

  return ''
}

export function validateBlockedIntervals(blockedIntervals, workingIntervals = []) {
  if (!Array.isArray(blockedIntervals)) return 'Confira os horários bloqueados.'
  if (!blockedIntervals.length) return ''

  const error = validateIntervals(blockedIntervals)
  if (error) return error

  for (const blocked of blockedIntervals) {
    const start = timeToMinutes(blocked.start)
    const end = timeToMinutes(blocked.end)
    const contained = workingIntervals.some((working) => (
      start >= timeToMinutes(working.start) && end <= timeToMinutes(working.end)
    ))
    if (!contained) return 'Cada bloqueio precisa ficar dentro de um período de atendimento.'
  }

  return ''
}

export function validateDateRange(startDate, endDate, ranges = [], excludeId = null) {
  if (!isValidDateKey(startDate) || !isValidDateKey(endDate)) {
    return 'Informe uma data inicial e uma data final válidas.'
  }
  if (startDate > endDate) return 'A data final precisa ser igual ou posterior à data inicial.'

  const overlaps = (ranges || []).some((range) => {
    if (!range || (excludeId && String(range.id) === String(excludeId))) return false
    return startDate <= range.endDate && endDate >= range.startDate
  })

  if (overlaps) return 'Esse período se sobrepõe a outro período especial. Edite ou remova a regra existente antes de continuar.'
  return ''
}
