<script setup>
defineProps({
  movements: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
  formatDateTime: { type: Function, required: true },
})

const emit = defineEmits(['edit', 'delete'])

function paymentMethod(value) {
  const methods = {
    pix: 'PIX',
    dinheiro: 'Dinheiro',
    cartao_credito: 'Cartão de crédito',
    cartao_debito: 'Cartão de débito',
    transferencia: 'Transferência',
    outro: 'Outro',
  }
  return methods[String(value || '').toLowerCase()] || value || 'Não informado'
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">MOVIMENTAÇÕES</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Histórico financeiro</h3>
        <p class="mt-1 text-xs text-zinc-500">Recebimentos vinculados à Agenda e lançamentos manuais de entradas e despesas.</p>
      </div>
      <span class="w-fit rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-[10px] text-zinc-400">{{ movements.length }} registro(s)</span>
    </div>

    <div v-if="movements.length" class="overflow-x-auto">
      <table class="w-full min-w-[760px] text-left">
        <thead>
          <tr class="border-b border-white/[0.07] text-[9px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
            <th class="pb-3 pr-3">Lançamento</th>
            <th class="px-3 pb-3">Data</th>
            <th class="px-3 pb-3">Tipo / forma</th>
            <th class="px-3 pb-3">Situação</th>
            <th class="pb-3 pl-3 text-right">Valor</th>
            <th class="pb-3 pl-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="movement in movements" :key="movement.id" class="border-b border-white/[0.045] last:border-0">
            <td class="py-3 pr-3">
              <p class="text-xs font-medium text-zinc-200">{{ movement.client }}</p>
              <p class="mt-1 max-w-[250px] truncate text-[10px] text-zinc-500">{{ movement.service }}</p>
              <p v-if="movement.estimated" class="mt-1 text-[9px] text-amber-200/70">Data estimada de registro antigo</p>
              <p v-else-if="movement.source === 'appointment'" class="mt-1 text-[9px] text-emerald-200/60">Sincronizado pela Agenda</p>
              <p v-else class="mt-1 text-[9px] text-zinc-600">{{ movement.description }}</p>
            </td>
            <td class="px-3 py-3 text-[11px] text-zinc-400">{{ formatDateTime(movement.date) }}</td>
            <td class="px-3 py-3">
              <span
                class="rounded-md border px-2 py-1 text-[10px]"
                :class="movement.type === 'entrada'
                  ? 'border-emerald-300/15 bg-emerald-300/[0.05] text-emerald-200'
                  : 'border-rose-300/15 bg-rose-300/[0.05] text-rose-200'"
              >
                {{ movement.type === 'entrada' ? 'Entrada' : 'Saída' }}
              </span>
              <p class="mt-1.5 text-[9px] text-zinc-500">{{ paymentMethod(movement.method) }}</p>
            </td>
            <td class="px-3 py-3">
              <span
                class="rounded-full px-2 py-1 text-[9px] font-semibold"
                :class="movement.status === 'pago'
                  ? 'bg-emerald-300/10 text-emerald-200'
                  : 'bg-amber-300/10 text-amber-100'"
              >
                {{ movement.status === 'pago' ? 'Pago' : 'Pendente' }}
              </span>
            </td>
            <td
              class="py-3 pl-3 text-right text-xs font-semibold tabular-nums"
              :class="movement.type === 'entrada' ? 'text-emerald-200' : 'text-rose-200'"
            >
              {{ movement.type === 'entrada' ? '+' : '−' }} {{ formatCurrency(movement.amount) }}
            </td>
            <td class="py-3 pl-3 text-right">
              <div v-if="movement.canManage" class="inline-flex items-center gap-1.5">
                <button type="button" class="rounded-md border border-white/[0.08] px-2 py-1.5 text-[9px] font-semibold text-zinc-400 transition hover:bg-white/[0.05] hover:text-white" @click="emit('edit', movement)">Editar</button>
                <button type="button" class="rounded-md border border-rose-300/15 px-2 py-1.5 text-[9px] font-semibold text-rose-200/80 transition hover:bg-rose-300/[0.07]" @click="emit('delete', movement)">Excluir</button>
              </div>
              <span v-else class="text-[9px] text-zinc-600">Pela Agenda</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else class="flex min-h-36 flex-col items-center justify-center text-center">
      <span class="text-2xl text-zinc-600">◷</span>
      <p class="mt-3 text-sm font-medium text-zinc-300">Nenhuma movimentação neste período</p>
      <p class="mt-1 text-xs text-zinc-500">Os pagamentos da Agenda e os lançamentos manuais aparecerão aqui.</p>
    </div>
  </section>
</template>
