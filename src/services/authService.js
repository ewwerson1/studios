
import api, { setCsrfToken, clearCsrfToken } from './api.js'

export async function getCsrf() {
  const response = await api.get('/auth/csrf')

  const token = response.data?.data?.csrfToken

  if (token) {
    setCsrfToken(token)
  }

  return response
}

export async function loginOwner(credentials) {
  const response = await api.post('/auth/login', credentials)
  return response
}

export async function currentSession() {
  const response = await api.get('/auth/me')
  return response
}

export async function logoutOwner() {
  try {
    const response = await api.post('/auth/logout')
    return response
  } finally {
    clearCsrfToken()
  }
}
