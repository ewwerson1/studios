
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ClientsHeader from '../components/clients/ClientsHeader.vue'
import ClientsList from '../components/clients/ClientsList.vue'
import ClientFormModal from '../components/clients/ClientFormModal.vue'
import ClientDetailsModal from '../components/clients/ClientDetailsModal.vue'
import ClientAnamnesisPrint from '../components/clients/ClientAnamnesisPrint.vue'

import { ANAMNESIS_TYPES } from '../utils/clientAnamnesis'
import clientService from '../services/clientService.js'

const clients = ref([])
const search = ref('')

const formOpen = ref(false)
const detailsOpen = ref(false)

const editingClient = ref(null)
const selectedClient = ref(null)
const printTarget = ref(null)

const loading = ref(true)
const saving = ref(false)
const pageError = ref('')

function getApiMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}

/* -------------------------------------------------------------------------- */
/* Conversão da API para o formato usado pelos componentes                   */
/* -------------------------------------------------------------------------- */

function normalizeApiClient(client) {
  const birthDate = client.birthDate
    ? new Date(client.birthDate).toISOString().slice(0, 10)
    : ''

  return {
    id: String(client._id || client.id),

    nome: client.name || '',
    telefone: client.phone || '',
    email: client.email || '',
    nascimento: birthDate,

    cpf: client.cpf || '',
    endereco: client.address || '',
    contatoEmergencia: client.emergencyContact || '',
    observacoes: client.notes || '',

    anamnese: client.anamnese || {},

    isActive: client.isActive !== false,
    createdAt: client.createdAt || null,
    updatedAt: client.updatedAt || null,
  }
}

/* -------------------------------------------------------------------------- */
/* Conversão do formulário para o formato exigido pelo backend                */
/* -------------------------------------------------------------------------- */

function toApiPayload(payload) {
  return {
    name: payload.nome.trim(),
    phone: payload.telefone.trim(),
    email: payload.email.trim().toLowerCase(),

    birthDate: payload.nascimento
      ? `${payload.nascimento}T12:00:00.000Z`
      : null,

    cpf: payload.cpf.trim(),
    address: payload.endereco.trim(),
    emergencyContact: payload.contatoEmergencia.trim(),

    notes: payload.observacoes.trim(),

    anamnese: payload.anamnese || {},

    isActive: editingClient.value?.isActive ?? true,
  }
}

/* -------------------------------------------------------------------------- */
/* Carregamento                                                               */
/* -------------------------------------------------------------------------- */

async function loadClients() {
  loading.value = true
  pageError.value = ''

  try {
    const response = await clientService.getAll({
      includeInactive: 'true',
    })

    const records = response?.data?.clients || []

    clients.value = records.map(normalizeApiClient)
  } catch (error) {
    console.error('Erro ao carregar clientes:', error)

    pageError.value = getApiMessage(
      error,
      'Não foi possível carregar os clientes.',
    )
  } finally {
    loading.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Pesquisa e indicadores                                                     */
/* -------------------------------------------------------------------------- */

const filteredClients = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('pt-BR')

  return [...clients.value]
    .filter((client) => {
      if (!term) return true

      return [
        client.nome,
        client.telefone,
        client.email,
        client.cpf,
      ].some((value) =>
        String(value || '').toLocaleLowerCase('pt-BR').includes(term),
      )
    })
    .sort((a, b) =>
      String(a.nome).localeCompare(String(b.nome), 'pt-BR'),
    )
})

const activeClients = computed(() =>
  clients.value.filter((client) => client.isActive),
)

const totalSheets = computed(() =>
  clients.value.reduce(
    (total, client) =>
      total + Object.keys(client.anamnese || {}).length,
    0,
  ),
)

const recentClients = computed(() => {
  const now = new Date()

  return clients.value.filter((client) => {
    if (!client.createdAt) return false

    const created = new Date(client.createdAt)

    return (
      created.getMonth() === now.getMonth() &&
      created.getFullYear() === now.getFullYear()
    )
  }).length
})

