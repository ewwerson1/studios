
<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'

import {
  requestPasswordRecoveryCode,
  verifyPasswordRecoveryCode,
  resetPasswordWithRecovery,
} from '../../services/authService.js'

const props = defineProps({
  initialEmail: {
    type: String,
    default: '',
  },
})

const emit = defineEmits([
  'completed',
  'back-to-login',
])

const stage = ref('identify')

const accountEmail = ref(props.initialEmail || '')
const verificationCode = ref('')
const resetToken = ref('')

const newPassword = ref('')
const confirmPassword = ref('')

const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

const error = ref('')
const notice = ref('')
const busy = ref(false)

const expiresAt = ref(0)
const resendAt = ref(0)
const now = ref(Date.now())

let clockTimer = null

const stageNumber = computed(() => ({
  identify: 1,
  code: 2,
  password: 3,
  done: 4,
}[stage.value] || 1))

const resendSeconds = computed(() => {
  return Math.max(
    0,
    Math.ceil((resendAt.value - now.value) / 1000),
  )
})

const expirySeconds = computed(() => {
  return Math.max(
    0,
    Math.ceil((expiresAt.value - now.value) / 1000),
  )
})

const canResend = computed(() => {
  return resendAt.value > 0 && now.value >= resendAt.value
})

const codeExpired = computed(() => {
  return (
    stage.value === 'code' &&
    expiresAt.value > 0 &&
    now.value >= expiresAt.value
  )
})

const passwordChecks = computed(() => ({
  length: newPassword.value.length >= 12,
  letter: /[A-Za-zÀ-ÿ]/.test(newPassword.value),
  number: /\d/.test(newPassword.value),
  match:
    Boolean(confirmPassword.value) &&
    newPassword.value === confirmPassword.value,
}))

const passwordIsValid = computed(() => {
  return Object.values(passwordChecks.value).every(Boolean)
})

function startClock() {
  stopClock()

  clockTimer = window.setInterval(() => {
    now.value = Date.now()
  }, 1000)
}

function stopClock() {
  if (clockTimer) {
    window.clearInterval(clockTimer)
    clockTimer = null
  }
}

function clearMessages() {
  error.value = ''
  notice.value = ''
}

function clearChallenge() {
  verificationCode.value = ''
  resetToken.value = ''

  expiresAt.value = 0
  resendAt.value = 0
}

function getErrorMessage(exception, fallback) {
  return (
    exception.response?.data?.message ||
    exception.message ||
    fallback
  )
}

function normalizeEmail() {
  return accountEmail.value.trim().toLowerCase()
}

// ETAPA 1 — Solicitar código.
async function identifyAccount() {
  clearMessages()

  const email = normalizeEmail()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    error.value = 'Informe um endereço de e-mail válido.'
    return
  }

  busy.value = true

  try {
    await requestPasswordRecoveryCode({ email })

    accountEmail.value = email

    verificationCode.value = ''

    expiresAt.value = Date.now() + 10 * 60 * 1000
    resendAt.value = Date.now() + 60 * 1000

    stage.value = 'code'

    notice.value =
      'Se sua conta possuir um e-mail de recuperação verificado, um código foi enviado para esse endereço. Confira também a caixa de spam.'

    startClock()
  } catch (exception) {
    error.value = getErrorMessage(
      exception,
      'Não foi possível iniciar a recuperação. Tente novamente mais tarde.',
    )
  } finally {
    busy.value = false
  }
}

// ETAPA 2 — Validar código.
async function verifyCode() {
  clearMessages()

  const code = verificationCode.value.trim()

  if (!/^\d{6}$/.test(code)) {
    error.value = 'Digite o código de seis números.'
    return
  }

  if (codeExpired.value) {
    error.value = 'O código expirou. Solicite um novo código.'
    return
  }

  busy.value = true

  try {
    const response = await verifyPasswordRecoveryCode({
      email: normalizeEmail(),
      code,
    })

    const token = response.data?.data?.resetToken

    if (!token) {
      throw new Error(
        'Não foi possível validar o código. Solicite um novo.',
      )
    }

    resetToken.value = token

    verificationCode.value = ''

    stage.value = 'password'

    stopClock()

    clearMessages()
  } catch (exception) {
    error.value = getErrorMessage(
      exception,
      'Código inválido ou expirado. Confira os números e tente novamente.',
    )
  } finally {
    busy.value = false
  }
}

