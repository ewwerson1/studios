<script setup>
defineProps({
  appointments: { type: Array, default: () => [] },
  formatCurrency: { type: Function, required: true },
})

const statusStyles = {
  andamento: 'border-pink-300/15 bg-pink-300/[0.08] text-pink-200',
  agendado: 'border-violet-300/15 bg-violet-300/[0.08] text-violet-200',
  concluido: 'border-emerald-300/15 bg-emerald-300/[0.08] text-emerald-200',
  encerrado: 'border-zinc-300/10 bg-zinc-300/[0.05] text-zinc-400',
}

const statusLabels = {
  andamento: 'Em andamento',
  agendado: 'Agendado',
  concluido: 'Concluído',
  encerrado: 'Encerrado',
}
</script>

<template>
  <section class="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#19131d]">
    <div class="flex items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
      <div>
        <p class="text-[10px] font-semibold tracking-[.17em] text-[#b88ba8]">PROGRAMAÇÃO</p>
        <h2 class="mt-1 text-sm font-semibold text-zinc-100">Atendimentos de hoje</h2>
      </div>
      <router-link to="/agenda" class="text-[11px] font-semibold text-[#d99abe] transition hover:text-[#f1c6df]">Ver agenda ↗</router-link>
    </div>

    <div v-if="appointments.length" class="divide-y divide-white/[0.055]">
      <article v-for="appointment in appointments.slice(0, 5)" :key="appointment.id" class="flex items-center gap-3 px-5 py-4 transition hover:bg-white/[0.018]">
        <div class="flex h-12 w-[58px] shrink-0 flex-col items-center justify-center rounded-xl border border-white/[0.06] bg-[#100b13]">
          <span class="text-sm font-semibold tabular-nums text-zinc-100">{{ appointment.timeLabel }}</span>
          <span class="text-[9px] text-zinc-600">{{ appointment.durationLabel }}</span>
        </div>

        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-semibold text-zinc-200">{{ appointment.cliente || 'Cliente não informado' }}</p>
          <p class="mt-1 truncate text-[10px] text-zinc-500">{{ appointment.serviceLabel }}</p>
        </div>

        <div class="flex shrink-0 flex-col items-end gap-1.5">
          <span class="rounded-full border px-2 py-1 text-[9px]" :class="statusStyles[appointment.status] || statusStyles.agendado">
            {{ statusLabels[appointment.status] || 'Agendado' }}
          </span>
          <span class="text-[10px] tabular-nums text-zinc-500">{{ formatCurrency(appointment.total) }}</span>
        </div>
      </article>
    </div>

    <div v-else class="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d982b5]/10 bg-[#d982b5]/[0.06] text-[#d99abe]">
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>
        </svg>
      </div>
      <p class="text-xs font-semibold text-zinc-300">Nenhum atendimento para hoje</p>
      <p class="mt-1 max-w-xs text-[10px] leading-relaxed text-zinc-600">Quando houver agendamentos para hoje, eles aparecerão aqui.</p>
      <router-link to="/agenda" class="mt-4 rounded-lg border border-[#d982b5]/20 px-3 py-2 text-[10px] font-semibold text-[#dfa9c8] transition hover:bg-[#d982b5]/[0.08]">Abrir agenda</router-link>
    </div>
  </section>
</template>
