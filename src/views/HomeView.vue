
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import HomeHeader from '../components/home/HomeHeader.vue'
import HomeMetricCard from '../components/home/HomeMetricCard.vue'
import HomeTodayAppointments from '../components/home/HomeTodayAppointments.vue'
import HomeQuickActions from '../components/home/HomeQuickActions.vue'
import HomeProcedurePerformance from '../components/home/HomeProcedurePerformance.vue'
import HomeRevenueSummary from '../components/home/HomeRevenueSummary.vue'

import dashboardService from '../services/dashboardService.js'

const now = ref(new Date())
const dashboard = ref(null)
const loading = ref(true)
const error = ref('')

let refreshTimer = null
let requestInProgress = false

const defaultMetrics = {
  todayCount: 0,
  weekCount: 0,
  clientsCount: 0,
  receivable: 0,
  receivedToday: 0,
  receivedMonth: 0,
  expectedMonth: 0,
}

const metrics = computed(() => ({
  ...defaultMetrics,
  ...(dashboard.value?.metrics || {}),
}))

const greeting = computed(() => {
  const hour = now.value.getHours()

  if (hour >= 5 && hour < 12) return 'Bom dia'
  if (hour >= 12 && hour < 18) return 'Boa tarde'

  return 'Boa noite'
})

const ownerName = computed(() => {
  return dashboard.value?.ownerName || 'Studio S'
})

const todayLabel = computed(() => {
  return now.value.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
})

const todayAppointments = computed(() => {
  return dashboard.value?.todayAppointments || []
})

const procedures = computed(() => {
  return dashboard.value?.procedures || []
})

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0)
}

async function refreshDashboard() {
  if (requestInProgress) return

  requestInProgress = true
  now.value = new Date()

  try {
    const data = await dashboardService.getSummary()

    dashboard.value = data
    error.value = ''
  } catch (exception) {
    console.error('Erro ao carregar Dashboard:', exception)

    error.value =
      exception.response?.data?.message ||
      'Não foi possível carregar os dados do Dashboard. Verifique sua conexão e tente novamente.'
  } finally {
    loading.value = false
    requestInProgress = false
  }
}

function handleFocus() {
  refreshDashboard()
}

onMounted(() => {
  refreshDashboard()

  window.addEventListener('focus', handleFocus)

  refreshTimer = window.setInterval(() => {
    refreshDashboard()
  }, 60_000)
})

onBeforeUnmount(() => {
  window.removeEventListener('focus', handleFocus)

  if (refreshTimer) {
    window.clearInterval(refreshTimer)
    refreshTimer = null
  }
})
</script>

<template>
  <main
    class="
      relative isolate min-h-screen overflow-hidden
      bg-[#100b13] px-4 py-6 text-zinc-100
      sm:px-6 lg:px-8 lg:py-9
    "
  >
    <!-- Luzes discretas do fundo -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        class="
          absolute -top-48 left-[18%]
          h-[30rem] w-[30rem] rounded-full
          bg-fuchsia-700/[0.075] blur-[130px]
        "
      ></div>

      <div
        class="
          absolute right-[-12rem] top-[32%]
          h-[28rem] w-[28rem] rounded-full
          bg-violet-700/[0.07] blur-[130px]
        "
      ></div>

      <div
        class="
          absolute bottom-[-18rem] left-[-10rem]
          h-[30rem] w-[30rem] rounded-full
          bg-rose-700/[0.055] blur-[140px]
        "
      ></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6 lg:gap-7">

      <!-- CABEÇALHO -->
      <HomeHeader
        :greeting="greeting"
        :owner-name="ownerName"
        :today-label="todayLabel"
      />

      <!-- ERRO DE CARREGAMENTO -->
      <div
        v-if="error"
        class="
          flex flex-col gap-3 rounded-xl
          border border-rose-300/15
          bg-rose-400/[0.055] p-4
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <div>
          <p class="text-xs font-semibold text-rose-200">
            Não foi possível atualizar o Dashboard
          </p>

          <p class="mt-1 text-[11px] text-rose-200/70">
            {{ error }}
          </p>
        </div>

        <button
          type="button"
          @click="refreshDashboard"
          :disabled="loading"
          class="
            w-fit rounded-lg border border-rose-300/15
            px-3 py-2 text-[10px] font-semibold
            text-rose-200 transition
            hover:bg-rose-300/[0.08]
            disabled:opacity-50
          "
        >
          Tentar novamente
        </button>
      </div>

      <!-- CARREGAMENTO -->
      <div
        v-if="loading && !dashboard"
        class="
          rounded-xl border border-white/[0.07]
          bg-[#19131d] px-5 py-8 text-center
        "
      >
        <p class="text-xs text-zinc-400">
          Carregando informações do Studio S...
        </p>
      </div>

      <!-- CONTEÚDO DO DASHBOARD -->
      <template v-else>

        <!-- INDICADORES PRINCIPAIS -->
        <section
          class="
            grid grid-cols-1 gap-3
            min-[420px]:grid-cols-2 xl:grid-cols-4
          "
        >
          <HomeMetricCard
            title="Atendimentos hoje"
            :value="metrics.todayCount"
            description="Agendamentos previstos para hoje"
            icon="calendar"
            tone="pink"
          />

          <HomeMetricCard
            title="Agenda da semana"
            :value="metrics.weekCount"
            description="Atendimentos de segunda a domingo"
            icon="clock"
            tone="violet"
          />

          <HomeMetricCard
            title="Clientes cadastradas"
            :value="metrics.clientsCount"
            description="Pessoas na base de clientes"
            icon="users"
            tone="green"
          />

          <HomeMetricCard
            title="Saldo a receber"
            :value="formatCurrency(metrics.receivable)"
            description="Atendimentos com pagamento pendente"
            icon="wallet"
            tone="amber"
          />
        </section>

        <!-- AGENDA E ATALHOS -->
        <section
          class="
            grid min-w-0 grid-cols-1 items-start gap-5
            2xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,.8fr)]
          "
        >
          <HomeTodayAppointments
            :appointments="todayAppointments"
            :format-currency="formatCurrency"
          />

          <div class="flex min-w-0 flex-col gap-5">
            <HomeQuickActions />

            <HomeProcedurePerformance
              :procedures="procedures"
              :format-currency="formatCurrency"
            />
          </div>
        </section>

        <!-- RESUMO FINANCEIRO -->
        <HomeRevenueSummary
          :received-today="metrics.receivedToday"
          :received-month="metrics.receivedMonth"
          :receivable="metrics.receivable"
          :expected-month="metrics.expectedMonth"
          :format-currency="formatCurrency"
        />

      </template>

      <!-- RODAPÉ -->
      <footer
        class="
          flex flex-col gap-2
          border-t border-white/[0.06] pt-4
          text-[9px] font-medium tracking-[0.13em]
          text-zinc-600
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <span>
          STUDIO S <b class="text-pink-400">•</b> PAINEL DE GESTÃO
        </span>

        <span
          class="
            normal-case tracking-normal text-zinc-600
          "
        >
          {{
            loading
              ? 'Atualizando informações...'
              : 'Indicadores conectados ao banco de dados.'
          }}
        </span>
      </footer>

    </div>
  </main>
</template>
