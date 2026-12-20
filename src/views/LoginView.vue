
<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AuthShell from '../components/auth/AuthShell.vue'
import LoginForm from '../components/auth/LoginForm.vue'

import {
  getCsrf,
  loginOwner,
} from '../services/authService.js'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const attempts = ref(0)
const lockedSeconds = ref(0)

let lockTimer = null

const initialEmail = typeof route.query.email === 'string'
  ? route.query.email
  : ''

const successMessage = route.query.reset === '1'
  ? 'Sua senha foi redefinida. Entre novamente com a nova senha.'
  : ''

function startTemporaryLock() {
  lockedSeconds.value = 30

  if (lockTimer) {
    window.clearInterval(lockTimer)
  }

  lockTimer = window.setInterval(() => {
    lockedSeconds.value = Math.max(0, lockedSeconds.value - 1)

    if (lockedSeconds.value === 0 && lockTimer) {
      window.clearInterval(lockTimer)
      lockTimer = null
      attempts.value = 0
    }
  }, 1000)
}

function getSafeRedirectPath() {
  const requestedPath = typeof route.query.redirect === 'string'
    ? route.query.redirect
    : '/agenda'

  if (
    requestedPath.startsWith('/') &&
    !requestedPath.startsWith('//')
  ) {
    return requestedPath
  }

  return '/agenda'
}

async function handleLogin(payload) {
  if (lockedSeconds.value > 0) {
    payload.setError(
      `Aguarde ${lockedSeconds.value} segundos para tentar novamente.`,
    )
    return
  }

  loading.value = true

  try {
    // Obtém um token CSRF atualizado antes do login.
    await getCsrf()

    // Realiza a autenticação verdadeira no backend.
    await loginOwner({
      email: payload.email,
      password: payload.password,
    })

    attempts.value = 0

    // Redireciona para a página solicitada.
    // O router verificará a sessão pelo endpoint /auth/me.
    await router.replace(getSafeRedirectPath())
  } catch (exception) {
    const status = exception.response?.status
    const serverMessage = exception.response?.data?.message

    if (status === 401) {
      attempts.value += 1

      if (attempts.value >= 5) {
        startTemporaryLock()

        payload.setError(
          'Muitas tentativas incorretas. O acesso foi bloqueado por 30 segundos.',
        )
      } else {
        payload.setError(
          'E-mail ou senha incorretos. Confira seus dados e tente novamente.',
        )
      }

      return
    }

    payload.setError(
      serverMessage ||
      'Não foi possível realizar o login. Verifique sua conexão e tente novamente.',
    )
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

onBeforeUnmount(() => {
  if (lockTimer) {
    window.clearInterval(lockTimer)
    lockTimer = null
  }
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
  </AuthShell>
</template>
