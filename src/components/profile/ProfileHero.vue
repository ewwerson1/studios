<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  profile: { type: Object, required: true },
})

// Troque esta URL pela foto desejada quando quiser personalizar o avatar padrão.
const DEFAULT_AVATAR_URL = 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=512&q=85'

const imageFailed = ref(false)
const initials = computed(() => {
  const parts = String(props.profile.fullName || 'Studio S').trim().split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || 'S'
})
const avatarSource = computed(() => props.profile.avatarUrl || DEFAULT_AVATAR_URL)

watch(avatarSource, () => {
  imageFailed.value = false
})
</script>

<template>
  <section class="relative overflow-hidden rounded-2xl border border-white/[0.075] bg-[#19121d]/95 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.16)] sm:p-7">
    <div aria-hidden="true" class="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-fuchsia-700/10 blur-[90px]"></div>

    <div class="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-4 sm:gap-5">
        <div class="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-[#d982b5]/25 bg-gradient-to-br from-[#5c2b49] to-[#241722] shadow-lg shadow-black/20 sm:h-24 sm:w-24">
          <img
            v-if="!imageFailed"
            :src="avatarSource"
            alt="Foto ilustrativa do perfil"
            class="h-full w-full object-cover"
            referrerpolicy="no-referrer"
            @error="imageFailed = true"
          />
          <div v-else class="flex h-full w-full items-center justify-center font-serif text-3xl italic text-[#f2c4df]">
            {{ initials }}
          </div>
        </div>

        <div class="min-w-0">
          <p class="text-[10px] font-bold tracking-[0.2em] text-[#c58aaa]">CONTA STUDIO S</p>
          <h2 class="mt-1.5 truncate text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">{{ profile.fullName || 'Proprietária Studio S' }}</h2>
          <p class="mt-1 truncate text-xs text-zinc-400">{{ profile.email || 'E-mail não informado' }}</p>
          <p v-if="profile.phone" class="mt-1 truncate text-xs text-zinc-500">{{ profile.phone }}</p>
          <span class="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-400/[0.07] px-2.5 py-1 text-[10px] font-medium text-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.55)]"></span>
            Conta ativa
          </span>
        </div>
      </div>

      <div class="max-w-xs rounded-xl border border-white/[0.06] bg-black/10 p-3 text-[10px] leading-relaxed text-zinc-500">
        Foto ilustrativa padrão. Para substituí-la, altere a constante <span class="font-mono text-[#e5b4d0]">DEFAULT_AVATAR_URL</span> neste componente.
      </div>
    </div>
  </section>
</template>
