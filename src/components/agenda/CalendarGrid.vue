<script setup>
import { computed, ref } from 'vue'
import FullCalendar from '@fullcalendar/vue3'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import interactionPlugin from '@fullcalendar/interaction'
import ptBrLocale from '@fullcalendar/core/locales/pt-br'

const props = defineProps({
  calendarOptions: {
    type: Object,
    required: true,
  },
  status: {
    type: Object,
    required: true,
  },
  filtros: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['toggle-filtro'])
const calendarRef = ref(null)
const opcoesFullCalendar = computed(() => ({
  plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
  locale: ptBrLocale,
  ...props.calendarOptions,
}))

function irParaData(data) {
  calendarRef.value?.getApi?.()?.gotoDate(data)
}

defineExpose({ irParaData })
</script>

<template>
  <section class="min-w-0 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19121d]/95 shadow-[0_18px_55px_rgba(0,0,0,0.2)]">
    <div class="flex flex-col justify-between gap-3 border-b border-white/[0.07] px-4 py-5 sm:flex-row sm:items-end sm:px-6">
      <div>
        <p class="mb-1.5 text-[10px] font-bold tracking-[0.22em] text-pink-300/70">PLANEJAMENTO</p>
        <h2 class="text-xl font-semibold tracking-tight text-white sm:text-2xl">Calendário</h2>
        <p class="mt-1.5 text-xs leading-5 text-zinc-500 sm:text-sm">Selecione um dia ou horário para criar um atendimento.</p>
      </div>
      <div class="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/15 bg-emerald-400/[0.06] px-3 py-1.5 text-[10px] font-medium text-emerald-300/90">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
        Atualização automática
      </div>
    </div>

    <div class="flex flex-col gap-3 border-b border-white/[0.07] px-4 py-4 sm:flex-row sm:items-center sm:px-6">
      <span class="shrink-0 text-[10px] font-bold tracking-[0.2em] text-zinc-500">EXIBIR</span>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="(info, chave) in props.status"
          :key="chave"
          type="button"
          :aria-pressed="props.filtros[chave]"
          @click="emit('toggle-filtro', chave)"
          class="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium transition duration-150 focus:outline-none focus:ring-2 focus:ring-pink-400/50"
          :class="props.filtros[chave]
            ? 'border-white/10 bg-white/[0.07] text-zinc-200 hover:bg-white/[0.11]'
            : 'border-white/[0.05] bg-transparent text-zinc-600 opacity-60 line-through hover:opacity-90'"
        >
          <span
            class="h-2 w-2 rounded-full"
            :style="{ backgroundColor: info.cor, opacity: props.filtros[chave] ? 1 : 0.35 }"
          ></span>
          {{ info.label }}
        </button>
      </div>
    </div>

    <div
      class="calendar-container min-w-0 p-3 sm:p-5
        [&_.fc]:font-sans [&_.fc]:text-zinc-300
        [&_.fc]:[--fc-border-color:rgba(255,255,255,0.075)]
        [&_.fc]:[--fc-page-bg-color:transparent]
        [&_.fc]:[--fc-neutral-bg-color:rgba(255,255,255,0.035)]
        [&_.fc]:[--fc-neutral-text-color:#a1a1aa]
        [&_.fc]:[--fc-today-bg-color:rgba(236,72,153,0.075)]
        [&_.fc]:[--fc-now-indicator-color:#f472b6]
        [&_.fc]:[--fc-button-text-color:#e4e4e7]
        [&_.fc]:[--fc-button-bg-color:rgba(255,255,255,0.055)]
        [&_.fc]:[--fc-button-border-color:rgba(255,255,255,0.09)]
        [&_.fc]:[--fc-button-hover-bg-color:rgba(255,255,255,0.12)]
        [&_.fc]:[--fc-button-hover-border-color:rgba(255,255,255,0.13)]
        [&_.fc]:[--fc-button-active-bg-color:#be3986]
        [&_.fc]:[--fc-button-active-border-color:#be3986]
        [&_.fc]:[--fc-list-event-hover-bg-color:rgba(255,255,255,0.045)]
        [&_.fc-toolbar]:flex [&_.fc-toolbar]:flex-wrap [&_.fc-toolbar]:gap-3 [&_.fc-toolbar]:mb-5
        [&_.fc-toolbar-title]:text-lg [&_.fc-toolbar-title]:font-semibold [&_.fc-toolbar-title]:tracking-tight [&_.fc-toolbar-title]:text-white sm:[&_.fc-toolbar-title]:text-xl
        [&_.fc-button]:rounded-lg [&_.fc-button]:border [&_.fc-button]:border-white/10 [&_.fc-button]:px-3 [&_.fc-button]:py-2 [&_.fc-button]:text-xs [&_.fc-button]:font-medium [&_.fc-button]:shadow-none [&_.fc-button]:transition
        [&_.fc-button:focus]:shadow-none [&_.fc-button-primary:not(:disabled).fc-button-active]:bg-pink-600 [&_.fc-button-primary:not(:disabled).fc-button-active]:border-pink-500
        [&_.fc-col-header-cell]:bg-white/[0.025] [&_.fc-col-header-cell]:py-3
        [&_.fc-col-header-cell-cushion]:text-[10px] [&_.fc-col-header-cell-cushion]:font-bold [&_.fc-col-header-cell-cushion]:uppercase [&_.fc-col-header-cell-cushion]:tracking-[0.12em] [&_.fc-col-header-cell-cushion]:text-zinc-400 [&_.fc-col-header-cell-cushion]:no-underline
        [&_.fc-daygrid-day-number]:px-2.5 [&_.fc-daygrid-day-number]:py-2 [&_.fc-daygrid-day-number]:text-xs [&_.fc-daygrid-day-number]:font-medium [&_.fc-daygrid-day-number]:text-zinc-400 [&_.fc-daygrid-day-number]:no-underline
        [&_.fc-day-today_.fc-daygrid-day-number]:font-bold [&_.fc-day-today_.fc-daygrid-day-number]:text-pink-300
        [&_.fc-daygrid-day]:transition-colors [&_.fc-daygrid-day:hover]:bg-pink-400/[0.035]
        [&_.fc-day-other_.fc-daygrid-day-number]:text-zinc-700
        [&_.fc-daygrid-event]:mx-1 [&_.fc-daygrid-event]:mb-1 [&_.fc-daygrid-event]:rounded-md [&_.fc-daygrid-event]:border-0 [&_.fc-daygrid-event]:px-1 [&_.fc-daygrid-event]:py-0.5 [&_.fc-daygrid-event]:text-[10px] [&_.fc-daygrid-event]:font-medium
        [&_.fc-event]:cursor-pointer [&_.fc-event]:transition [&_.fc-event:hover]:brightness-110 [&_.fc-event:hover]:shadow-lg
        [&_.fc-daygrid-more-link]:px-2 [&_.fc-daygrid-more-link]:text-[10px] [&_.fc-daygrid-more-link]:font-semibold [&_.fc-daygrid-more-link]:text-pink-300 [&_.fc-daygrid-more-link]:no-underline
        [&_.fc-timegrid-slot]:h-12 [&_.fc-timegrid-slot-label]:text-[10px] [&_.fc-timegrid-slot-label]:text-zinc-500
        [&_.fc-timegrid-axis-cushion]:text-[10px] [&_.fc-timegrid-axis-cushion]:text-zinc-500
        [&_.fc-timegrid-now-indicator-line]:border-pink-400 [&_.fc-timegrid-now-indicator-line]:border-t-2
        [&_.fc-list]:overflow-hidden [&_.fc-list]:rounded-xl [&_.fc-list]:border-white/10
        [&_.fc-list-day-cushion]:bg-white/[0.045] [&_.fc-list-day-text]:text-pink-200 [&_.fc-list-day-text]:no-underline [&_.fc-list-day-side-text]:text-zinc-500
        [&_.fc-list-event-title]:text-zinc-200 [&_.fc-list-event-time]:text-zinc-400 [&_.fc-list-event-dot]:border-pink-400
        [&_.fc-scrollgrid]:overflow-hidden [&_.fc-scrollgrid]:rounded-xl
        [&_.fc-popover]:rounded-xl [&_.fc-popover]:border-white/10 [&_.fc-popover]:bg-[#211827] [&_.fc-popover-header]:bg-white/[0.06] [&_.fc-popover-body]:bg-[#211827]
        [&_.fc-theme-standard_td]:border-white/[0.07] [&_.fc-theme-standard_th]:border-white/[0.07]
        [&_.fc-scroller]:[scrollbar-width:thin] [&_.fc-scroller]:[scrollbar-color:rgba(190,57,134,0.5)_transparent]
        max-[640px]:[&_.fc-toolbar]:flex-col max-[640px]:[&_.fc-toolbar]:items-stretch max-[640px]:[&_.fc-toolbar]:text-center
        max-[640px]:[&_.fc-toolbar-chunk]:flex max-[640px]:[&_.fc-toolbar-chunk]:flex-wrap max-[640px]:[&_.fc-toolbar-chunk]:justify-center max-[640px]:[&_.fc-toolbar-chunk]:gap-2
        max-[640px]:[&_.fc-toolbar-title]:text-base max-[640px]:[&_.fc-button]:px-2 max-[640px]:[&_.fc-button]:py-1.5 max-[640px]:[&_.fc-button]:text-[10px]
        max-[420px]:[&_.fc-daygrid-day-number]:px-1.5 max-[420px]:[&_.fc-daygrid-day-number]:text-[10px] max-[420px]:[&_.fc-daygrid-event]:text-[9px]"
    >
      <FullCalendar ref="calendarRef" :options="opcoesFullCalendar" class="agenda-cal">
        <template #eventContent="arg">
          <div class="flex min-w-0 flex-col overflow-hidden px-1 py-0.5 leading-tight sm:flex-row sm:items-center sm:gap-1">
            <span v-if="!arg.event.allDay && arg.timeText" class="shrink-0 text-[9px] font-bold opacity-90">
              {{ arg.timeText }}
            </span>
            <span class="truncate text-[10px] font-medium">{{ arg.event.title }}</span>
          </div>
        </template>
      </FullCalendar>
    </div>

    <div class="flex flex-col gap-2 border-t border-white/[0.07] px-4 py-3 text-[10px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <span><kbd class="rounded border border-white/10 bg-white/[0.05] px-1.5 py-0.5 font-sans text-[9px] text-zinc-300">CLIQUE</kbd> em um dia ou horário para agendar</span>
      <span class="inline-flex items-center gap-2"><span class="h-1.5 w-1.5 rounded-full bg-emerald-400"></span> Dados salvos neste navegador</span>
    </div>
  </section>
</template>
