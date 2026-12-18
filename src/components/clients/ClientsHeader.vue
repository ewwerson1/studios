<script setup>
defineProps({
  modelValue: { type: String, default: '' },
  total: { type: Number, default: 0 },
})

defineEmits(['update:modelValue', 'create'])
</script>

<template>
  <header class="flex flex-col gap-5 border-b border-white/[0.07] pb-6 lg:flex-row lg:items-end lg:justify-between">
    <div>
      <p class="text-[10px] font-bold tracking-[0.22em] text-[#d28bb4]">RELACIONAMENTO E CADASTROS</p>
      <div class="mt-2 flex flex-wrap items-baseline gap-3">
        <h1 class="text-3xl font-semibold tracking-[-0.04em] text-zinc-100 sm:text-4xl">Clientes<span class="text-[#d982b5]">.</span></h1>
        <span class="rounded-full border border-white/[0.08] bg-white/[0.035] px-2.5 py-1 text-[10px] text-zinc-400">{{ total }} {{ total === 1 ? 'cadastro' : 'cadastros' }}</span>
      </div>
      <p class="mt-2 max-w-xl text-sm leading-relaxed text-zinc-500">Mantenha os dados, o histórico e as fichas de anamnese organizados em um só lugar.</p>
    </div>

    <div class="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
      <label class="relative min-w-0 flex-1 sm:min-w-[260px] lg:w-[310px]">
        <span class="sr-only">Pesquisar clientes</span>
        <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
          <circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>
        </svg>
        <input
          :value="modelValue"
          type="search"
          placeholder="Buscar por nome, telefone ou e-mail..."
          class="w-full rounded-xl border border-white/[0.08] bg-[#19121d] py-3 pl-10 pr-4 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40 focus:ring-2 focus:ring-[#d982b5]/10"
          @input="$emit('update:modelValue', $event.target.value)"
        />
      </label>

      <button type="button" class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(169,78,131,0.16)] transition hover:-translate-y-0.5 hover:brightness-110" @click="$emit('create')">
        <span class="text-lg leading-none">＋</span>
        Novo cliente
      </button>
    </div>
  </header>
</template>
