<script setup>
defineProps({
  resumo: {
    type: Array,
    required: true,
  },
})
</script>

<template>
  <section class="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 xl:grid-cols-4" aria-label="Resumo da agenda">
    <article
      v-for="item in resumo"
      :key="item.titulo"
      class="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19121d]/90 p-4 shadow-[0_12px_35px_rgba(0,0,0,0.12)] transition duration-200 hover:-translate-y-1 hover:border-white/[0.14] hover:bg-[#1d1522] sm:p-5"
    >
      <div class="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/[0.025] blur-2xl transition group-hover:bg-pink-400/[0.07]"></div>
      <div class="relative flex items-center justify-between gap-3">
        <p class="text-xs font-medium text-zinc-400">{{ item.titulo }}</p>
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.055] text-base" :class="item.classe">
          {{ item.icone }}
        </span>
      </div>
      <div class="relative mt-4 flex items-end justify-between">
        <p class="text-3xl font-semibold tracking-tight text-white sm:text-[2.1rem]" :class="item.classe">
          {{ item.valor }}
        </p>
        <p class="pb-1 text-[10px] text-zinc-500">{{ item.descricao }}</p>
      </div>
    </article>
  </section>
</template>
