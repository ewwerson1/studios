<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import HomeHeader from '../components/home/HomeHeader.vue'
import HomeMetricCard from '../components/home/HomeMetricCard.vue'
import HomeTodayAppointments from '../components/home/HomeTodayAppointments.vue'
import HomeQuickActions from '../components/home/HomeQuickActions.vue'
import HomeProcedurePerformance from '../components/home/HomeProcedurePerformance.vue'
import HomeRevenueSummary from '../components/home/HomeRevenueSummary.vue'

import { buildHomeDashboard, formatCurrency } from '../utils/homeDashboard'

const now = ref(new Date())
const dashboard = ref(buildHomeDashboard(now.value))
let refreshTimer = null

const greeting = computed(() => dashboard.value.greeting)

function refreshDashboard() {
  now.value = new Date()
  dashboard.value = buildHomeDashboard(now.value)
}

function handleStorage(event) {
  if (!event?.key || [
    'agenda_rosa_v1',
    'studio_s_clients_v1',
    'studio_s_profile_demo_v1',
  ].includes(event.key)) {
    refreshDashboard()
  }
}

onMounted(() => {
  refreshDashboard()
  window.addEventListener('focus', refreshDashboard)
  window.addEventListener('storage', handleStorage)
  refreshTimer = window.setInterval(refreshDashboard, 60_000)
})

onBeforeUnmount(() => {
  window.removeEventListener('focus', refreshDashboard)
  window.removeEventListener('storage', handleStorage)
  if (refreshTimer) window.clearInterval(refreshTimer)
})
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <!-- Luzes discretas do fundo -->
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-[18%] h-[30rem] w-[30rem] rounded-full bg-fuchsia-700/[0.075] blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[32%] h-[28rem] w-[28rem] rounded-full bg-violet-700/[0.07] blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[30rem] w-[30rem] rounded-full bg-rose-700/[0.055] blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6 lg:gap-7">
      <HomeHeader
        :greeting="greeting"
        :owner-name="dashboard.ownerName"
        :today-label="dashboard.todayLabel"
      />

      <!-- Indicadores principais -->
      <section class="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <HomeMetricCard
          title="Atendimentos hoje"
          :value="dashboard.metrics.todayCount"
          description="Agendamentos previstos para hoje"
          icon="calendar"
          tone="pink"
        />
        <HomeMetricCard
          title="Agenda da semana"
          :value="dashboard.metrics.weekCount"
          description="Atendimentos de segunda a domingo"
          icon="clock"
          tone="violet"
        />
        <HomeMetricCard
          title="Clientes cadastradas"
          :value="dashboard.metrics.clientsCount"
          description="Pessoas na base de clientes"
          icon="users"
          tone="green"
        />
        <HomeMetricCard
          title="Saldo a receber"
          :value="formatCurrency(dashboard.metrics.receivable)"
          description="Saldo dos atendimentos não cancelados"
          icon="wallet"
          tone="amber"
        />
      </section>

      <!-- Agenda e atalhos -->
      <section class="grid min-w-0 grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,.8fr)]">
        <HomeTodayAppointments
          :appointments="dashboard.todayAppointments"
          :format-currency="formatCurrency"
        />

        <div class="flex min-w-0 flex-col gap-5">
          <HomeQuickActions />
          <HomeProcedurePerformance
            :procedures="dashboard.procedures"
            :format-currency="formatCurrency"
          />
        </div>
      </section>

      <!-- Resumo financeiro -->
      <HomeRevenueSummary
        :received-today="dashboard.metrics.receivedToday"
        :received-month="dashboard.metrics.receivedMonth"
        :receivable="dashboard.metrics.receivable"
        :expected-month="dashboard.metrics.expectedMonth"
        :format-currency="formatCurrency"
      />

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> PAINEL DE GESTÃO</span>
        <span class="normal-case tracking-normal text-zinc-600">Indicadores calculados com os dados registrados neste navegador.</span>
      </footer>
    </div>
  </main>
</template>
