<script setup>
defineProps({
  movements: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
  formatDateTime: { type: Function, required: true },
})

function paymentMethod(value) {
  const methods = { pix: 'PIX', dinheiro: 'Dinheiro', cartao: 'Cartão', credito: 'Crédito', debito: 'Débito', transferencia: 'Transferência' }
  return methods[String(value || '').toLowerCase()] || value || 'Não informado'
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-5 flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">MOVIMENTAÇÕES</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Histórico de recebimentos</h3>
        <p class="mt-1 text-xs text-zinc-500">Pagamentos registrados dentro do período selecionado.</p>
      </div>
      <span class="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[10px] text-zinc-400">{{ movements.length }} registro(s)</span>
    </div>

    <div v-if="movements.length" class="overflow-x-auto">
      <table class="w-full min-w-[520px] text-left">
        <thead>
          <tr class="border-b border-white/[0.07] text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            <th class="pb-3 pr-3">Cliente / atendimento</th>
            <th class="pb-3 px-3">Data</th>
            <th class="pb-3 px-3">Forma</th>
            <th class="pb-3 pl-3 text-right">Recebido</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="movement in movements" :key="movement.id" class="border-b border-white/[0.045] last:border-0">
            <td class="py-3 pr-3">
              <p class="text-xs font-medium text-zinc-200">{{ movement.client }}</p>
              <p class="mt-1 max-w-[230px] truncate text-[10px] text-zinc-500">{{ movement.service }}</p>
              <p v-if="movement.estimated" class="mt-1 text-[9px] text-amber-200/70">Data estimada pelo agendamento</p>
            </td>
            <td class="px-3 py-3 text-[11px] text-zinc-400">{{ formatDateTime(movement.date) }}</td>
            <td class="px-3 py-3">
              <span class="rounded-md border border-white/[0.07] bg-white/[0.025] px-2 py-1 text-[10px] text-zinc-400">{{ paymentMethod(movement.method) }}</span>
            </td>
            <td class="py-3 pl-3 text-right text-xs font-semibold tabular-nums text-emerald-200">{{ formatCurrency(movement.amount) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="flex min-h-36 flex-col items-center justify-center text-center">
      <span class="text-2xl text-zinc-600">◷</span>
      <p class="mt-3 text-sm font-medium text-zinc-300">Nenhum recebimento neste período</p>
      <p class="mt-1 text-xs text-zinc-500">Os pagamentos registrados na Agenda aparecerão aqui.</p>
    </div>
  </section>
</template>
