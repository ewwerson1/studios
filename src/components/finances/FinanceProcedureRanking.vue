<script setup>
defineProps({
  procedures: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
})
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-5 flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">DESEMPENHO</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Procedimentos que mais geram receita</h3>
        <p class="mt-1 text-xs text-zinc-500">Valores efetivamente recebidos no período selecionado.</p>
      </div>
      <span class="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[10px] text-zinc-400">Por recebimento</span>
    </div>

    <div v-if="procedures.length" class="space-y-5">
      <div v-for="(procedure, index) in procedures" :key="procedure.name" class="space-y-2">
        <div class="flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#d982b5]/10 text-[11px] font-semibold text-[#e9b2d5]">{{ String(index + 1).padStart(2, '0') }}</span>
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-zinc-200">{{ procedure.name }}</p>
              <p class="mt-0.5 text-[10px] text-zinc-500">{{ procedure.category }} · {{ procedure.appointments }} atendimento(s)</p>
            </div>
          </div>
          <p class="shrink-0 text-sm font-semibold tabular-nums text-zinc-100">{{ formatCurrency(procedure.received) }}</p>
        </div>
        <div class="ml-10 h-1.5 overflow-hidden rounded-full bg-white/[0.055]">
          <div class="h-full rounded-full bg-gradient-to-r from-[#a94e83] to-[#e5a5cb] transition-all duration-500" :style="{ width: `${procedure.share}%` }"></div>
        </div>
      </div>
    </div>

    <div v-else class="flex min-h-40 flex-col items-center justify-center text-center">
      <span class="text-2xl text-[#d982b5]/60">✳</span>
      <p class="mt-3 text-sm font-medium text-zinc-300">Ainda não há recebimentos neste período</p>
      <p class="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500">Quando pagamentos forem registrados nos atendimentos, o desempenho dos procedimentos aparecerá aqui.</p>
    </div>
  </section>
</template>
