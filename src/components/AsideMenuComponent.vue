

<script setup>
import Calendar from './icons/CalendarIcon.vue'
import Home from './icons/HomeIcon.vue'
import Finances from './icons/FinancesIcon.vue'
import Profile from './icons/ProfileIcon.vue'
import Clients from './icons/ClientsIcon.vue'
const menuItems = [
  { name: 'Início', path: '/', icon: Home },
  { name: 'Agenda', path: '/agenda', icon: Calendar },
  { name: 'Financeiro', path: '/financeiro', icon: Finances },
  { name: 'Perifl', path: '/perfil', icon: Profile },
  { name: 'Clientes', path: '/clientes', icon: Clients },
]
</script>

<template>
  <aside
    class="flex h-screen w-[267px] min-w-[267px] flex-col border-r border-white/[0.055] bg-[#191319] px-5 py-7 text-[#eee8ee]"
  >
    <!-- Identidade -->
    <div class="mb-11 flex items-center gap-3 px-2">
      <div
        class="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e291be]/20 bg-gradient-to-br from-[#51253f] to-[#301827] shadow-lg shadow-[#cc5b9d]/10"
      >
        <span class="font-serif text-2xl italic text-[#f2c4df]">S</span>
      </div>

      <div>
        <h2 class="text-[13px] font-bold tracking-[2.3px] text-[#f4edf3]">
          STUDIO <span class="text-[#d982b5]">S</span>
        </h2>
        <p class="mt-1 text-[8px] tracking-[1.35px] text-[#8e808e]">
          GESTÃO DE ATENDIMENTOS
        </p>
      </div>
    </div>

    <!-- Navegação -->
    <nav class="flex flex-col gap-4">
      <span class="px-3 text-[9px] font-bold tracking-[1.8px] text-[#796c79]">
        MENU PRINCIPAL
      </span>

      <ul class="flex flex-col gap-1.5">
        <li v-for="item in menuItems" :key="item.path">
          <router-link
            :to="item.path"
            exact-active-class="!border-[#d585b6]/[0.12] !bg-gradient-to-r !from-[#ae4f89]/[0.19] !to-[#ae4f89]/[0.07] !text-[#f4c9e2]"
            class="group relative flex h-12 items-center gap-3 rounded-lg border border-transparent px-3 text-[#aaa0aa] transition-all duration-300 hover:translate-x-1 hover:bg-[#d37cb1]/[0.07] hover:text-[#f2d8e8]"
          >
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center opacity-80 transition-all duration-300 group-hover:opacity-100 group-[.router-link-active]:text-[#e99ac9]"
            >
              <component :is="item.icon" class="h-[19px] w-[19px]" />
            </span>

            <span class="text-[13px] font-medium tracking-wide">
              {{ item.name }}
            </span>

            <span
              class="absolute right-[-1px] top-3 h-6 w-[3px] rounded-full bg-[#dc86b8] opacity-0 shadow-[0_0_10px_rgba(220,134,184,0.35)] transition-opacity duration-300 group-[.router-link-active]:opacity-100"
            ></span>
          </router-link>
        </li>
      </ul>
    </nav>

    <!-- Rodapé -->
    <div class="mt-auto">
      <div class="mb-4 h-px bg-white/[0.07]"></div>

      <router-link
        to="/perfil"
        active-class="!bg-[#d37cb1]/[0.08] !text-[#f0c8df]"
        class="group flex items-center gap-3 rounded-lg px-2.5 py-3 text-[#b8adb8] transition-all duration-300 hover:bg-[#d37cb1]/[0.08] hover:text-[#f0c8df]"
      >
        <div
          class="flex h-[35px] w-[35px] items-center justify-center rounded-lg border border-white/[0.07] bg-[#30232f] text-[#d99abe] transition-colors group-hover:border-[#d99abe]/20"
        >
          <Profile class="h-5 w-5" />
        </div>

        <div class="flex flex-col gap-0.5">
          <span class="text-xs font-semibold">Meu perfil</span>
          <span class="text-[10px] text-[#827582]">
            Configurações da conta
          </span>
        </div>

        <span
          class="ml-auto text-sm text-[#8d788a] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        >
          ↗
        </span>
      </router-link>

      <!-- Status -->
      <div class="flex items-center gap-2 px-2.5 pt-5">
        <span
          class="h-1.5 w-1.5 rounded-full bg-[#d982b5] shadow-[0_0_8px_rgba(217,130,181,0.5)]"
        ></span>

        <span class="text-[9px] tracking-wide text-[#756a75]">
          Studio S · Painel de gestão
        </span>
      </div>
    </div>
  </aside>
</template>