/* -------------------------------------------------------------------------- */
/* Modal de cadastro e edição                                                  */
/* -------------------------------------------------------------------------- */

function openCreate() {
  editingClient.value = null
  formOpen.value = true
}

function openEdit(client) {
  detailsOpen.value = false
  selectedClient.value = null
  editingClient.value = client
  formOpen.value = true
}

function viewClient(client) {
  selectedClient.value = client
  detailsOpen.value = true
}

function closeForm() {
  formOpen.value = false
  editingClient.value = null
}

async function saveClient(payload) {
  if (saving.value) return

  saving.value = true
  pageError.value = ''

  try {
    const apiPayload = toApiPayload(payload)

    if (editingClient.value?.id) {
      await clientService.update(
        editingClient.value.id,
        apiPayload,
      )
    } else {
      await clientService.create(apiPayload)
    }

    await loadClients()

    closeForm()
  } catch (error) {
    console.error('Erro ao salvar cliente:', error)

    pageError.value = getApiMessage(
      error,
      'Não foi possível salvar o cadastro da cliente.',
    )
  } finally {
    saving.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Exclusão                                                                    */
/* -------------------------------------------------------------------------- */

async function deleteClient(client) {
  const confirmed = window.confirm(
    `Deseja excluir o cadastro de ${client.nome}? Esta ação é permanente e também removerá suas fichas de anamnese.`,
  )

  if (!confirmed) return

  pageError.value = ''

  try {
    await clientService.delete(client.id)

    clients.value = clients.value.filter(
      (item) => item.id !== client.id,
    )

    if (selectedClient.value?.id === client.id) {
      selectedClient.value = null
      detailsOpen.value = false
    }
  } catch (error) {
    console.error('Erro ao excluir cliente:', error)

    const status = error.response?.status

    if (status === 409) {
      pageError.value =
        'Esta cliente possui agendamentos vinculados. Inative o cadastro em vez de excluí-lo.'
    } else {
      pageError.value = getApiMessage(
        error,
        'Não foi possível excluir a cliente.',
      )
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Ativar e inativar cadastro                                                  */
/* -------------------------------------------------------------------------- */

async function toggleClientActive(client) {
  const nextStatus = !client.isActive

  const action = nextStatus ? 'reativar' : 'inativar'

  const confirmed = window.confirm(
    `Deseja ${action} o cadastro de ${client.nome}?`,
  )

  if (!confirmed) return

  pageError.value = ''

  try {
    await clientService.update(client.id, {
      isActive: nextStatus,
    })

    await loadClients()
  } catch (error) {
    console.error('Erro ao alterar situação da cliente:', error)

    pageError.value = getApiMessage(
      error,
      'Não foi possível alterar a situação da cliente.',
    )
  }
}

/* -------------------------------------------------------------------------- */
/* Impressão das fichas                                                        */
/* -------------------------------------------------------------------------- */

function printSheet(sheetId) {
  if (
    !selectedClient.value ||
    !ANAMNESIS_TYPES.some((type) => type.id === sheetId)
  ) {
    return
  }

  printTarget.value = {
    client: selectedClient.value,
    sheetId,
  }

  detailsOpen.value = false
}

watch(printTarget, async (target) => {
  if (!target) return

  await nextTick()

  window.setTimeout(() => {
    window.print()
  }, 120)
})

function clearPrintTarget() {
  printTarget.value = null
}

/* -------------------------------------------------------------------------- */
/* Inicialização                                                               */
/* -------------------------------------------------------------------------- */

onMounted(() => {
  loadClients()
  window.addEventListener('afterprint', clearPrintTarget)
})

onBeforeUnmount(() => {
  window.removeEventListener('afterprint', clearPrintTarget)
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
    <!-- Fundo -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div
        class="
          absolute -top-48 left-1/4 h-[34rem] w-[34rem]
          rounded-full bg-fuchsia-700/10 blur-[130px]
        "
      ></div>

      <div
        class="
          absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem]
          rounded-full bg-violet-700/10 blur-[130px]
        "
      ></div>

      <div
        class="
          absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem]
          rounded-full bg-rose-700/10 blur-[140px]
        "
      ></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6">

      <ClientsHeader
        v-model="search"
        :total="clients.length"
        @create="openCreate"
      />

      <!-- Erro -->
      <div
        v-if="pageError"
        class="
          flex flex-col gap-3 rounded-xl
          border border-rose-300/15
          bg-rose-300/[0.05] p-4
          sm:flex-row sm:items-center sm:justify-between
        "
        role="alert"
      >
        <p class="text-xs leading-relaxed text-rose-200">
          {{ pageError }}
        </p>

        <button
          type="button"
          class="
            w-fit shrink-0 rounded-lg
            border border-rose-300/20 px-3 py-2
            text-[10px] font-semibold text-rose-200
            transition hover:bg-rose-300/10
          "
          @click="loadClients"
        >
          Tentar novamente
        </button>
      </div>

      <!-- Indicadores -->
      <section class="grid gap-3 sm:grid-cols-3">
        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">
            Clientes cadastradas
          </p>

          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">
              {{ clients.length }}
            </strong>

            <span class="text-lg text-[#d982b5]">♙</span>
          </div>

          <p class="mt-1 text-[10px] text-zinc-600">
            {{ activeClients.length }} cadastros ativos
          </p>
        </article>

        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">
            Fichas registradas
          </p>

          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">
              {{ totalSheets }}
            </strong>

            <span class="text-lg text-[#d982b5]">▤</span>
          </div>

          <p class="mt-1 text-[10px] text-zinc-600">
            Spa, depilação e manicure/pedicure
          </p>
        </article>

        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">
            Novas neste mês
          </p>

          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">
              {{ recentClients }}
            </strong>

            <span class="text-lg text-[#d982b5]">↗</span>
          </div>

          <p class="mt-1 text-[10px] text-zinc-600">
            Cadastros realizados no mês atual
          </p>
        </article>
      </section>

      <!-- Carregamento -->
      <div
        v-if="loading"
        class="rounded-2xl border border-white/[0.07] bg-[#19121d]/70 px-5 py-12 text-center"
      >
        <p class="text-xs text-zinc-400">
          Carregando clientes cadastradas...
        </p>
      </div>

      <!-- Listagem -->
      <ClientsList
        v-else
        :clients="filteredClients"
        :search="search"
        @view="viewClient"
        @edit="openEdit"
        @delete="deleteClient"
        @toggle-active="toggleClientActive"
      />

      <footer
        class="
          flex flex-col gap-2 border-t border-white/[0.06]
          pt-4 text-[9px] font-medium tracking-[0.13em]
          text-zinc-600 sm:flex-row sm:items-center
          sm:justify-between
        "
      >
        <span>
          STUDIO S <b class="text-pink-400">•</b> CLIENTES E ANAMNESE
        </span>

        <span class="normal-case tracking-normal text-zinc-600">
          Dados sincronizados com o banco de dados.
        </span>
      </footer>

      <div class="rounded-xl border border-amber-200/[0.08] bg-amber-200/[0.025] px-4 py-3">
        <p class="text-[10px] leading-relaxed text-amber-100/55">
          <b class="text-amber-100/75">Privacidade:</b>
          as fichas de anamnese podem conter dados pessoais sensíveis.
          Registre apenas informações necessárias e mantenha os controles
          de acesso, proteção, retenção e consentimento adequados.
        </p>
      </div>
    </div>

    <!-- Cadastro e edição -->
    <ClientFormModal
      :open="formOpen"
      :client="editingClient"
      :saving="saving"
      @close="closeForm"
      @save="saveClient"
    />

    <!-- Detalhes -->
    <ClientDetailsModal
      :open="detailsOpen"
      :client="selectedClient"
      @close="detailsOpen = false"
      @edit="openEdit"
      @print="printSheet"
    />

    <!-- Impressão -->
    <ClientAnamnesisPrint
      v-if="printTarget"
      :client="printTarget.client"
      :sheet-id="printTarget.sheetId"
    />
  </main>
</template>
