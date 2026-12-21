<script setup>
import { reactive, watch } from 'vue'

const props = defineProps({
  profile: { type: Object, required: true },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['save'])
const form = reactive({ fullName: '', email: '', phone: '', currentPassword: '' })
const error = reactive({ message: '' })

watch(() => props.profile, (profile) => {
  form.fullName = profile.fullName || ''
  form.email = profile.email || ''
  form.phone = profile.phone || ''
  form.currentPassword = ''
}, { immediate: true, deep: true })

function submit() {
  error.message = ''

  if (form.fullName.trim().length < 3) {
    error.message = 'Informe um nome com pelo menos 3 caracteres.'
    return
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    error.message = 'Informe um endereço de e-mail válido.'
    return
  }

  const emailChanged = form.email.trim().toLowerCase() !== String(props.profile.email || '').toLowerCase()
  if (emailChanged && !form.currentPassword) {
    error.message = 'Informe sua senha atual para alterar o e-mail principal.'
    return
  }

  emit('save', {
    fullName: form.fullName.trim(),
    email: form.email.trim().toLowerCase(),
    phone: form.phone.trim(),
    currentPassword: form.currentPassword,
  })
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-6">
      <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">INFORMAÇÕES PESSOAIS</p>
      <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Dados do perfil</h3>
      <p class="mt-1 text-xs leading-relaxed text-zinc-500">Mantenha os dados de contato e identificação da conta atualizados.</p>
    </div>

    <form class="space-y-4" @submit.prevent="submit">
      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Nome completo</span>
        <input v-model="form.fullName" type="text" autocomplete="name" maxlength="100" placeholder="Seu nome completo" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">E-mail principal</span>
        <input v-model="form.email" type="email" autocomplete="email" maxlength="160" placeholder="voce@exemplo.com" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
        <span class="mt-1.5 block text-[10px] leading-relaxed text-zinc-600">Este endereço também é utilizado para entrar no painel.</span>
      </label>

      <label v-if="form.email.trim().toLowerCase() !== String(profile.email || '').toLowerCase()" class="block rounded-xl border border-amber-300/10 bg-amber-300/[0.045] p-3">
        <span class="mb-2 block text-[11px] font-medium text-amber-100/80">Confirme sua senha para alterar o e-mail</span>
        <input v-model="form.currentPassword" type="password" autocomplete="current-password" placeholder="Senha atual" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Telefone</span>
        <input v-model="form.phone" type="tel" autocomplete="tel" maxlength="25" placeholder="(00) 00000-0000" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <p v-if="error.message" class="rounded-lg border border-rose-300/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs text-rose-200">{{ error.message }}</p>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <span class="text-[10px] text-zinc-600">As alterações serão salvas na sua conta.</span>
        <button type="submit" :disabled="busy" class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#a94e83]/10 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
          <span v-if="busy" class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
          {{ busy ? 'Salvando...' : 'Salvar alterações' }}
        </button>
      </div>
    </form>
  </section>
</template>