// Reenvia um código usando a mesma rota pública.
async function resendCode() {
  clearMessages()

  if (!canResend.value || busy.value) return

  busy.value = true

  try {
    await requestPasswordRecoveryCode({
      email: normalizeEmail(),
    })

    verificationCode.value = ''

    expiresAt.value = Date.now() + 10 * 60 * 1000
    resendAt.value = Date.now() + 60 * 1000

    notice.value =
      'Se sua conta possuir um e-mail de recuperação verificado, um novo código foi enviado.'

  } catch (exception) {
    error.value = getErrorMessage(
      exception,
      'Não foi possível solicitar outro código.',
    )
  } finally {
    busy.value = false
  }
}

// Voltar à identificação da conta.
function returnToIdentify() {
  clearMessages()
  clearChallenge()

  newPassword.value = ''
  confirmPassword.value = ''

  stage.value = 'identify'

  stopClock()
}

// ETAPA 3 — Redefinir senha.
async function saveNewPassword() {
  clearMessages()

  if (!resetToken.value) {
    error.value =
      'Sua autorização de recuperação não está mais disponível. Reinicie o processo.'

    stage.value = 'identify'
    clearChallenge()

    return
  }

  if (!passwordIsValid.value) {
    error.value =
      'Confira os requisitos da nova senha e a confirmação.'

    return
  }

  busy.value = true

  try {
    await resetPasswordWithRecovery({
      email: normalizeEmail(),
      resetToken: resetToken.value,
      newPassword: newPassword.value,
    })

    resetToken.value = ''

    newPassword.value = ''
    confirmPassword.value = ''

    verificationCode.value = ''

    stage.value = 'done'

    stopClock()

  } catch (exception) {
    error.value = getErrorMessage(
      exception,
      'Não foi possível atualizar sua senha. Tente novamente.',
    )
  } finally {
    busy.value = false
  }
}

function finishRecovery() {
  emit('completed', normalizeEmail())
}

onBeforeUnmount(() => {
  stopClock()
})
</script>

