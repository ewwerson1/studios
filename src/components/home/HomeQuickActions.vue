<script setup>
const actions = [
  { title: 'Novo agendamento', description: 'Organize um atendimento', path: '/agenda', symbol: '+', tone: 'pink' },
  { title: 'Cadastrar cliente', description: 'Adicione uma cliente', path: '/clientes', symbol: '＋', tone: 'violet' },
  { title: 'Ver financeiro', description: 'Acompanhe os recebimentos', path: '/financeiro', symbol: '↗', tone: 'green' },
  { title: 'Agendamento online', description: 'Visualize a página pública', path: '/agendar', symbol: '↗', tone: 'amber' },
]

const tones = {
  pink: 'border-[#d982b5]/15 bg-[#d982b5]/[0.08] text-[#e8a8ca]',
  violet: 'border-violet-300/15 bg-violet-300/[0.08] text-violet-200',
  green: 'border-emerald-300/15 bg-emerald-300/[0.08] text-emerald-200',
  amber: 'border-amber-200/15 bg-amber-200/[0.08] text-amber-100',
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.07] bg-[#19131d] p-5">
    <div class="mb-4">
      <p class="text-[10px] font-semibold tracking-[.17em] text-[#b88ba8]">ACESSO RÁPIDO</p>
      <h2 class="mt-1 text-sm font-semibold text-zinc-100">O que deseja fazer?</h2>
    </div>

    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
      <router-link
        v-for="action in actions"
        :key="action.path"
        :to="action.path"
        class="group flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.055] bg-white/[0.015] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-white/[0.12] hover:bg-white/[0.035]"
      >
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-base" :class="tones[action.tone]">{{ action.symbol }}</span>
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[11px] font-semibold text-zinc-200">{{ action.title }}</span>
          <span class="mt-0.5 block truncate text-[9px] text-zinc-600">{{ action.description }}</span>
        </span>
        <span class="text-xs text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-[#d99abe]">→</span>
      </router-link>
    </div>
  </section>
</template>
