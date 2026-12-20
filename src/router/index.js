
import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '../views/HomeView.vue'
import CalendarView from '../views/CalendarView.vue'
import FinanceView from '../views/FinanceView.vue'
import ProfileView from '../views/ProfileView.vue'

import { currentSession } from '../services/authService.js'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    // Rotas públicas
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/esqueci-minha-senha',
      name: 'forgot-password',
      component: () => import('../views/ForgotPasswordView.vue'),
      meta: { public: true },
    },
    {
      path: '/agendar',
      name: 'agendar-online',
      component: () => import('../views/PublicBookingView.vue'),
      meta: { public: true },
    },

    // Rotas privadas do painel
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/agenda',
      name: 'agenda',
      component: CalendarView,
    },
    {
      path: '/financeiro',
      name: 'financeiro',
      component: FinanceView,
    },
    {
      path: '/clientes',
      name: 'clientes',
      component: () => import('../views/ClientsView.vue'),
    },
    {
      path: '/perfil',
      name: 'perfil',
      component: ProfileView,
    },
  ],
})

async function isAuthenticated() {
  try {
    await currentSession()
    return true
  } catch (error) {
    const status = error.response?.status

    if (status !== 401 && status !== 403) {
      console.error('Erro ao verificar sessão:', error)
    }

    return false
  }
}

// Proteção das rotas
router.beforeEach(async (to) => {
  // Login: não permite acessar novamente se já estiver autenticado.
  if (to.name === 'login') {
    const authenticated = await isAuthenticated()

    if (authenticated) {
      const requestedPath = typeof to.query.redirect === 'string'
        ? to.query.redirect
        : '/agenda'

      return requestedPath.startsWith('/')
        && !requestedPath.startsWith('//')
        ? requestedPath
        : { name: 'agenda' }
    }

    return true
  }

  // Demais rotas públicas
  if (to.meta.public) {
    return true
  }

  // Verifica a sessão antes de permitir o acesso ao painel.
  const authenticated = await isAuthenticated()

  if (!authenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  return true
})

export default router