<template>
  <section class="mx-auto w-full max-w-[430px]">
    <button
      type="button"
      class="mb-6 inline-flex items-center gap-2 text-[11px] font-medium text-zinc-500 transition hover:text-[#e9b6d2]"
      @click="emit('back-to-login')"
    >
      <svg
        class="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m15 18-6-6 6-6" />
        <path d="M9 12h12" />
      </svg>

      Voltar ao login
    </button>

    <template v-if="stage !== 'done'">
      <div class="mb-7">
        <p class="text-[10px] font-bold tracking-[0.2em] text-[#c58aaa]">
          RECUPERAÇÃO SEGURA
        </p>

        <h2 class="mt-2 text-[28px] font-semibold tracking-[-0.035em] text-zinc-100 sm:text-[31px]">
          Redefinir senha<span class="text-[#d982b5]">.</span>
        </h2>

        <p class="mt-2 text-sm leading-relaxed text-zinc-500">
          Confirme sua conta, valide o código de segurança e cadastre uma nova senha.
        </p>
      </div>

      <!-- Progresso -->
      <div
        class="mb-7 grid grid-cols-3 gap-2"
        aria-label="Etapas da recuperação"
      >
        <div
          v-for="(label, index) in ['Conta', 'Verificação', 'Nova senha']"
          :key="label"
          class="space-y-2"
        >
          <div
            class="h-1 rounded-full transition-colors"
            :class="index + 1 <= stageNumber
              ? 'bg-[#d982b5]'
              : 'bg-white/[0.09]'"
          />

          <p
            class="text-[9px]"
            :class="index + 1 <= stageNumber
              ? 'text-[#e9b6d2]'
              : 'text-zinc-600'"
          >
            {{ label }}
          </p>
        </div>
      </div>

      <!-- ETAPA 1 -->
      <form
        v-if="stage === 'identify'"
        class="space-y-4"
        @submit.prevent="identifyAccount"
      >
        <div class="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <p class="text-xs font-semibold text-zinc-200">
            Qual é o e-mail da sua conta?
          </p>

          <p class="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
            Informe o e-mail principal cadastrado. O código será enviado ao endereço alternativo previamente verificado no seu perfil.
          </p>
        </div>

        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">
            E-mail principal
          </span>

          <input
            v-model="accountEmail"
            type="email"
            autocomplete="username"
            maxlength="160"
            required
            placeholder="seuemail@exemplo.com"
            class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-4 py-3.5 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          />
        </label>

        <p
          v-if="error"
          role="alert"
          class="rounded-xl border border-rose-300/15 bg-rose-400/[0.055] px-3.5 py-3 text-xs leading-relaxed text-rose-200"
        >
          {{ error }}
        </p>

        <button
          type="submit"
          :disabled="busy"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ busy ? 'Verificando conta...' : 'Continuar' }}

          <span
            v-if="busy"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
          />
        </button>
      </form>

      <!-- ETAPA 2 -->
      <form
        v-else-if="stage === 'code'"
        class="space-y-4"
        @submit.prevent="verifyCode"
      >
        <div class="rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-4">
          <div class="flex items-start gap-3">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#d982b5]/10 text-[#e9b6d2]">
              <svg
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m4 7 8 6 8-6" />
              </svg>
            </span>

            <div class="min-w-0">
              <p class="text-xs font-semibold text-zinc-200">
                Verifique seu e-mail de recuperação
              </p>

              <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
                Caso exista um endereço de recuperação verificado para essa conta, você receberá um código de seis dígitos. Confira também o spam.
              </p>
            </div>
          </div>
        </div>

        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">
            Código de segurança
          </span>

          <input
            v-model="verificationCode"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            required
            placeholder="000000"
            @input="verificationCode = verificationCode.replace(/\D/g, '').slice(0, 6)"
            class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-4 py-4 text-center font-mono text-xl font-semibold tracking-[0.5em] text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          />
        </label>

        <div class="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
          <div class="flex items-center justify-between gap-3">
            <p class="text-[10px] font-bold tracking-[0.14em] text-zinc-300">
              VALIDADE DO CÓDIGO
            </p>

            <span class="font-mono text-[11px] text-[#e9b6d2]">
              {{ Math.floor(expirySeconds / 60) }}:{{ String(expirySeconds % 60).padStart(2, '0') }}
            </span>
          </div>

          <p class="mt-1.5 text-[10px] leading-relaxed text-zinc-500">
            O código possui validade de dez minutos e pode ser utilizado uma única vez.
          </p>
        </div>

        <p
          v-if="codeExpired"
          class="rounded-lg border border-amber-300/15 bg-amber-300/[0.045] px-3 py-2.5 text-[10px] leading-relaxed text-amber-100/80"
        >
          O código expirou. Solicite um novo código para continuar.
        </p>

        <p
          v-else-if="notice"
          class="text-[10px] leading-relaxed text-zinc-500"
        >
          {{ notice }}
        </p>

        <p
          v-if="error"
          role="alert"
          class="rounded-xl border border-rose-300/15 bg-rose-400/[0.055] px-3.5 py-3 text-xs leading-relaxed text-rose-200"
        >
          {{ error }}
        </p>

        <button
          type="submit"
          :disabled="busy || codeExpired || verificationCode.length !== 6"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ busy ? 'Validando...' : 'Validar código' }}
        </button>

        <div class="flex flex-wrap items-center justify-between gap-3 text-[10px]">
          <button
            type="button"
            class="font-medium text-zinc-500 transition hover:text-[#e9b6d2]"
            @click="returnToIdentify"
          >
            Usar outro e-mail
          </button>

          <button
            type="button"
            :disabled="!canResend || busy"
            class="font-semibold text-[#d99abe] transition hover:text-[#f0c5df] disabled:cursor-not-allowed disabled:text-zinc-700"
            @click="resendCode"
          >
            {{ canResend ? 'Enviar novo código' : `Reenviar em ${resendSeconds}s` }}
          </button>
        </div>
      </form>

      <!-- ETAPA 3 -->
      <form
        v-else-if="stage === 'password'"
        class="space-y-4"
        @submit.prevent="saveNewPassword"
      >
        <div class="rounded-xl border border-emerald-300/10 bg-emerald-400/[0.045] p-4">
          <p class="text-xs font-semibold text-emerald-100">
            Identidade confirmada
          </p>

          <p class="mt-1 text-[11px] leading-relaxed text-emerald-100/60">
            Agora escolha uma nova senha. Você não precisa informar a senha anterior.
          </p>
        </div>

        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">
            Nova senha
          </span>

          <div class="relative">
            <input
              v-model="newPassword"
              :type="showNewPassword ? 'text' : 'password'"
              autocomplete="new-password"
              maxlength="200"
              required
              placeholder="Crie uma senha segura"
              class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-4 py-3.5 pr-24 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
            />

            <button
              type="button"
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-zinc-500 transition hover:text-[#e9b6d2]"
              @click="showNewPassword = !showNewPassword"
            >
              {{ showNewPassword ? 'OCULTAR' : 'MOSTRAR' }}
            </button>
          </div>
        </label>

        <label class="block">
          <span class="mb-2 block text-[11px] font-medium text-zinc-400">
            Confirmar nova senha
          </span>

          <div class="relative">
            <input
              v-model="confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              autocomplete="new-password"
              maxlength="200"
              required
              placeholder="Digite novamente a nova senha"
              class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-4 py-3.5 pr-24 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
            />

            <button
              type="button"
              class="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-zinc-500 transition hover:text-[#e9b6d2]"
              @click="showConfirmPassword = !showConfirmPassword"
            >
              {{ showConfirmPassword ? 'OCULTAR' : 'MOSTRAR' }}
            </button>
          </div>
        </label>

        <div class="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          <p
            v-for="item in [
              { key: 'length', label: 'Pelo menos 12 caracteres' },
              { key: 'letter', label: 'Pelo menos uma letra' },
              { key: 'number', label: 'Pelo menos um número' },
              { key: 'match', label: 'Senhas iguais' },
            ]"
            :key="item.key"
            class="flex items-center gap-2 text-[10px]"
            :class="passwordChecks[item.key]
              ? 'text-emerald-200'
              : 'text-zinc-600'"
          >
            <span
              class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
              :class="passwordChecks[item.key]
                ? 'bg-emerald-300/10'
                : 'bg-white/[0.05]'"
            >
              {{ passwordChecks[item.key] ? '✓' : '·' }}
            </span>

            {{ item.label }}
          </p>
        </div>

        <p
          v-if="error"
          role="alert"
          class="rounded-xl border border-rose-300/15 bg-rose-400/[0.055] px-3.5 py-3 text-xs leading-relaxed text-rose-200"
        >
          {{ error }}
        </p>

        <button
          type="submit"
          :disabled="busy || !passwordIsValid"
          class="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {{ busy ? 'Atualizando senha...' : 'Salvar nova senha' }}

          <span
            v-if="busy"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
          />
        </button>
      </form>
    </template>

    <!-- CONCLUSÃO -->
    <div v-else class="py-7 text-center">
      <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-300/15 bg-emerald-400/[0.08] text-emerald-200">
        <svg
          class="h-8 w-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m5 12 4 4L19 6" />
        </svg>
      </div>

      <p class="mt-6 text-[10px] font-bold tracking-[0.2em] text-emerald-200">
        SENHA ATUALIZADA
      </p>

      <h2 class="mt-2 text-[27px] font-semibold tracking-tight text-zinc-100">
        Tudo pronto<span class="text-[#d982b5]">.</span>
      </h2>

      <p class="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-zinc-500">
        Sua nova senha foi salva no sistema. Entre novamente utilizando a senha que acabou de criar.
      </p>

      <button
        type="button"
        class="mt-7 w-full rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#a94e83]/15 transition hover:-translate-y-0.5 hover:brightness-110"
        @click="finishRecovery"
      >
        Ir para o login
      </button>
    </div>
  </section>
</template>
