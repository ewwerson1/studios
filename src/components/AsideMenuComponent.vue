
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import Calendar from './icons/CalendarIcon.vue'
import Home from './icons/HomeIcon.vue'
import Finances from './icons/FinancesIcon.vue'
import Profile from './icons/ProfileIcon.vue'
import Clients from './icons/ClientsIcon.vue'
import Logo from '@/assets/images/SiteLogo.vue'

import {
  getCsrf,
  logoutOwner,
} from '@/services/authService.js'

const router = useRouter()

const loggingOut = ref(false)

const menuItems = [
  { name: 'Início', path: '/', icon: Home },
  { name: 'Agenda', path: '/agenda', icon: Calendar },
  { name: 'Financeiro', path: '/financeiro', icon: Finances },
  { name: 'Clientes', path: '/clientes', icon: Clients },
  { name: 'Perfil', path: '/perfil', icon: Profile },
]

async function handleLogout() {
  if (loggingOut.value) return

  loggingOut.value = true

  try {
    // Garante que exista um token CSRF mesmo após atualizar a página.
    await getCsrf()

    // Encerra a sessão no backend e limpa o token CSRF local.
    await logoutOwner()

    // Retorna para a tela de login.
    await router.replace({ name: 'login' })
  } catch (error) {
    console.error('Erro ao encerrar sessão:', error)

    if (error.response?.status === 401) {
      // A sessão já expirou ou não existe mais.
      await router.replace({ name: 'login' })
      return
    }

    window.alert(
      error.response?.data?.message ||
      'Não foi possível encerrar sua sessão. Tente novamente.',
    )
  } finally {
    loggingOut.value = false
  }
}
</script>

<template>
  <aside
    class="
      app-mobile-nav
      fixed inset-x-0 bottom-0 z-50
      border-t border-white/[0.07]
      bg-[#191319]
      px-2 pt-2
      pb-[calc(0.5rem+env(safe-area-inset-bottom))]
      shadow-[0_-8px_30px_rgba(0,0,0,0.25)]

      md:sticky md:inset-x-auto md:bottom-auto md:top-0
      md:flex md:h-screen md:w-[267px] md:min-w-[267px]
      md:shrink-0 md:flex-col
      md:border-r md:border-t-0
      md:px-5 md:py-7
      md:shadow-none
    "
  >
    <!-- LOGO STUDIO S -->
    <div class="mb-4 hidden items-center px-2 md:flex">
      <Logo class="h-20 w-auto object-contain object-left" />
    </div>

    <!-- NAVEGAÇÃO -->
    <nav class="flex flex-col gap-4">

      <span
        class="
          hidden px-3 text-[9px] font-bold
          tracking-[1.8px] text-[#796c79]
          md:block
        "
      >
        MENU PRINCIPAL
      </span>

      <ul
        class="
          flex w-full flex-row items-center justify-between gap-1
          md:flex-col md:items-stretch md:gap-1.5
        "
      >
        <li
          v-for="item in menuItems"
          :key="item.path"
          class="min-w-0 flex-1 md:flex-none"
        >
          <router-link
            :to="item.path"
            v-slot="{ isActive, isExactActive }"
          >
            <div
              class="
                group relative flex h-[62px] w-full
                flex-col items-center justify-center gap-1
                rounded-xl border border-transparent
                px-1 py-2 text-[#aaa0aa]
                transition-all duration-300
                hover:bg-[#d37cb1]/[0.07]
                hover:text-[#f2d8e8]
                md:h-12 md:flex-row md:justify-start
                md:gap-3 md:rounded-lg md:px-3 md:py-0
                md:hover:translate-x-1
              "
              :class="
                (item.path === '/' ? isExactActive : isActive)
                  ? '!border-[#d585b6]/[0.12] !bg-[#ae4f89]/[0.13] !text-[#f4c9e2]'
                  : ''
              "
            >
              <!-- ÍCONE -->
              <span
                class="
                  flex h-5 w-5 shrink-0 items-center justify-center
                  opacity-80 transition-all duration-300
                  group-hover:opacity-100
                "
                :class="
                  (item.path === '/' ? isExactActive : isActive)
                    ? '!text-[#e99ac9] !opacity-100'
                    : ''
                "
              >
                <component
                  :is="item.icon"
                  class="h-[19px] w-[19px]"
                />
              </span>

              <!-- NOME -->
              <span
                class="
                  max-w-full truncate text-[9px] font-medium tracking-wide
                  sm:text-[10px] md:text-[13px]
                "
              >
                {{ item.name }}
              </span>

              <!-- INDICADOR ATIVO -->
              <span
                v-if="item.path === '/' ? isExactActive : isActive"
                class="
                  absolute left-1/2 top-0
                  h-[3px] w-7 -translate-x-1/2
                  rounded-b-full bg-[#dc86b8]
                  shadow-[0_0_10px_rgba(220,134,184,0.4)]
                  md:left-auto md:right-[-1px]
                  md:top-1/2 md:h-6 md:w-[3px]
                  md:-translate-y-1/2 md:translate-x-0
                  md:rounded-full
                "
              ></span>
            </div>
          </router-link>
        </li>

        <!-- SAIR - MOBILE -->
        <li class="min-w-0 flex-1 md:hidden">
          <button
            type="button"
            :disabled="loggingOut"
            @click="handleLogout"
            class="
              group flex h-[62px] w-full flex-col
              items-center justify-center gap-1
              rounded-xl border border-transparent
              px-1 py-2 text-[#aaa0aa]
              transition-all duration-300
              hover:bg-rose-400/[0.08]
              hover:text-rose-300
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <span
              class="
                flex h-5 w-5 shrink-0 items-center justify-center
                transition-all duration-300
                group-hover:text-rose-300
              "
            >
              <svg
                class="h-[19px] w-[19px]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="M16 17l5-5-5-5" />
                <path d="M21 12H9" />
              </svg>
            </span>

            <span class="max-w-full truncate text-[9px] font-medium tracking-wide sm:text-[10px]">
              {{ loggingOut ? 'Saindo...' : 'Sair' }}
            </span>
          </button>
        </li>
      </ul>
    </nav>

    <!-- RODAPÉ DESKTOP -->
    <div class="mt-auto hidden md:block">

      <!-- BOTÃO SAIR -->
      <button
        type="button"
        :disabled="loggingOut"
        @click="handleLogout"
        class="
          mb-5 flex h-11 w-full items-center gap-3
          rounded-lg border border-transparent
          px-3 text-sm font-medium text-[#c49aaa]
          transition-all duration-300
          hover:border-rose-300/[0.08]
          hover:bg-rose-400/[0.08]
          hover:text-rose-300
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >
        <svg
          class="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>

        <span>
          {{ loggingOut ? 'Encerrando sessão...' : 'Sair da conta' }}
        </span>
      </button>

      <!-- DIVISÓRIA -->
      <div class="mb-4 h-px bg-white/[0.07]"></div>

      <!-- INFORMAÇÃO DO SISTEMA -->
      <div class="flex items-center gap-2 px-2.5 pt-3">
        <span
          class="
            h-1.5 w-1.5 rounded-full bg-[#d982b5]
            shadow-[0_0_8px_rgba(217,130,181,0.5)]
          "
        ></span>

        <span class="text-[9px] tracking-wide text-[#756a75]">
          Studio S · Painel de gestão
        </span>
      </div>
    </div>
  </aside>
</template>
