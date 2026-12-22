<script setup>
import { computed } from 'vue'

const emit = defineEmits(['novo-agendamento'])

const dataAtual = computed(() =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date()),
)
</script>

<template>
  <header class="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <div class="mb-3 flex items-center gap-2">
        <span class="h-2 w-2 rounded-full bg-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.8)]"></span>
        <span class="text-[10px] font-semibold uppercase tracking-[0.24em] text-pink-300/80">
          <!-- Studio S · Gestão de atendimentos -->
        </span>
      </div>

      <h1 class="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        Agenda<span class="text-pink-400">.</span>
      </h1>

      <p class="mt-2 max-w-xl text-sm leading-relaxed text-zinc-400">
        Organize seus atendimentos, acompanhe seus horários e mantenha tudo sob controle.
      </p>

      <p class="mt-3 text-xs font-medium capitalize text-zinc-500">
        {{ dataAtual }}
      </p>
    </div>

    <button
      type="button"
      class="group inline-flex shrink-0 items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-950/30 transition duration-200 hover:-translate-y-0.5 hover:from-pink-400 hover:to-rose-400 hover:shadow-pink-900/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d070c] active:translate-y-0"
      @click="emit('novo-agendamento')"
    >
      <span class="flex h-5 w-5 items-center justify-center rounded-md bg-white/15 text-lg leading-none transition group-hover:rotate-90">
        +
      </span>
      Novo agendamento
    </button>
  </header>
</template>
