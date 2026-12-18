<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  recoveryEmail: { type: String, default: '' },
  verified: { type: Boolean, default: false },
  pendingEmail: { type: String, default: '' },
  codeSent: { type: Boolean, default: false },
  demoCode: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['request-code', 'verify-code', 'cancel'])
const email = ref(props.recoveryEmail || '')
const code = ref('')
const editing = ref(!props.verified)
const error = ref('')

watch(() => props.recoveryEmail, (value) => {
  if (!editing.value) email.value = value || ''
})

watch(() => props.verified, (value) => {
  if (value) {
    editing.value = false
    code.value = ''
    error.value = ''
  }
})

function requestCode() {
  error.value = ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    error.value = 'Informe um e-mail de recuperação válido.'
    return
  }
  emit('request-code', email.value.trim().toLowerCase())
}

function verifyCode() {
  error.value = ''
  if (!/^\d{6}$/.test(code.value.trim())) {
    error.value = 'Digite o código de 6 números.'
    return
  }
  emit('verify-code', code.value.trim())
}

function startEditing() {
  editing.value = true
  email.value = props.recoveryEmail || ''
  code.value = ''
  error.value = ''
}

function cancelEditing() {
  editing.value = false
  email.value = props.recoveryEmail || ''
  code.value = ''
  error.value = ''
  emit('cancel')
}
</script>

<template>
  <section class="rounded-2xl border border-white/[0.075] bg-[#19121d]/90 p-5 sm:p-6">
    <div class="mb-5 flex items-start gap-3">
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200 ring-1 ring-violet-300/15">
        <svg viewBox="0 0 24 24" fill="none" class="h-5 w-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>
        </svg>
      </span>
      <div class="min-w-0">
        <p class="text-[10px] font-bold tracking-[0.18em] text-[#c58aaa]">RECUPERAÇÃO DE ACESSO</p>
        <h3 class="mt-1.5 text-lg font-semibold tracking-tight text-zinc-100">E-mail de recuperação</h3>
        <p class="mt-1 text-xs leading-relaxed text-zinc-500">Cadastre um segundo endereço para receber instruções de recuperação caso não consiga entrar na conta.</p>
      </div>
    </div>

    <div v-if="verified && !editing" class="flex flex-col gap-4 rounded-xl border border-emerald-300/10 bg-emerald-400/[0.045] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <span class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-200">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
          E-mail verificado
        </span>
        <p class="mt-1.5 truncate text-sm font-medium text-zinc-200">{{ recoveryEmail }}</p>
        <p class="mt-1 text-[10px] text-zinc-500">Este endereço está definido como contato alternativo de recuperação.</p>
      </div>
      <button type="button" class="shrink-0 rounded-xl border border-white/[0.09] bg-white/[0.035] px-3.5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-[#d982b5]/25 hover:text-[#f0c3de]" @click="startEditing">
        Alterar e-mail
      </button>
    </div>

    <form v-else class="space-y-3.5" @submit.prevent="codeSent ? verifyCode() : requestCode()">
      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">E-mail alternativo</span>
        <input v-model="email" type="email" autocomplete="email" maxlength="120" :disabled="codeSent" placeholder="outroemail@exemplo.com" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10 disabled:opacity-55" />
      </label>

      <div v-if="codeSent" class="space-y-3 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-4">
        <div>
          <p class="text-xs font-semibold text-zinc-200">Confirme o endereço</p>
          <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">Destino previsto: <span class="text-zinc-300">{{ pendingEmail }}</span></p>
        </div>
        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">Código de verificação</span>
          <input v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-center text-lg font-semibold tracking-[0.45em] text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10" />
        </label>

        <div class="rounded-lg border border-amber-300/15 bg-amber-300/[0.055] p-3">
          <p class="text-[10px] font-semibold text-amber-100">Modo de demonstração</p>
          <p class="mt-1 text-[10px] leading-relaxed text-amber-100/65">Nenhum e-mail real é enviado nesta versão. Para testar a verificação localmente, use este código:</p>
          <p class="mt-2 font-mono text-lg font-bold tracking-[0.25em] text-amber-100">{{ demoCode }}</p>
        </div>
      </div>

      <p v-if="error" class="rounded-lg border border-rose-300/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs text-rose-200">{{ error }}</p>

      <div class="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] pt-4">
        <button v-if="verified || codeSent" type="button" class="rounded-xl border border-white/[0.08] px-4 py-2.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-200" @click="cancelEditing">
          Cancelar
        </button>
        <button type="submit" :disabled="busy" class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#a94e83]/10 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
          {{ busy ? 'Processando...' : codeSent ? 'Verificar e salvar e-mail' : 'Enviar código de verificação' }}
        </button>
      </div>
    </form>

    <p class="mt-4 text-[10px] leading-relaxed text-zinc-600">Em produção, o código deve ser gerado e enviado pelo servidor, com validade limitada e uso único. Não use o código demonstrativo para uma conta real.</p>
  </section>
</template>
