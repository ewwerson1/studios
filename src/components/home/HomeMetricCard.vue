<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: { type: String, required: true },
  value: { type: [String, Number], required: true },
  description: { type: String, default: '' },
  icon: { type: String, default: 'calendar' },
  tone: { type: String, default: 'pink' },
})

const tones = {
  pink: { icon: 'border-[#d982b5]/15 bg-[#d982b5]/[0.09] text-[#e8a8ca]', glow: 'from-[#d982b5]/[0.08]' },
  violet: { icon: 'border-violet-300/15 bg-violet-300/[0.08] text-violet-200', glow: 'from-violet-400/[0.07]' },
  green: { icon: 'border-emerald-300/15 bg-emerald-300/[0.08] text-emerald-200', glow: 'from-emerald-400/[0.07]' },
  amber: { icon: 'border-amber-200/15 bg-amber-200/[0.08] text-amber-100', glow: 'from-amber-300/[0.07]' },
}

const toneClasses = computed(() => tones[props.tone] || tones.pink)
</script>

<template>
  <article class="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#19131d] p-4 transition duration-300 hover:-translate-y-0.5 hover:border-white/[0.12] sm:p-5">
    <div class="pointer-events-none absolute inset-0 bg-gradient-to-br" :class="toneClasses.glow"></div>
    <div class="relative flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-[11px] font-medium text-zinc-500">{{ title }}</p>
        <p class="mt-3 truncate text-[25px] font-semibold tracking-[-.045em] text-zinc-100 sm:text-[29px]">{{ value }}</p>
        <p class="mt-1.5 text-[10px] leading-relaxed text-zinc-600">{{ description }}</p>
      </div>

      <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border" :class="toneClasses.icon">
        <svg v-if="icon === 'calendar'" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>
        </svg>
        <svg v-else-if="icon === 'users'" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <svg v-else-if="icon === 'wallet'" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2.5" y="5" width="19" height="16" rx="2"/><path d="M2.5 9h19M16 15h2M6 5V3.5A1.5 1.5 0 0 1 7.5 2h11"/>
        </svg>
        <svg v-else-if="icon === 'clock'" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
        </svg>
        <svg v-else class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 19V5M4 19h17M8 15l4-4 3 2 5-6"/>
        </svg>
      </div>
    </div>
  </article>
</template>
