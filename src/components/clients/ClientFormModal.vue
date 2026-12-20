<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ANAMNESIS_TYPES, emptyAnamnesisAnswers } from '../../utils/clientAnamnesis'
import ClientAnamnesisForm from './ClientAnamnesisForm.vue'
import ClientAnamnesisPreview from './ClientAnamnesisPreview.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  client: { type: Object, default: null },
  saving: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'save'])

const emptyClientForm = () => ({
  nome: '',
  telefone: '',
  email: '',
  nascimento: '',
  cpf: '',
  endereco: '',
  contatoEmergencia: '',
  observacoes: '',
})

const form = reactive(emptyClientForm())
const selectedSheets = ref([])
const activeSheet = ref('')
const sheetAnswers = reactive(emptyAnamnesisAnswers())
const error = ref('')
const isEditing = computed(() => Boolean(props.client?.id))
const activeSchema = computed(() => ANAMNESIS_TYPES.find((type) => type.id === activeSheet.value) || null)
const activeAnswers = computed(() => activeSheet.value ? sheetAnswers[activeSheet.value] : {})

function resetForm() {
  error.value = ''
  Object.assign(form, emptyClientForm())
  Object.assign(sheetAnswers, emptyAnamnesisAnswers())
  selectedSheets.value = []
  activeSheet.value = ''

  if (!props.client) return

  Object.assign(form, {
    nome: props.client.nome || '',
    telefone: props.client.telefone || '',
    email: props.client.email || '',
    nascimento: props.client.nascimento || '',
    cpf: props.client.cpf || '',
    endereco: props.client.endereco || '',
    contatoEmergencia: props.client.contatoEmergencia || '',
    observacoes: props.client.observacoes || '',
  })

  const savedSheets = props.client.anamnese || {}
  selectedSheets.value = ANAMNESIS_TYPES
    .filter((type) => savedSheets[type.id])
    .map((type) => type.id)

  for (const type of ANAMNESIS_TYPES) {
    if (savedSheets[type.id]?.answers) {
      sheetAnswers[type.id] = { ...sheetAnswers[type.id], ...savedSheets[type.id].answers }
    }
  }

  activeSheet.value = selectedSheets.value[0] || ''
}

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm()
})

function toggleSheet(typeId) {
  const selected = new Set(selectedSheets.value)

  if (selected.has(typeId)) {
    selected.delete(typeId)
    selectedSheets.value = [...selected]
    if (activeSheet.value === typeId) activeSheet.value = selectedSheets.value[0] || ''
    return
  }

  selected.add(typeId)
  selectedSheets.value = ANAMNESIS_TYPES.filter((type) => selected.has(type.id)).map((type) => type.id)
  activeSheet.value = typeId
}

function selectSheet(typeId) {
  if (selectedSheets.value.includes(typeId)) activeSheet.value = typeId
}

