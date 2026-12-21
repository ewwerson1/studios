import api, {
  setCsrfToken,
  clearCsrfToken,
} from './api.js'

export async function getCsrf() {
  const response = await api.get('/auth/csrf')

  const token = response.data?.data?.csrfToken

  if (token) {
    setCsrfToken(token)
  }

  return response
}

export async function loginOwner(credentials) {
  await getCsrf()

  return api.post('/auth/login', credentials)
}

export async function currentSession() {
  return api.get('/auth/me')
}

export async function logoutOwner() {
  try {
    return await api.post('/auth/logout')
  } finally {
    clearCsrfToken()
  }
}

// Solicita o código de recuperação.
export async function requestPasswordRecoveryCode({ email }) {
  await getCsrf()

  return api.post('/auth/password-recovery/request-code', {
    email,
  })
}

// Valida o código recebido.
export async function verifyPasswordRecoveryCode({ email, code }) {
  await getCsrf()

  return api.post('/auth/password-recovery/verify-code', {
    email,
    code,
  })
}

// Salva a nova senha usando a autorização temporária.
export async function resetPasswordWithRecovery({
  email,
  resetToken,
  newPassword,
}) {
  await getCsrf()

  return api.post('/auth/password-recovery/reset-password', {
    email,
    resetToken,
    newPassword,
  })
}