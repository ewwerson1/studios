<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'
import { getDaySlots, toDateKey } from '../../utils/bookingStorage'
import { isDateOpen, loadAvailabilitySettings } from '../../utils/availabilitySettings'

const props = defineProps({
  appointments: { type: Array, default: () => [] },
  duration: { type: Number, default: 0 },
  modelValue: { type: String, default: '' },
  availabilitySettings: { type: Object, default: () => loadAvailabilitySettings() },
})

const emit = defineEmits(['update:modelValue'])
const calendarRef = ref(null)
const mountedCellHandlers = new WeakMap()

// Sempre usa a configuração salva. Um objeto vazio não deve ser normalizado
// como expediente padrão, pois isso reabriria visualmente períodos especiais.
function getCurrentAvailabilitySettings() {
  const supplied = props.availabilitySettings
  return supplied && Object.keys(supplied).length > 0
    ? supplied
    : loadAvailabilitySettings()
}

function dayHasAvailability(date) {
  // Antes da escolha dos serviços, usa 30 min apenas para indicar dias com expediente livre.
  const durationToCheck = props.duration > 0 ? props.duration : 30
  return getDaySlots(toDateKey(date), durationToCheck, props.appointments, new Date(), getCurrentAvailabilitySettings()).some((slot) => slot.available)
}

function chooseDate(dateKey) {
  if (!dateKey || dateKey < toDateKey(new Date())) return
  if (!isDateOpen(dateKey, getCurrentAvailabilitySettings())) return
  if (dateKey !== props.modelValue) emit('update:modelValue', dateKey)
}

function onDateCellMount(info) {
  const dateKey = toDateKey(info.date)
  const isPast = dateKey < toDateKey(new Date())
  const isOpen = isDateOpen(dateKey, getCurrentAvailabilitySettings())

  info.el.setAttribute('tabindex', isPast || !isOpen ? '-1' : '0')
  info.el.setAttribute('aria-label', `${isOpen ? 'Selecionar' : 'Indisponível'} ${info.date.toLocaleDateString('pt-BR')}`)
  info.el.setAttribute('aria-disabled', isPast || !isOpen ? 'true' : 'false')

  const onClick = () => {
    const stillFuture = dateKey >= toDateKey(new Date())
    if (stillFuture && isDateOpen(dateKey, getCurrentAvailabilitySettings())) chooseDate(dateKey)
  }
  const onKeydown = (event) => {
    const stillFuture = dateKey >= toDateKey(new Date())
    if (!stillFuture || !isDateOpen(dateKey, getCurrentAvailabilitySettings()) || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    chooseDate(dateKey)
  }

  // Listener nativo no próprio dia: não depende do dateClick do FullCalendar.
  info.el.addEventListener('click', onClick)
  info.el.addEventListener('keydown', onKeydown)
  mountedCellHandlers.set(info.el, { onClick, onKeydown })
}

function onDateCellUnmount(info) {
  const handlers = mountedCellHandlers.get(info.el)
  if (!handlers) return
  info.el.removeEventListener('click', handlers.onClick)
  info.el.removeEventListener('keydown', handlers.onKeydown)
  mountedCellHandlers.delete(info.el)
}

function handleDateClick(info) {
  // Mantém também o evento nativo do FullCalendar como caminho alternativo.
  chooseDate(info.dateStr)
}

const calendarOptions = computed(() => ({
  plugins: [dayGridPlugin, interactionPlugin],
  initialView: 'dayGridMonth',
  initialDate: props.modelValue || toDateKey(new Date()),
  locale: ptBrLocale,
  height: 'auto',
  contentHeight: 'auto',
  expandRows: true,
  fixedWeekCount: false,
  dayMaxEvents: false,
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: '',
  },
  buttonText: { today: 'Hoje' },
  validRange: { start: toDateKey(new Date()) },
  dateClick: handleDateClick,
  dayCellDidMount: onDateCellMount,
  dayCellWillUnmount: onDateCellUnmount,
  dayCellClassNames: (info) => {
    const key = toDateKey(info.date)
    const classes = ['booking-day-clickable']
    if (key === props.modelValue) classes.push('booking-day-selected')
    if (key < toDateKey(new Date())) classes.push('booking-day-past')
    else if (!isDateOpen(key, getCurrentAvailabilitySettings())) classes.push('booking-day-closed')
    else if (dayHasAvailability(info.date)) classes.push('booking-day-available')
    else classes.push('booking-day-unavailable')
    return classes
  },
  events: [],
  eventSources: [],
  navLinks: false,
  selectable: false,
  dayHeaderFormat: { weekday: 'short' },
}))

watch(
  () => [props.duration, props.appointments, props.modelValue, props.availabilitySettings],
  async () => {
    await nextTick()
    calendarRef.value?.getApi?.().rerenderDates()
  },
  { deep: true },
)
</script>

