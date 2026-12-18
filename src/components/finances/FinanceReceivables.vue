<script setup>
defineProps({
  items: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
  formatDate: { type: Function, required: true },
})
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-5 flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">CONTAS EM ABERTO</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">O que tenho a receber</h3>
        <p class="mt-1 text-xs text-zinc-500">Saldo pendente dos agendamentos não cancelados.</p>
      </div>
      <span class="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[10px] text-zinc-400">{{ items.length }} pendência(s)</span>
    </div>

    <div v-if="items.length" class="max-h-[460px] space-y-2 overflow-y-auto pr-1 [scrollbar-color:#493344_transparent] [scrollbar-width:thin]">
      <article v-for="item in items" :key="item.id" class="flex flex-col gap-3 rounded-xl border border-white/[0.055] bg-black/10 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <p class="truncate text-sm font-semibold text-zinc-200">{{ item.client }}</p>
            <span v-if="item.overdue" class="rounded-full bg-rose-400/10 px-2 py-0.5 text-[9px] font-semibold text-rose-200 ring-1 ring-rose-300/15">Em atraso</span>
            <span v-else class="rounded-full bg-amber-300/10 px-2 py-0.5 text-[9px] font-semibold text-amber-100 ring-1 ring-amber-300/15">Pendente</span>
          </div>
          <p class="mt-1 truncate text-xs text-zinc-500">{{ item.service }}</p>
          <p class="mt-1 text-[10px] text-zinc-600">{{ formatDate(item.date) }} · {{ formatCurrency(item.paid) }} recebido</p>
        </div>
        <div class="shrink-0 sm:text-right">
          <p class="text-[10px] text-zinc-500">Falta receber</p>
          <p class="mt-0.5 text-base font-semibold tabular-nums text-[#edbad8]">{{ formatCurrency(item.balance) }}</p>
        </div>
      </article>
    </div>

    <div v-else class="flex min-h-40 flex-col items-center justify-center text-center">
      <span class="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-xl text-emerald-200">✓</span>
      <p class="mt-3 text-sm font-medium text-zinc-300">Tudo em dia!</p>
      <p class="mt-1 text-xs text-zinc-500">Não há valores pendentes nos agendamentos registrados.</p>
    </div>
  </section>
</template>
