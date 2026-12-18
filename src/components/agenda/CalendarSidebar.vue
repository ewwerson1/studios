<script setup>
const props = defineProps({
  emAndamento: { type: Array, required: true },
  proximos: { type: Array, required: true },
  historico: { type: Array, required: true },
  status: { type: Object, required: true },
  fmtHora: { type: Function, required: true },
  fmtDataCurta: { type: Function, required: true },
})

const emit = defineEmits(['focar'])
</script>

<template>
  <aside class="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-1">
    <!-- Em andamento -->
    <section class="overflow-hidden rounded-2xl border border-pink-300/15 bg-gradient-to-br from-pink-500/[0.10] via-[#1a121e] to-[#19121d] p-4 shadow-[0_14px_40px_rgba(0,0,0,0.15)] sm:p-5 2xl:col-span-1">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="relative flex h-2.5 w-2.5">
            <span class="absolute h-full w-full animate-ping rounded-full bg-pink-400 opacity-40"></span>
            <span class="relative h-2.5 w-2.5 rounded-full bg-pink-400"></span>
          </span>
          <div>
            <p class="text-[9px] font-bold tracking-[0.19em] text-pink-300/70">ACOMPANHAMENTO</p>
            <h3 class="mt-1 text-sm font-semibold text-white">Em andamento</h3>
          </div>
        </div>
        <span class="rounded-lg border border-pink-300/15 bg-pink-400/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-pink-200">
          {{ props.emAndamento.length }}
        </span>
      </div>

      <p v-if="!props.emAndamento.length" class="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs leading-5 text-zinc-500">
        Nenhum atendimento acontecendo agora.
      </p>
      <ul v-else class="space-y-2">
        <li v-for="item in props.emAndamento" :key="item.id">
          <button
            type="button"
            @click="emit('focar', item)"
            class="flex w-full items-center gap-3 rounded-xl border border-pink-300/[0.10] bg-black/20 p-3 text-left transition hover:border-pink-300/30 hover:bg-pink-400/[0.06]"
          >
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pink-400/10 text-sm font-semibold text-pink-200">
              {{ item.cliente.charAt(0).toUpperCase() }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-semibold text-zinc-100">{{ item.cliente }}</span>
              <span class="mt-1 block truncate text-[11px] text-zinc-500">{{ item.servico }}</span>
              <span class="mt-1.5 block text-[10px] font-medium text-pink-300">{{ props.fmtHora(item.inicio) }} — {{ props.fmtHora(item.fim) }}</span>
            </span>
            <span class="text-zinc-600 transition group-hover:text-pink-300">↗</span>
          </button>
        </li>
      </ul>
    </section>

    <!-- Próximos agendamentos -->
    <section class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.12)] sm:p-5">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div>
          <p class="text-[9px] font-bold tracking-[0.19em] text-violet-300/70">NA SEQUÊNCIA</p>
          <h3 class="mt-1 text-sm font-semibold text-white">Próximos agendamentos</h3>
        </div>
        <span class="rounded-lg border border-violet-300/15 bg-violet-300/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-violet-200">
          {{ props.proximos.length }}
        </span>
      </div>

      <p v-if="!props.proximos.length" class="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs leading-5 text-zinc-500">
        Sua agenda está livre por enquanto.
      </p>
      <ul v-else class="max-h-[330px] space-y-2 overflow-y-auto pr-1 [scrollbar-color:rgba(190,57,134,0.4)_transparent] [scrollbar-width:thin]">
        <li v-for="item in props.proximos" :key="item.id">
          <button
            type="button"
            @click="emit('focar', item)"
            class="flex w-full items-center gap-3 rounded-xl border border-white/[0.055] bg-white/[0.02] p-3 text-left transition hover:border-violet-300/20 hover:bg-violet-300/[0.045]"
          >
            <span class="flex w-[4.25rem] shrink-0 flex-col items-center justify-center rounded-lg bg-violet-300/[0.08] px-2 py-2">
              <strong class="text-sm font-semibold text-violet-200">{{ props.fmtHora(item.inicio) }}</strong>
              <span class="mt-1 text-[9px] capitalize text-zinc-500">{{ props.fmtDataCurta(item.inicio) }}</span>
            </span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-semibold text-zinc-200">{{ item.cliente }}</span>
              <span class="mt-1 block truncate text-[11px] text-zinc-500">{{ item.servico }}</span>
            </span>
            <span class="text-xs text-zinc-600">↗</span>
          </button>
        </li>
      </ul>
    </section>

    <!-- Histórico -->
    <section class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 shadow-[0_14px_40px_rgba(0,0,0,0.12)] sm:col-span-2 sm:p-5 2xl:col-span-1">
      <div class="mb-4 flex items-center justify-between gap-3">
        <div>
          <p class="text-[9px] font-bold tracking-[0.19em] text-emerald-300/70">REGISTROS</p>
          <h3 class="mt-1 text-sm font-semibold text-white">Histórico recente</h3>
        </div>
        <span class="rounded-lg border border-emerald-300/15 bg-emerald-300/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-200">
          {{ props.historico.length }}
        </span>
      </div>

      <p v-if="!props.historico.length" class="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-xs leading-5 text-zinc-500">
        Os atendimentos anteriores aparecerão aqui.
      </p>
      <ul v-else class="max-h-[330px] space-y-2 overflow-y-auto pr-1 [scrollbar-color:rgba(190,57,134,0.4)_transparent] [scrollbar-width:thin]">
        <li v-for="item in props.historico" :key="item.id">
          <button
            type="button"
            @click="emit('focar', item)"
            class="flex w-full items-center gap-3 rounded-xl border border-white/[0.055] bg-white/[0.02] p-3 text-left transition hover:border-white/15 hover:bg-white/[0.045]"
          >
            <span
              class="h-8 w-1 shrink-0 rounded-full"
              :class="item.efetivo === 'concluido' ? 'bg-emerald-400' : item.efetivo === 'cancelado' ? 'bg-zinc-500' : item.efetivo === 'encerrado' ? 'bg-violet-400' : 'bg-pink-400'"
            ></span>
            <span class="min-w-0 flex-1">
              <span class="block truncate text-xs font-semibold text-zinc-200" :class="item.efetivo === 'cancelado' && 'line-through opacity-50'">
                {{ item.cliente }}
              </span>
              <span class="mt-1 block text-[10px] capitalize text-zinc-500">{{ props.fmtDataCurta(item.inicio) }} · {{ props.fmtHora(item.inicio) }}</span>
            </span>
            <span class="shrink-0 rounded-full px-2 py-1 text-[9px] font-semibold ring-1 ring-inset" :class="props.status[item.efetivo].classe">
              {{ props.status[item.efetivo].label }}
            </span>
          </button>
        </li>
      </ul>
    </section>
  </aside>
</template>
