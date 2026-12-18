<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  loading: { type: Boolean, default: false },
  initialEmail: { type: String, default: '' },
  successMessage: { type: String, default: '' },
  lockedSeconds: { type: Number, default: 0 },
})

const emit = defineEmits(['submit', 'forgot-password'])

const email = ref(props.initialEmail)
const password = ref('')
const showPassword = ref(false)
const error = ref('')

watch(() => props.initialEmail, (value) => {
  email.value = value || ''
})

function submit() {
  error.value = ''
  const normalizedEmail = email.value.trim().toLowerCase()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    error.value = 'Informe um endereço de e-mail válido.'
    return
  }

  if (!password.value) {
    error.value = 'Informe sua senha.'
    return
  }

  emit('submit', {
    email: normalizedEmail,
    password: password.value,
    setError: (message) => { error.value = message },
  })
}

function openRecovery() {
  emit('forgot-password', email.value.trim().toLowerCase())
}
</script>

<template>
  <section class="mx-auto w-full max-w-[410px]">
    <div class="mb-8">
      <p class="text-[10px] font-bold tracking-[0.2em] text-[#c58aaa]">BEM-VINDA DE VOLTA</p>
      <h2 class="mt-2 text-[28px] font-semibold tracking-[-0.035em] text-zinc-100 sm:text-[32px]">
        Acesse sua conta<span class="text-[#d982b5]">.</span>
      </h2>
      <p class="mt-2 text-sm leading-relaxed text-zinc-500">
        Entre com seu e-mail e sua senha para acessar o painel administrativo.
      </p>
    </div>

    <div v-if="successMessage" class="mb-5 flex gap-3 rounded-xl border border-emerald-300/15 bg-emerald-400/[0.055] p-3.5 text-xs leading-relaxed text-emerald-100">
      <span>✓</span>
      <span>{{ successMessage }}</span>
    </div>

    <form class="space-y-5" @submit.prevent="submit">
      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">E-mail</span>
        <div class="relative">
          <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-zinc-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>
          </svg>
          <input
            v-model="email"
            type="email"
            autocomplete="username"
            maxlength="120"
            required
            placeholder="seuemail@exemplo.com"
            class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 py-3.5 pl-11 pr-4 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          />
        </div>
      </label>

      <label class="block">
        <span class="mb-2 block text-[11px] font-medium text-zinc-400">Senha</span>
        <div class="relative">
          <svg class="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-zinc-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>
          </svg>
          <input
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            maxlength="128"
            required
            placeholder="Digite sua senha"
            class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 py-3.5 pl-11 pr-24 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          />
          <button
            type="button"
            class="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-zinc-500 transition hover:text-[#e9b6d2]"
            :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'OCULTAR' : 'MOSTRAR' }}
          </button>
        </div>
      </label>

      <p v-if="error" role="alert" class="rounded-xl border border-rose-300/15 bg-rose-400/[0.055] px-3.5 py-3 text-xs leading-relaxed text-rose-200">
        {{ error }}
      </p>

      <button
        type="submit"
        :disabled="loading || lockedSeconds > 0"
        class="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(169,78,131,0.18)] transition duration-300 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_16px_38px_rgba(169,78,131,0.26)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>
          {{ loading ? 'Verificando acesso...' : lockedSeconds > 0 ? `Aguarde ${lockedSeconds}s` : 'Entrar no Studio S' }}
        </span>
        <span v-if="loading" class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"></span>
        <svg v-else class="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6"/>
        </svg>
      </button>

      <div class="flex justify-center pt-1">
        <button
          type="button"
          class="text-xs font-medium text-[#d99abe] transition hover:text-[#f0c5df] hover:underline hover:underline-offset-4"
          @click="openRecovery"
        >
          Esqueceu sua senha?
        </button>
      </div>
    </form>

    <div class="mt-8 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
      <p class="text-[10px] leading-relaxed text-zinc-600">
        Acesso individual da proprietária do Studio S. Não existe cadastro de novos usuários.
      </p>
    </div>
  </section>
</template>
