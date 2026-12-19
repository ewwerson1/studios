<script setup>
defineProps({
  receivedToday: { type: Number, default: 0 },
  receivedMonth: { type: Number, default: 0 },
  receivable: { type: Number, default: 0 },
  expectedMonth: { type: Number, default: 0 },
  formatCurrency: { type: Function, required: true },
})
</script>

<template>
  <section class="rounded-2xl border border-white/[0.07] bg-[#19131d] p-5">
    <div class="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[10px] font-semibold tracking-[.17em] text-[#b88ba8]">RESUMO FINANCEIRO</p>
        <h2 class="mt-1 text-sm font-semibold text-zinc-100">Acompanhamento dos recebimentos</h2>
      </div>
      <router-link to="/financeiro" class="mt-2 w-fit text-[10px] font-semibold text-[#d99abe] transition hover:text-[#f1c6df] sm:mt-0">Abrir financeiro ↗</router-link>
    </div>

    <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div class="rounded-xl border border-white/[0.055] bg-[#100b13]/60 p-4">
        <p class="text-[10px] text-zinc-500">Recebido hoje</p>
        <p class="mt-2 text-xl font-semibold tracking-tight text-emerald-200">{{ formatCurrency(receivedToday) }}</p>
        <p class="mt-1 text-[9px] text-zinc-600">Pagamentos registrados hoje</p>
      </div>
      <div class="rounded-xl border border-white/[0.055] bg-[#100b13]/60 p-4">
        <p class="text-[10px] text-zinc-500">Recebido no mês</p>
        <p class="mt-2 text-xl font-semibold tracking-tight text-zinc-100">{{ formatCurrency(receivedMonth) }}</p>
        <p class="mt-1 text-[9px] text-zinc-600">Pagamentos registrados neste mês</p>
      </div>
      <div class="rounded-xl border border-white/[0.055] bg-[#100b13]/60 p-4">
        <p class="text-[10px] text-zinc-500">A receber</p>
        <p class="mt-2 text-xl font-semibold tracking-tight text-amber-100">{{ formatCurrency(receivable) }}</p>
        <p class="mt-1 text-[9px] text-zinc-600">Saldo de atendimentos não cancelados</p>
      </div>
      <div class="rounded-xl border border-white/[0.055] bg-[#100b13]/60 p-4">
        <p class="text-[10px] text-zinc-500">Previsto no mês</p>
        <p class="mt-2 text-xl font-semibold tracking-tight text-[#e7b2d0]">{{ formatCurrency(expectedMonth) }}</p>
        <p class="mt-1 text-[9px] text-zinc-600">Valor total agendado, sem cancelados</p>
      </div>
    </div>
  </section>
</template>
