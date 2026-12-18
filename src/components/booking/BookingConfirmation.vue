<script setup>
import { computed } from 'vue'
import { formatCurrency, formatDuration } from '../../utils/bookingStorage'

const props = defineProps({ booking: { type: Object, required: true } })
const emit = defineEmits(['new-booking'])

const dateLabel = computed(() => {
  const date = new Date(props.booking.inicio)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  })
})
</script>

<template>
  <main class="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#100b13] px-4 py-10 text-zinc-100">
    <div class="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-fuchsia-700/10 blur-[120px]"></div>
    <div class="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-rose-700/10 blur-[120px]"></div>

    <section class="relative w-full max-w-lg rounded-3xl border border-white/[0.08] bg-[#19121d]/95 p-6 shadow-2xl sm:p-9">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.08] text-2xl text-emerald-200">✓</div>
      <p class="mt-5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-[#c58aaa]">Solicitação registrada</p>
      <h1 class="mt-2 text-center text-2xl font-semibold tracking-tight text-zinc-100">Obrigada, {{ booking.cliente }}!</h1>
      <p class="mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed text-zinc-500">
        Seu horário foi incluído na agenda do Studio S. Guarde os detalhes abaixo.
      </p>

      <div class="mt-7 space-y-4 rounded-2xl border border-white/[0.07] bg-[#100b13]/65 p-4 sm:p-5">
        <div>
          <p class="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-600">Data e horário</p>
          <p class="mt-1 text-sm font-semibold capitalize text-zinc-100">{{ dateLabel }}</p>
          <p class="mt-0.5 text-sm text-[#e3afd0]">{{ booking.hora }} – {{ booking.horaFim }}</p>
        </div>
        <div class="h-px bg-white/[0.06]"></div>
        <div>
          <p class="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-600">Serviços escolhidos</p>
          <p v-for="procedure in booking.procedimentos" :key="procedure.id" class="mt-1 text-xs text-zinc-300">
            {{ procedure.nome }} · {{ formatDuration(procedure.duracao) }}
          </p>
        </div>
        <div class="h-px bg-white/[0.06]"></div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs text-zinc-500">Duração estimada</span>
          <strong class="text-sm text-zinc-200">{{ formatDuration(booking.duracao) }}</strong>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs text-zinc-500">Valor estimado</span>
          <strong class="text-sm text-[#e3afd0]">{{ formatCurrency(booking.valorTotal) }}</strong>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs text-zinc-500">Telefone</span>
          <strong class="text-xs text-zinc-300">{{ booking.telefone }}</strong>
        </div>
      </div>

      <button
        type="button"
        class="mt-6 w-full rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110"
        @click="emit('new-booking')"
      >
        Fazer outro agendamento
      </button>
      <p class="mt-4 text-center text-[10px] leading-relaxed text-zinc-600">Em caso de necessidade de alteração, entre em contato diretamente com o Studio S.</p>
    </section>
  </main>
</template>
