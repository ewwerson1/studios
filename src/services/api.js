
import axios from 'axios'

let csrfToken = null
let csrfRequest = null

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 15000,
})

export function setCsrfToken(token) {
  csrfToken = token
}

export function clearCsrfToken() {
  csrfToken = null
}

async function ensureCsrfToken() {
  if (csrfToken) return csrfToken

  if (!csrfRequest) {
    csrfRequest = api
      .get('/auth/csrf')
      .then((response) => {
        const token = response.data?.data?.csrfToken

        if (!token) {
          throw new Error('Não foi possível obter o token de segurança.')
        }

        setCsrfToken(token)
        return token
      })
      .finally(() => {
        csrfRequest = null
      })
  }

  return csrfRequest
}

api.interceptors.request.use(async (config) => {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS']
  const method = (config.method || 'GET').toUpperCase()

  if (safeMethods.includes(method)) {
    return config
  }

  const token = await ensureCsrfToken()

  config.headers = config.headers || {}
  config.headers['X-CSRF-Token'] = token

  return config
})

export default api
