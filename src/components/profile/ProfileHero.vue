<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  profile: { type: Object, required: true },
})

const emit = defineEmits(['photo-change', 'photo-error'])
const fileInput = ref(null)
const initials = computed(() => {
  const parts = String(props.profile.fullName || 'Cliente Studio S').trim().split(/\s+/).filter(Boolean)
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('') || 'S'
})

function selectPhoto() {
  fileInput.value?.click()
}

function handlePhoto(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return

  if (!file.type.startsWith('image/')) {
    emit('photo-error', 'Selecione um arquivo de imagem válido.')
    return
  }

  // Limite para que a imagem caiba no armazenamento local do navegador.
  if (file.size > 1.5 * 1024 * 1024) {
    emit('photo-error', 'A imagem deve ter no máximo 1,5 MB.')
    return
  }

  const reader = new FileReader()
  reader.onload = () => emit('photo-change', String(reader.result || ''))
  reader.onerror = () => emit('photo-error', 'Não foi possível carregar essa imagem.')
  reader.readAsDataURL(file)
}
</script>

<template>
  <section class="relative overflow-hidden rounded-2xl border border-white/[0.075] bg-[#19121d]/95 p-5 shadow-[0_18px_55px_rgba(0,0,0,0.16)] sm:p-7">
    <div aria-hidden="true" class="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-fuchsia-700/10 blur-[90px]"></div>

    <div class="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-4 sm:gap-5">
        <div class="group relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
          <img
            v-if="profile.avatar"
            :src="profile.avatar"
            alt="Foto do perfil"
            class="h-full w-full rounded-2xl border border-[#d982b5]/25 object-cover shadow-lg shadow-black/20"
          />
          <div v-else class="flex h-full w-full items-center justify-center rounded-2xl border border-[#d982b5]/20 bg-gradient-to-br from-[#5c2b49] to-[#241722] font-serif text-3xl italic text-[#f2c4df] shadow-lg shadow-black/20">
            {{ initials }}
          </div>

          <button
            type="button"
            class="absolute -bottom-2 -right-2 flex h-9 w-9 items-center justify-center rounded-xl border border-[#100b13] bg-[#d982b5] text-[#281321] shadow-lg transition hover:scale-105 hover:bg-[#e7a4cb]"
            aria-label="Alterar foto do perfil"
            title="Alterar foto"
            @click="selectPhoto"
          >
            <svg viewBox="0 0 24 24" fill="none" class="h-4 w-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 5h5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
              <path d="m9 13 3-3 3 3" /><path d="M12 10v8" /><path d="M8 3h8" />
            </svg>
          </button>
          <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp" class="hidden" @change="handlePhoto" />
        </div>

        <div class="min-w-0">
          <p class="text-[10px] font-bold tracking-[0.2em] text-[#c58aaa]">CONTA STUDIO S</p>
          <h2 class="mt-1.5 truncate text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">{{ profile.fullName || 'Cliente Studio S' }}</h2>
          <p class="mt-1 truncate text-xs text-zinc-400">{{ profile.email || 'E-mail não informado' }}</p>
          <span class="mt-3 inline-flex items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-400/[0.07] px-2.5 py-1 text-[10px] font-medium text-emerald-200">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(110,231,183,0.55)]"></span>
            Conta ativa
          </span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 sm:justify-end">
        <button
          v-if="profile.avatar"
          type="button"
          class="rounded-xl border border-white/[0.09] bg-white/[0.035] px-3.5 py-2.5 text-xs font-medium text-zinc-400 transition hover:border-rose-300/20 hover:bg-rose-400/[0.06] hover:text-rose-200"
          @click="$emit('photo-change', '')"
        >
          Remover foto
        </button>
        <button
          type="button"
          class="rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/10 px-3.5 py-2.5 text-xs font-semibold text-[#f0c3de] transition hover:border-[#d982b5]/35 hover:bg-[#d982b5]/15"
          @click="selectPhoto"
        >
          Alterar foto
        </button>
      </div>
    </div>

    <p class="relative mt-5 border-t border-white/[0.06] pt-4 text-[10px] leading-relaxed text-zinc-500">
      Imagens JPG, PNG ou WEBP de até 1,5 MB. A foto fica salva neste navegador durante a versão demonstrativa.
    </p>
  </section>
</template>
