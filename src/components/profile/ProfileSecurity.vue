<script setup>
import { reactive, ref } from 'vue'

const props = defineProps({
  passwordChangedAt: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['change-password'])
const form = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const showPasswords = ref(false)
const error = ref('')

function submit() {
  error.value = ''

  if (!form.currentPassword) {
    error.value = 'Informe sua senha atual.'
    return
  }

  if (form.newPassword.length < 12) {
    error.value = 'A nova senha precisa ter pelo menos 12 caracteres.'
    return
  }

  if (!/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
    error.value = 'Use pelo menos uma letra e um número na nova senha.'
    return
  }

  if (form.newPassword !== form.confirmPassword) {
    error.value = 'A confirmação não corresponde à nova senha.'
    return
  }

  if (form.currentPassword === form.newPassword) {
    error.value = 'A nova senha precisa ser diferente da senha atual.'
    return
  }

  emit('change-password', {
    currentPassword: form.currentPassword,
    newPassword: form.newPassword,
  })
}

function clearForm() {
  form.currentPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
  error.value = ''
}

defineExpose({ clearForm })
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-6 flex items-start justify-between gap-3">
      <div>
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">PROTEÇÃO DA CONTA</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">Senha e segurança</h3>
        <p class="mt-1 text-xs leading-relaxed text-zinc-500">Use uma senha forte e exclusiva para proteger seu acesso.</p>
      </div>
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#d982b5]/10 text-[#e7a4cb] ring-1 ring-[#d982b5]/15">
        <svg viewBox="0 0 24 24" fill="none" class="h-5 w-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/><path d="M12 14v3"/>
        </svg>
      </span>
    </div>

    <form class="space-y-3.5" @submit.prevent="submit">
      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Senha atual</span>
        <input v-model="form.currentPassword" :type="showPasswords ? 'text' : 'password'" autocomplete="current-password" placeholder="Digite sua senha atual" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Nova senha</span>
        <input v-model="form.newPassword" :type="showPasswords ? 'text' : 'password'" autocomplete="new-password" placeholder="Mínimo de 12 caracteres" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Confirmar nova senha</span>
        <input v-model="form.confirmPassword" :type="showPasswords ? 'text' : 'password'" autocomplete="new-password" placeholder="Digite novamente a nova senha" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
      </label>

      <label class="flex w-fit cursor-pointer items-center gap-2 text-[10px] text-zinc-500">
        <input v-model="showPasswords" type="checkbox" class="h-3.5 w-3.5 rounded border-white/20 bg-[#100b13] accent-[#d982b5]" />
        Mostrar senhas
      </label>

      <p v-if="error" role="alert" class="rounded-lg border border-rose-300/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs text-rose-200">{{ error }}</p>

      <div class="border-t border-white/[0.06] pt-4">
        <button type="submit" :disabled="busy" class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/10 px-4 py-3 text-xs font-semibold text-[#f0c3de] transition hover:border-[#d982b5]/35 hover:bg-[#d982b5]/15 disabled:cursor-not-allowed disabled:opacity-50">
          {{ busy ? 'Atualizando...' : 'Atualizar senha' }}
        </button>
        <p v-if="passwordChangedAt" class="mt-3 text-center text-[10px] text-zinc-600">Última alteração: {{ passwordChangedAt }}</p>
        <p v-else class="mt-3 text-center text-[10px] text-zinc-600">Nenhuma alteração de senha registrada.</p>
      </div>
    </form>
  </section>
</template>