<template>
  <div class="booking-calendar rounded-2xl border border-white/[0.07] bg-[#17111a]/85 p-3 sm:p-5">
    <div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-zinc-500">
      <span class="inline-flex items-center gap-2"><i class="h-2 w-2 rounded-full bg-[#d982b5]"></i>Há horários livres</span>
      <span class="inline-flex items-center gap-2"><i class="h-2 w-2 rounded-full bg-zinc-600"></i>Sem horários livres</span>
      <span class="inline-flex items-center gap-2"><i class="h-2 w-2 rounded-full bg-[#f2c5df] ring-2 ring-[#d982b5]/30"></i>Dia selecionado</span>
    </div>

    <div class="mb-3 rounded-lg border border-[#d982b5]/15 bg-[#d982b5]/[0.05] px-3 py-2 text-[11px] leading-relaxed text-[#e7bfd6]">
      Toque em qualquer dia futuro para abrir a agenda de horários. Os nomes e dados de outras clientes não são exibidos.
    </div>

    <FullCalendar ref="calendarRef" :options="calendarOptions" />

    <p class="mt-4 text-[10px] leading-relaxed text-zinc-600">
      Os dias em rosa têm ao menos um horário livre para a duração escolhida. Os dias em cinza podem estar lotados. Toque neles para conferir a agenda.
    </p>
  </div>
</template>

<style scoped>
.booking-calendar :deep(.fc) {
  --fc-border-color: rgba(255, 255, 255, 0.065);
  --fc-page-bg-color: transparent;
  --fc-neutral-bg-color: rgba(255, 255, 255, 0.02);
  --fc-today-bg-color: rgba(217, 130, 181, 0.07);
  --fc-button-bg-color: #352333;
  --fc-button-border-color: rgba(217, 130, 181, 0.14);
  --fc-button-hover-bg-color: #513248;
  --fc-button-hover-border-color: rgba(217, 130, 181, 0.3);
  --fc-button-active-bg-color: #784363;
  --fc-button-active-border-color: #784363;
  color: #e9dfe8;
  font-size: 12px;
}

.booking-calendar :deep(.fc .fc-toolbar) {
  gap: 10px;
  flex-wrap: wrap;
}

.booking-calendar :deep(.fc .fc-toolbar-title) {
  color: #f0e5ee;
  font-size: clamp(15px, 2vw, 19px);
  font-weight: 650;
  text-transform: capitalize;
}

.booking-calendar :deep(.fc .fc-button) {
  border-radius: 9px;
  box-shadow: none;
  font-size: 10px;
  font-weight: 600;
  padding: 7px 10px;
  text-transform: capitalize;
}

.booking-calendar :deep(.fc .fc-button:focus) {
  box-shadow: 0 0 0 2px rgba(217, 130, 181, 0.18);
}

.booking-calendar :deep(.fc .fc-col-header-cell-cushion) {
  color: #9c899b;
  font-size: 10px;
  font-weight: 600;
  padding: 10px 2px;
  text-decoration: none;
  text-transform: uppercase;
}

.booking-calendar :deep(.fc .fc-daygrid-day-number) {
  color: #bbaaba;
  font-size: 11px;
  padding: 9px;
  text-decoration: none;
}

.booking-calendar :deep(.fc .fc-daygrid-day-frame) {
  min-height: 62px;
  transition: background 160ms ease;
}

.booking-calendar :deep(.fc .booking-day-clickable) {
  cursor: pointer;
}

.booking-calendar :deep(.fc .booking-day-clickable:not(.booking-day-past):hover .fc-daygrid-day-frame) {
  background: rgba(217, 130, 181, 0.07);
}

.booking-calendar :deep(.fc .booking-day-available .fc-daygrid-day-number) {
  color: #e9b9d4;
  font-weight: 700;
}

.booking-calendar :deep(.fc .booking-day-available .fc-daygrid-day-frame::after) {
  background: #d982b5;
  border-radius: 999px;
  content: '';
  display: block;
  height: 5px;
  margin: 1px auto 7px;
  opacity: 0.9;
  width: 5px;
}

.booking-calendar :deep(.fc .booking-day-unavailable .fc-daygrid-day-number),
.booking-calendar :deep(.fc .booking-day-past .fc-daygrid-day-number) {
  color: #5d5360;
}

.booking-calendar :deep(.fc .booking-day-unavailable .fc-daygrid-day-frame::after) {
  background: rgba(113, 102, 116, 0.45);
  border-radius: 999px;
  content: '';
  display: block;
  height: 4px;
  margin: 1px auto 7px;
  width: 4px;
}

.booking-calendar :deep(.fc .booking-day-selected .fc-daygrid-day-frame) {
  background: rgba(217, 130, 181, 0.13);
  box-shadow: inset 0 0 0 1px rgba(217, 130, 181, 0.3);
}

.booking-calendar :deep(.fc .booking-day-selected .fc-daygrid-day-number) {
  color: #ffe0f0;
  font-weight: 800;
}

.booking-calendar :deep(.fc .fc-day-today) {
  background: rgba(217, 130, 181, 0.035);
}

.booking-calendar :deep(.fc .booking-day-past) {
  cursor: not-allowed;
}

.booking-calendar :deep(.fc .booking-day-clickable:focus-visible) {
  outline: 2px solid rgba(217, 130, 181, 0.75);
  outline-offset: -2px;
}

@media (max-width: 480px) {
  .booking-calendar :deep(.fc .fc-toolbar) {
    align-items: flex-start;
  }

  .booking-calendar :deep(.fc .fc-toolbar-chunk:nth-child(2)) {
    order: -1;
    width: 100%;
  }

  .booking-calendar :deep(.fc .fc-toolbar-title) {
    margin-bottom: 5px;
  }

  .booking-calendar :deep(.fc .fc-daygrid-day-frame) {
    min-height: 48px;
  }

  .booking-calendar :deep(.fc .fc-daygrid-day-number) {
    padding: 7px 5px;
  }
}
</style>
