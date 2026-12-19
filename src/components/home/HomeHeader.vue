<script setup>
defineProps({
  greeting: { type: String, default: 'Bom dia' },
  ownerName: { type: String, default: 'seja bem-vinda' },
  todayLabel: { type: String, default: '' },
})
</script>

<template>
  <header class="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <div class="mb-3 flex items-center gap-2">
        <span class="h-1.5 w-1.5 rounded-full bg-[#d982b5] shadow-[0_0_9px_rgba(217,130,181,.55)]"></span>
        <span class="text-[10px] font-semibold tracking-[.2em] text-[#b88ba8]">PAINEL GERAL</span>
      </div>
      <h1 class="text-2xl font-semibold tracking-[-.04em] text-[#f5edf4] sm:text-3xl lg:text-[36px]">
        {{ greeting }}, <span class="text-[#e6a7ca]">{{ ownerName }}</span><span class="text-[#d982b5]">.</span>
      </h1>
      <p class="mt-2 text-xs capitalize text-zinc-500 sm:text-sm">{{ todayLabel }}</p>
    </div>

    <router-link
      to="/agenda"
      class="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/[0.08] px-4 py-3 text-xs font-semibold text-[#f0c9df] transition hover:border-[#d982b5]/40 hover:bg-[#d982b5]/[0.14]"
    >
      <span class="text-base leading-none">＋</span>
      Abrir agenda
    </router-link>
  </header>
</template>
