<script setup>
defineProps({
  title: { type: String, required: true },
  value: { type: String, required: true },
  description: { type: String, default: '' },
  icon: { type: String, default: '↗' },
  tone: { type: String, default: 'pink' },
})

const tones = {
  pink: 'bg-pink-400/10 text-pink-200 ring-pink-300/15',
  green: 'bg-emerald-400/10 text-emerald-200 ring-emerald-300/15',
  violet: 'bg-violet-400/10 text-violet-200 ring-violet-300/15',
  amber: 'bg-amber-300/10 text-amber-100 ring-amber-300/15',
}
</script>

<template>
  <article class="min-w-0 rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 shadow-[0_14px_45px_rgba(0,0,0,0.12)] transition duration-300 hover:-translate-y-0.5 hover:border-pink-200/15">
    <div class="flex items-start justify-between gap-3">
      <p class="text-xs font-medium text-zinc-400">{{ title }}</p>
      <span :class="['flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base ring-1', tones[tone] || tones.pink]">
        {{ icon }}
      </span>
    </div>
    <p class="mt-5 break-words text-[clamp(1.45rem,2.2vw,2rem)] font-semibold tracking-tight text-zinc-100 tabular-nums">
      {{ value }}
    </p>
    <p class="mt-1.5 text-[11px] leading-relaxed text-zinc-500">{{ description }}</p>
  </article>
</template>
