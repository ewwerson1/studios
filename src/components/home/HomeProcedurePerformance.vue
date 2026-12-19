<script setup>
import { computed } from 'vue'

const props = defineProps({
  procedures: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
})

const maximum = computed(() => Math.max(1, ...props.procedures.map((item) => item.amount)))
</script>

<template>
  <section class="rounded-2xl border border-white/[0.07] bg-[#19131d] p-5">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-semibold tracking-[.17em] text-[#b88ba8]">DESTAQUES DO MÊS</p>
        <h2 class="mt-1 text-sm font-semibold text-zinc-100">Procedimentos em destaque</h2>
      </div>
      <span class="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-1 text-[9px] text-zinc-500">Valor previsto</span>
    </div>

    <div v-if="procedures.length" class="mt-5 space-y-4">
      <div v-for="(procedure, index) in procedures" :key="procedure.name">
        <div class="mb-2 flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2">
            <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-white/[0.04] text-[9px] font-semibold text-zinc-500">{{ index + 1 }}</span>
            <span class="truncate text-[11px] text-zinc-300">{{ procedure.name }}</span>
          </div>
          <span class="shrink-0 text-[10px] font-medium tabular-nums text-zinc-400">{{ formatCurrency(procedure.amount) }}</span>
        </div>
        <div class="h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
          <div class="h-full rounded-full bg-gradient-to-r from-[#9d4f7d] to-[#e3a0c5] transition-all duration-700" :style="{ width: `${Math.max(4, (procedure.amount / maximum) * 100)}%` }"></div>
        </div>
      </div>
    </div>

    <div v-else class="mt-5 rounded-xl border border-dashed border-white/[0.08] px-4 py-8 text-center">
      <p class="text-xs text-zinc-400">Ainda não há procedimentos registrados neste mês.</p>
      <p class="mt-1 text-[10px] text-zinc-600">Os destaques aparecerão conforme os agendamentos forem cadastrados.</p>
    </div>

    <p class="mt-4 text-[9px] leading-relaxed text-zinc-600">Estimativa baseada nos preços dos procedimentos em agendamentos não cancelados deste mês.</p>
  </section>
</template>