function save() {
  error.value = ''

  if (!form.nome.trim()) {
    error.value = 'Informe o nome completo da cliente.'
    return
  }

  if (!form.telefone.trim() && !form.email.trim()) {
    error.value = 'Informe pelo menos um contato: telefone ou e-mail.'
    return
  }

  if (selectedSheets.value.length === 0) {
    error.value = 'Selecione pelo menos uma ficha de anamnese para este cadastro.'
    return
  }

  const now = new Date().toISOString()
  const anamnese = {}

  for (const typeId of selectedSheets.value) {
    // Recupera os dados anteriores da ficha, caso seja uma edição.
    const previous = props.client?.anamnese?.[typeId] || {}

    const confirmed = Boolean(sheetAnswers[typeId]?.consentimento)

    anamnese[typeId] = {
      typeId,
      answers: { ...sheetAnswers[typeId] },
      createdAt: previous.createdAt || now,
      updatedAt: now,
      consentimento: confirmed,
      consentimentoAt: confirmed
        ? previous.consentimentoAt || now
        : null,
    }
  }

  emit('save', {
    ...form,
    nome: form.nome.trim(),
    telefone: form.telefone.trim(),
    email: form.email.trim().toLowerCase(),
    cpf: form.cpf.trim(),
    endereco: form.endereco.trim(),
    contatoEmergencia: form.contatoEmergencia.trim(),
    observacoes: form.observacoes.trim(),
    anamnese,
  })

  const missingConsent = selectedSheets.value.find(
    (typeId) => sheetAnswers[typeId]?.consentimento !== true,
  )

  if (missingConsent) {
    error.value = 'Confirme a autorização da cliente em todas as fichas selecionadas.'
    return
  }
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6" @click.self="emit('close')">
    <section class="flex max-h-[94vh] w-full max-w-[1180px] flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#17111a] shadow-[0_30px_100px_rgba(0,0,0,0.55)]">
      <header class="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-7 sm:py-5">
        <div>
          <p class="text-[9px] font-bold tracking-[0.2em] text-[#d28bb4]">CADASTRO E ANAMNESE</p>
          <h2 class="mt-1 text-xl font-semibold tracking-tight text-zinc-100">{{ isEditing ? 'Editar cliente' : 'Cadastrar cliente' }}</h2>
          <p class="mt-1 text-[11px] text-zinc-500">Dados de contato e fichas individuais de atendimento.</p>
        </div>
        <button type="button" class="rounded-lg p-2 text-zinc-500 transition hover:bg-white/[0.06] hover:text-white" aria-label="Fechar" @click="emit('close')">✕</button>
      </header>

      <div class="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
        <section>
          <div class="mb-3 flex items-center gap-2">
            <span class="flex h-6 w-6 items-center justify-center rounded-lg bg-[#d982b5]/10 text-[10px] font-bold text-[#eab6d3]">01</span>
            <h3 class="text-xs font-semibold text-zinc-200">Informações da cliente</h3>
          </div>

          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <label class="sm:col-span-2 xl:col-span-1">
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Nome completo <b class="text-[#e49ac4]">*</b></span>
              <input v-model="form.nome" type="text" maxlength="120" autocomplete="name" placeholder="Nome da cliente" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label>
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Telefone / WhatsApp</span>
              <input v-model="form.telefone" type="tel" maxlength="24" autocomplete="tel" placeholder="(00) 00000-0000" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label>
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">E-mail</span>
              <input v-model="form.email" type="email" maxlength="120" autocomplete="email" placeholder="cliente@email.com" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label>
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Data de nascimento</span>
              <input v-model="form.nascimento" type="date" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-300 outline-none transition focus:border-[#d982b5]/40" />
            </label>
            <label>
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">CPF (opcional)</span>
              <input v-model="form.cpf" type="text" maxlength="20" placeholder="000.000.000-00" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label>
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Contato de emergência</span>
              <input v-model="form.contatoEmergencia" type="text" maxlength="120" placeholder="Nome e telefone" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label class="sm:col-span-2 xl:col-span-3">
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Endereço</span>
              <input v-model="form.endereco" type="text" maxlength="220" autocomplete="street-address" placeholder="Rua, número, bairro e cidade" class="w-full rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40" />
            </label>
            <label class="sm:col-span-2 xl:col-span-3">
              <span class="mb-1.5 block text-[10px] font-medium text-zinc-400">Observações gerais do cadastro</span>
              <textarea v-model="form.observacoes" rows="2" maxlength="1000" placeholder="Preferências, histórico de relacionamento ou observações administrativas..." class="w-full resize-y rounded-xl border border-white/[0.08] bg-[#100b13] px-3.5 py-3 text-xs leading-relaxed text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40"></textarea>
            </label>
          </div>
        </section>

        <div class="h-px bg-white/[0.07]"></div>

        <section>
          <div class="mb-4 flex items-start gap-2">
            <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#d982b5]/10 text-[10px] font-bold text-[#eab6d3]">02</span>
            <div>
              <h3 class="text-xs font-semibold text-zinc-200">Fichas de anamnese</h3>
              <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">Escolha uma, duas ou as três fichas que serão utilizadas com esta cliente.</p>
            </div>
          </div>

          <div class="grid gap-2 md:grid-cols-3">
            <button v-for="type in ANAMNESIS_TYPES" :key="type.id" type="button" class="rounded-xl border p-3 text-left transition" :class="selectedSheets.includes(type.id) ? 'border-[#d982b5]/35 bg-[#d982b5]/[0.09]' : 'border-white/[0.07] bg-white/[0.02] hover:border-white/[0.14]'" @click="toggleSheet(type.id)">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold" :class="selectedSheets.includes(type.id) ? 'text-[#f0c5df]' : 'text-zinc-300'">{{ type.title }}</span>
                <span class="flex h-4 w-4 items-center justify-center rounded border text-[10px]" :class="selectedSheets.includes(type.id) ? 'border-[#d982b5] bg-[#c875a5] text-white' : 'border-zinc-600 text-transparent'">✓</span>
              </div>
              <p class="mt-2 text-[9px] leading-relaxed text-zinc-500">{{ type.description }}</p>
            </button>
          </div>

          <div v-if="selectedSheets.length" class="mt-5">
            <div class="mb-3 flex flex-wrap gap-2">
              <button v-for="type in ANAMNESIS_TYPES.filter((item) => selectedSheets.includes(item.id))" :key="type.id" type="button" class="rounded-lg border px-3 py-2 text-[10px] font-semibold transition" :class="activeSheet === type.id ? 'border-[#d982b5]/30 bg-[#d982b5]/10 text-[#f0c5df]' : 'border-white/[0.07] bg-white/[0.02] text-zinc-500 hover:text-zinc-200'" @click="selectSheet(type.id)">{{ type.title }}</button>
            </div>

            <div v-if="activeSchema" class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(330px,0.9fr)]">
              <div>
                <div class="mb-3">
                  <p class="text-[10px] font-bold tracking-[0.14em] text-[#d28bb4]">PREENCHIMENTO</p>
                  <h4 class="mt-1 text-sm font-semibold text-zinc-200">{{ activeSchema.title }}</h4>
                  <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">Preencha as respostas conforme as informações relatadas pela cliente.</p>
                </div>
                <ClientAnamnesisForm :schema="activeSchema" v-model="sheetAnswers[activeSheet]" />
              </div>

              <div class="xl:sticky xl:top-0">
                <div class="mb-3 flex items-center justify-between">
                  <div>
                    <p class="text-[10px] font-bold tracking-[0.14em] text-[#d28bb4]">VISUALIZAÇÃO AO VIVO</p>
                    <p class="mt-1 text-[10px] text-zinc-500">A ficha muda conforme você preenche.</p>
                  </div>
                  <span class="rounded-full border border-emerald-300/15 bg-emerald-300/[0.05] px-2 py-1 text-[9px] text-emerald-200">Prévia</span>
                </div>
                <ClientAnamnesisPreview :schema="activeSchema" :answers="activeAnswers" :client-name="form.nome" />
              </div>
            </div>
          </div>

          <div v-else class="mt-4 rounded-xl border border-dashed border-white/[0.10] px-4 py-6 text-center">
            <p class="text-xs font-medium text-zinc-300">Selecione pelo menos uma ficha</p>
            <p class="mt-1 text-[10px] text-zinc-500">Você poderá preencher somente as fichas relacionadas aos serviços que a cliente realiza.</p>
          </div>
        </section>

        <div class="rounded-xl border border-amber-200/10 bg-amber-200/[0.035] px-4 py-3">
          <p class="text-[10px] leading-relaxed text-amber-100/65"><b class="text-amber-100/85">Privacidade:</b> as fichas podem conter informações de saúde. Registre apenas o necessário, com ciência da cliente. Nesta versão demonstrativa, os dados ficam no navegador e não possuem proteção de banco de dados ou controle de acesso por servidor.</p>
        </div>

        <p v-if="error" role="alert" class="rounded-xl border border-rose-300/15 bg-rose-300/[0.06] px-3.5 py-3 text-xs text-rose-200">{{ error }}</p>
      </div>

      <footer class="flex flex-col-reverse gap-2 border-t border-white/[0.07] bg-[#140e16] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
        <button type="button" class="rounded-xl border border-white/[0.08] px-5 py-3 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.04] hover:text-white" @click="emit('close')">Cancelar</button>
       <button
          type="button"
          :disabled="saving"
          class="rounded-xl bg-gradient-to-r from-[#a94e83] to-[#c875a5] px-6 py-3 text-xs font-semibold text-white shadow-lg shadow-[#a94e83]/10 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          @click="save"
        >
          {{ saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Cadastrar cliente' }}
        </button>
      </footer>
    </section>
  </div>
</template>
