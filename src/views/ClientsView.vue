<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import ClientsHeader from '../components/clients/ClientsHeader.vue'
import ClientsList from '../components/clients/ClientsList.vue'
import ClientFormModal from '../components/clients/ClientFormModal.vue'
import ClientDetailsModal from '../components/clients/ClientDetailsModal.vue'
import ClientAnamnesisPrint from '../components/clients/ClientAnamnesisPrint.vue'
import { ANAMNESIS_TYPES } from '../utils/clientAnamnesis'
import { createClientId, loadClients, normalizeClient, saveClients } from '../utils/clientsStorage'

const clients = ref(loadClients())
const search = ref('')
const formOpen = ref(false)
const detailsOpen = ref(false)
const editingClient = ref(null)
const selectedClient = ref(null)
const printTarget = ref(null)

watch(clients, (value) => {
  const saved = saveClients(value)
  if (!saved) {
    console.warn('O armazenamento local não conseguiu guardar todos os dados dos clientes.')
  }
}, { deep: true })

const filteredClients = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('pt-BR')
  return [...clients.value]
    .filter((client) => {
      if (!term) return true
      return [client.nome, client.telefone, client.email, client.cpf]
        .some((value) => String(value || '').toLocaleLowerCase('pt-BR').includes(term))
    })
    .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
})

const totalSheets = computed(() => clients.value.reduce(
  (total, client) => total + Object.keys(client.anamnese || {}).length,
  0,
))

const recentClients = computed(() => {
  const now = new Date()
  return clients.value.filter((client) => {
    if (!client.createdAt) return false
    const created = new Date(client.createdAt)
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
  }).length
})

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

function saveClient(payload) {
  const now = new Date().toISOString()
  const existingIndex = clients.value.findIndex((item) => item.id === editingClient.value?.id)

  const record = normalizeClient({
    ...payload,
    id: existingIndex >= 0 ? clients.value[existingIndex].id : createClientId(),
    createdAt: existingIndex >= 0 ? clients.value[existingIndex].createdAt : now,
  })

  if (existingIndex >= 0) {
    clients.value.splice(existingIndex, 1, record)
  } else {
    clients.value.push(record)
  }

  closeForm()
}

function deleteClient(client) {
  const confirmed = window.confirm(`Deseja excluir o cadastro de ${client.nome}? Esta ação também excluirá as fichas de anamnese salvas neste navegador.`)
  if (!confirmed) return

  clients.value = clients.value.filter((item) => item.id !== client.id)
  if (selectedClient.value?.id === client.id) {
    selectedClient.value = null
    detailsOpen.value = false
  }
}

function printSheet(sheetId) {
  if (!selectedClient.value || !ANAMNESIS_TYPES.some((type) => type.id === sheetId)) return

  printTarget.value = {
    client: selectedClient.value,
    sheetId,
  }
  detailsOpen.value = false
}

watch(printTarget, async (target) => {
  if (!target) return
  await nextTick()
  window.setTimeout(() => window.print(), 120)
})

function clearPrintTarget() {
  printTarget.value = null
}

onMounted(() => {
  window.addEventListener('afterprint', clearPrintTarget)
})

onBeforeUnmount(() => {
  window.removeEventListener('afterprint', clearPrintTarget)
})
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-1/4 h-[34rem] w-[34rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem] rounded-full bg-violet-700/10 blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem] rounded-full bg-rose-700/10 blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
      <ClientsHeader v-model="search" :total="clients.length" @create="openCreate" />

      <section class="grid gap-3 sm:grid-cols-3">
        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">Clientes cadastradas</p>
          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">{{ clients.length }}</strong>
            <span class="text-lg text-[#d982b5]">♙</span>
          </div>
          <p class="mt-1 text-[10px] text-zinc-600">Base de relacionamento do Studio</p>
        </article>

        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">Fichas registradas</p>
          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">{{ totalSheets }}</strong>
            <span class="text-lg text-[#d982b5]">▤</span>
          </div>
          <p class="mt-1 text-[10px] text-zinc-600">Spa, depilação e manicure/pedicure</p>
        </article>

        <article class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 p-4">
          <p class="text-[9px] font-bold uppercase tracking-[0.16em] text-zinc-500">Novas neste mês</p>
          <div class="mt-2 flex items-end justify-between">
            <strong class="text-2xl font-semibold tracking-tight text-zinc-100">{{ recentClients }}</strong>
            <span class="text-lg text-[#d982b5]">↗</span>
          </div>
          <p class="mt-1 text-[10px] text-zinc-600">Cadastros realizados no mês atual</p>
        </article>
      </section>

      <ClientsList
        :clients="filteredClients"
        :search="search"
        @view="viewClient"
        @edit="openEdit"
        @delete="deleteClient"
      />

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> CLIENTES E ANAMNESE</span>
        <span class="normal-case tracking-normal text-zinc-600">Dados demonstrativos armazenados neste navegador.</span>
      </footer>

      <div class="rounded-xl border border-amber-200/[0.08] bg-amber-200/[0.025] px-4 py-3">
        <p class="text-[10px] leading-relaxed text-amber-100/55"><b class="text-amber-100/75">Atenção à privacidade:</b> as fichas de anamnese podem conter dados pessoais sensíveis. Esta versão usa armazenamento local para demonstração. Antes de utilizar com dados reais, integre uma API com autenticação, controle de acesso, registro de consentimento, política de retenção e medidas adequadas de segurança e proteção de dados.</p>
      </div>
    </div>

    <ClientFormModal
      :open="formOpen"
      :client="editingClient"
      @close="closeForm"
      @save="saveClient"
    />

    <ClientDetailsModal
      :open="detailsOpen"
      :client="selectedClient"
      @close="detailsOpen = false"
      @edit="openEdit"
      @print="printSheet"
    />

    <ClientAnamnesisPrint
      v-if="printTarget"
      :client="printTarget.client"
      :sheet-id="printTarget.sheetId"
    />
  </main>
</template>
