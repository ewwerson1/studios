import { createRouter, createWebHistory } from 'vue-router'

import HomeView from '../views/HomeView.vue'
import CalendarView from '../views/CalendarView.vue'
import FinanceView from '../views/FinanceView.vue'
import ProfileView from '../views/ProfileView.vue'

import { isDemoAuthenticated } from '../utils/studioSAuthDemo'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Rotas públicas de autenticação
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
    // Rotas privadas do painel Studio S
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

// Todas as páginas são privadas, exceto Login e Esqueci minha senha.
router.beforeEach((to) => {
  const authenticated = isDemoAuthenticated()

  if (to.meta.public) {
    if (authenticated && to.name === 'login') {
      const requestedPath = typeof to.query.redirect === 'string'
        ? to.query.redirect
        : '/agenda'

      return requestedPath.startsWith('/') && !requestedPath.startsWith('//')
        ? requestedPath
        : { name: 'agenda' }
    }

    return true
  }

  if (!authenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  return true
})

export default router
