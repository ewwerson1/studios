<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthShell from '../components/auth/AuthShell.vue'
import LoginForm from '../components/auth/LoginForm.vue'
import {
  createDemoSession,
  getDemoProfile,
  isDemoAuthenticated,
  signInDemo,
} from '../utils/studioSAuthDemo'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const attempts = ref(0)
const lockedSeconds = ref(0)
const startupError = ref('')
let lockTimer = null

const initialEmail = typeof route.query.email === 'string' ? route.query.email : ''
const successMessage = route.query.reset === '1'
  ? 'Sua senha foi redefinida. Entre novamente com a nova senha.'
  : ''

function startTemporaryLock() {
  lockedSeconds.value = 30

  if (lockTimer) window.clearInterval(lockTimer)
  lockTimer = window.setInterval(() => {
    lockedSeconds.value = Math.max(0, lockedSeconds.value - 1)

    if (lockedSeconds.value === 0 && lockTimer) {
      window.clearInterval(lockTimer)
      lockTimer = null
      attempts.value = 0
    }
  }, 1000)
}

async function handleLogin(payload) {
  if (lockedSeconds.value > 0) {
    payload.setError(`Aguarde ${lockedSeconds.value} segundos para tentar novamente.`)
    return
  }

  loading.value = true
  startupError.value = ''

  try {
    const authenticated = await signInDemo(payload.email, payload.password)

    if (!authenticated) {
      attempts.value += 1

      if (attempts.value >= 5) {
        startTemporaryLock()
        payload.setError('Muitas tentativas incorretas. O acesso foi bloqueado por 30 segundos.')
      } else {
        payload.setError('E-mail ou senha incorretos. Confira seus dados e tente novamente.')
      }
      return
    }

    attempts.value = 0
    createDemoSession(payload.email)

    const requestedPath = typeof route.query.redirect === 'string'
      ? route.query.redirect
      : '/agenda'

    // Evita redirecionamentos externos ou caminhos protocol-relative.
    const safePath = requestedPath.startsWith('/') && !requestedPath.startsWith('//')
      ? requestedPath
      : '/agenda'

    await router.replace(safePath)
  } catch (exception) {
    payload.setError(exception.message || 'Não foi possível validar seu acesso.')
  } finally {
    loading.value = false
  }
}

function goToRecovery(email) {
  router.push({
    name: 'forgot-password',
    query: email ? { email } : {},
  })
}

onMounted(() => {
  try {
    getDemoProfile()
    if (isDemoAuthenticated()) router.replace('/agenda')
  } catch (exception) {
    startupError.value = exception.message || 'Não foi possível preparar a conta demonstrativa.'
  }
})

onBeforeUnmount(() => {
  if (lockTimer) window.clearInterval(lockTimer)
})
</script>

<template>
  <AuthShell
    eyebrow="ÁREA ADMINISTRATIVA"
    title="Seu Studio, em boas mãos."
    description="Um espaço reservado para cuidar da agenda, dos atendimentos e da gestão do Studio S."
  >
    <LoginForm
      :loading="loading"
      :initial-email="initialEmail"
      :success-message="successMessage"
      :locked-seconds="lockedSeconds"
      @submit="handleLogin"
      @forgot-password="goToRecovery"
    />

    <p v-if="startupError" class="mx-auto mt-4 max-w-[410px] rounded-xl border border-rose-300/15 bg-rose-400/[0.055] px-3.5 py-3 text-xs leading-relaxed text-rose-200">
      {{ startupError }}
    </p>
  </AuthShell>
</template>
