<script setup>
import { useRoute, useRouter } from 'vue-router'
import AuthShell from '../components/auth/AuthShell.vue'
import PasswordRecoveryFlow from '../components/auth/PasswordRecoveryFlow.vue'

const router = useRouter()
const route = useRoute()

const initialEmail = typeof route.query.email === 'string' ? route.query.email : ''

function backToLogin() {
  router.replace({
    name: 'login',
    ...(initialEmail ? { query: { email: initialEmail } } : {}),
  })
}

function recoveryCompleted(email) {
  router.replace({
    name: 'login',
    query: {
      reset: '1',
      ...(email ? { email } : {}),
    },
  })
}
</script>

<template>
  <AuthShell
    eyebrow="PROTEÇÃO DA CONTA"
    title="Recupere seu acesso com segurança."
    description="Confirme sua conta, valide o código no e-mail de recuperação e cadastre uma nova senha para voltar ao Studio S."
  >
    <PasswordRecoveryFlow
      :initial-email="initialEmail"
      @back-to-login="backToLogin"
      @completed="recoveryCompleted"
    />
  </AuthShell>
</template>
