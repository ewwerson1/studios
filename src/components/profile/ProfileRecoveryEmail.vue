<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  recoveryEmail: { type: String, default: '' },
  verified: { type: Boolean, default: false },
  primaryEmail: { type: String, default: '' },
  pendingEmail: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['request-code', 'verify-code', 'cancel'])

const email = ref(props.pendingEmail || props.recoveryEmail || '')
const code = ref('')
const editing = ref(!props.verified)
const error = ref('')
const hasPendingCode = computed(() => Boolean(props.pendingEmail))

watch(() => props.recoveryEmail, (value) => {
  if (!editing.value && !hasPendingCode.value) email.value = value || ''
  if (!props.verified && !hasPendingCode.value && !email.value) email.value = value || ''
})

watch(() => props.pendingEmail, (value) => {
  code.value = ''
  error.value = ''
  if (value) {
    email.value = value
    editing.value = true
  }
})

watch(() => props.verified, (value) => {
  if (value) {
    editing.value = false
    code.value = ''
    error.value = ''
    email.value = props.recoveryEmail || ''
  }
})

function requestCode() {
  error.value = ''
  const value = email.value.trim().toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    error.value = 'Informe um e-mail alternativo válido.'
    return
  }

  if (value === String(props.primaryEmail || '').toLowerCase()) {
    error.value = 'Use um endereço diferente do e-mail principal.'
    return
  }

  emit('request-code', value)
}

function verifyCode() {
  error.value = ''
  const value = code.value.trim()

  if (!/^\d{6}$/.test(value)) {
    error.value = 'Digite o código de 6 números recebido por e-mail.'
    return
  }

  emit('verify-code', value)
}

function startEditing() {
  editing.value = true
  email.value = props.recoveryEmail || ''
  code.value = ''
  error.value = ''
}

function cancelPending() {
  emit('cancel')
  code.value = ''
  error.value = ''
}

function cancelEditing() {
  error.value = ''
  code.value = ''

  if (hasPendingCode.value) {
    cancelPending()
    return
  }

  editing.value = false
  email.value = props.recoveryEmail || ''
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
        <p class="mt-1 text-xs leading-relaxed text-zinc-500">Cadastre um endereço alternativo. Enviaremos um código real para confirmar que você tem acesso a ele.</p>
      </div>
    </div>

    <div v-if="verified && !editing" class="flex flex-col gap-4 rounded-xl border border-emerald-300/10 bg-emerald-400/[0.045] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <span class="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-200">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
          E-mail verificado
        </span>
        <p class="mt-1.5 truncate text-sm font-medium text-zinc-200">{{ recoveryEmail }}</p>
        <p class="mt-1 text-[10px] text-zinc-500">O endereço foi confirmado por meio do código enviado por e-mail.</p>
      </div>
      <button type="button" class="shrink-0 rounded-xl border border-white/[0.09] bg-white/[0.035] px-3.5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-[#d982b5]/25 hover:text-[#f0c3de]" @click="startEditing">
        Alterar e-mail
      </button>
    </div>

    <form v-else class="space-y-3.5" @submit.prevent="hasPendingCode ? verifyCode() : requestCode()">
      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">E-mail alternativo</span>
        <input
          v-model="email"
          type="email"
          autocomplete="email"
          maxlength="160"
          :disabled="hasPendingCode"
          placeholder="outroemail@exemplo.com"
          class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10 disabled:opacity-60"
        />
      </label>

      <div v-if="hasPendingCode" class="space-y-3 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-4">
        <div>
          <p class="text-xs font-semibold text-zinc-200">Confira sua caixa de entrada</p>
          <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
            Enviamos um código para <strong class="font-semibold text-zinc-300">{{ pendingEmail }}</strong>. Confira também a pasta de spam.
          </p>
        </div>

        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">Código de verificação</span>
          <input
            v-model="code"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            placeholder="000000"
            class="w-full rounded-xl border border-white/[0.08] bg-[#100b13]/80 px-4 py-3 text-center text-lg font-semibold tracking-[0.45em] text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          />
        </label>

        <p class="text-[10px] leading-relaxed text-zinc-500">O código expira em 10 minutos e pode ser utilizado uma única vez. Por segurança, há um limite de tentativas.</p>
      </div>

      <p v-if="error" role="alert" class="rounded-lg border border-rose-300/15 bg-rose-400/[0.06] px-3 py-2.5 text-xs text-rose-200">{{ error }}</p>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <p class="max-w-sm text-[10px] leading-relaxed text-zinc-600">
          {{ hasPendingCode ? 'Não recebeu? Confira o endereço e a pasta de spam.' : 'O código será enviado pelo servidor e não ficará visível nesta tela.' }}
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <button
            v-if="hasPendingCode || verified"
            type="button"
            :disabled="busy"
            class="rounded-xl border border-white/[0.08] px-4 py-2.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.04] hover:text-zinc-200 disabled:opacity-50"
            @click="cancelEditing"
          >
            {{ hasPendingCode ? 'Cancelar' : 'Voltar' }}
          </button>
          <button
            type="submit"
            :disabled="busy"
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-[#a94e83]/10 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {{ busy ? 'Processando...' : hasPendingCode ? 'Verificar código' : 'Enviar código por e-mail' }}
          </button>
        </div>
      </div>
    </form>
  </section>
</template>
