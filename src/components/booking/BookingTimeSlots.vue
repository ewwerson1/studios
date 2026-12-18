<script setup>
import { computed } from 'vue'
import { formatDuration } from '../../utils/bookingStorage'

const props = defineProps({
  date: { type: String, default: '' },
  duration: { type: Number, default: 0 },
  slots: { type: Array, default: () => [] },
  modelValue: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const formattedDate = computed(() => {
  if (!props.date) return ''
  const [year, month, day] = props.date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('pt-BR', {
    weekday: 'long', day: 'numeric', month: 'long',
  })
})

const availableCount = computed(() => props.slots.filter((slot) => slot.available).length)
const unavailableCount = computed(() => props.slots.length - availableCount.value)

function selectSlot(slot) {
  if (!slot.available) return
  emit('update:modelValue', slot.value)
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.07] bg-[#17111a]/85 p-4 sm:p-5" aria-live="polite">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">02 · Agenda de horários</p>
        <h3 class="mt-1 text-sm font-semibold capitalize text-zinc-100">
          {{ formattedDate || 'Escolha uma data no calendário' }}
        </h3>
        <p v-if="date && duration" class="mt-1 text-[10px] text-zinc-500">
          Cada horário reserva {{ formatDuration(duration) }} de atendimento.
        </p>
      </div>

      <div v-if="date && duration && slots.length" class="flex gap-2 text-[9px]">
        <span class="rounded-lg border border-emerald-300/15 bg-emerald-300/[0.06] px-2 py-1.5 text-emerald-200">
          {{ availableCount }} livres
        </span>
        <span class="rounded-lg border border-white/[0.07] bg-white/[0.025] px-2 py-1.5 text-zinc-500">
          {{ unavailableCount }} bloqueados
        </span>
      </div>
    </div>

    <div v-if="!date" class="rounded-xl border border-dashed border-white/[0.09] px-4 py-7 text-center">
      <div class="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#d982b5]/[0.08] text-lg text-[#d982b5]">▦</div>
      <p class="mt-3 text-xs font-medium text-zinc-300">Sua agenda aparecerá aqui</p>
      <p class="mt-1 text-[10px] text-zinc-600">Toque em um dia do calendário para consultar os horários.</p>
    </div>

    <div v-else-if="!duration" class="rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] px-4 py-5 text-center">
      <p class="text-xs font-medium text-[#e8c3d9]">Escolha primeiro os serviços</p>
      <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">Assim calculamos a duração total e mostramos quais horários comportam seu atendimento.</p>
    </div>

    <div v-else-if="!slots.length" class="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-6 text-center">
      <p class="text-xs font-medium text-zinc-300">Não há horários para esta data</p>
      <p class="mt-1 text-[10px] text-zinc-600">A duração selecionada pode ser maior que o expediente disponível.</p>
    </div>

    <template v-else>
      <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[9px] text-zinc-500">
        <span class="inline-flex items-center gap-1.5"><i class="h-2 w-2 rounded-full bg-emerald-300"></i>Disponível para selecionar</span>
        <span class="inline-flex items-center gap-1.5"><i class="h-2 w-2 rounded-full bg-zinc-600"></i>Ocupado ou já passou</span>
      </div>

      <div class="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        <button
          v-for="slot in slots"
          :key="slot.value"
          type="button"
          :disabled="!slot.available"
          :aria-pressed="modelValue === slot.value"
          :aria-label="`${slot.value}: ${slot.available ? 'disponível' : slot.reasonLabel}`"
          class="relative flex min-h-[58px] flex-col items-center justify-center rounded-xl border px-2 py-2 transition duration-200"
          :class="slot.available
            ? modelValue === slot.value
              ? 'border-[#d982b5]/65 bg-[#d982b5]/15 text-[#ffe2f1] shadow-[0_5px_18px_rgba(217,130,181,0.12)]'
              : 'border-emerald-300/15 bg-emerald-300/[0.035] text-zinc-200 hover:border-emerald-200/35 hover:bg-emerald-300/[0.08]'
            : 'cursor-not-allowed border-white/[0.045] bg-white/[0.018] text-zinc-600 opacity-75'"
          @click="selectSlot(slot)"
        >
          <span class="text-xs font-bold tabular-nums">{{ slot.value }}</span>
          <span class="mt-1 text-[8px] font-medium" :class="slot.available ? 'text-emerald-200/75' : 'text-zinc-600'">
            {{ slot.available ? (modelValue === slot.value ? 'Selecionado' : 'Livre') : slot.reasonLabel }}
          </span>
          <span v-if="!slot.available" class="absolute right-1.5 top-1.5 text-[8px] text-zinc-700">×</span>
        </button>
      </div>

      <p class="mt-4 rounded-lg border border-white/[0.045] bg-white/[0.015] px-3 py-2.5 text-[10px] leading-relaxed text-zinc-600">
        Os horários marcados como <strong class="font-semibold text-zinc-400">Ocupado</strong> coincidem com outro atendimento durante parte ou toda a duração do serviço. Nenhum dado de outras clientes é mostrado.
      </p>
    </template>
  </section>
</template>
