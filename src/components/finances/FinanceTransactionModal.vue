<script setup>
import { reactive, ref, watch } from 'vue'

const props = defineProps({
  aberto: { type: Boolean, default: false },
  transaction: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  externalError: { type: String, default: '' },
})

const emit = defineEmits(['close', 'save'])

const emptyForm = () => ({
  type: 'saida',
  description: '',
  category: '',
  amount: '',
  date: toDateInput(new Date()),
  status: 'pago',
  paymentMethod: 'pix',
  notes: '',
})

const form = reactive(emptyForm())
const error = ref('')

function toDateInput(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function resetForm() {
  Object.assign(form, emptyForm())
  error.value = ''
}

function hydrateForm() {
  resetForm()
  if (!props.transaction) return

  Object.assign(form, {
    type: props.transaction.type || 'saida',
    description: props.transaction.description || '',
    category: props.transaction.category || '',
    amount: Number(props.transaction.amount) || '',
    date: toDateInput(props.transaction.date),
    status: props.transaction.status || 'pago',
    paymentMethod: props.transaction.paymentMethod || 'outro',
    notes: props.transaction.notes || '',
  })
}

watch(() => props.aberto, (open) => {
  if (open) hydrateForm()
})

watch(() => props.transaction, () => {
  if (props.aberto) hydrateForm()
})

function close() {
  if (props.saving) return
  emit('close')
}

function submit() {
  error.value = ''

  const amount = Number(form.amount)
  if (!form.description.trim() || form.description.trim().length < 2) {
    error.value = 'Informe uma descrição com pelo menos 2 caracteres.'
    return
  }
  if (!form.category.trim() || form.category.trim().length < 2) {
    error.value = 'Informe a categoria do lançamento.'
    return
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    error.value = 'Informe um valor maior que zero.'
    return
  }
  if (!form.date) {
    error.value = 'Informe a data do lançamento.'
    return
  }

  // Meio-dia local evita deslocamento de data ao converter para UTC.
  const date = new Date(`${form.date}T12:00:00`).toISOString()

  emit('save', {
    type: form.type,
    description: form.description.trim(),
    category: form.category.trim(),
    amount: Number(amount.toFixed(2)),
    date,
    status: form.status,
    paymentMethod: form.paymentMethod,
    notes: form.notes.trim(),
  })
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="aberto"
      class="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      @click.self="close"
      @keydown.esc="close"
    >
      <section class="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-[#1d1522] shadow-[0_25px_100px_rgba(0,0,0,0.65)]">
        <header class="flex items-start justify-between gap-3 border-b border-white/[0.08] p-5 sm:p-6">
          <div>
            <p class="text-[10px] font-bold tracking-[0.2em] text-pink-300/70">GESTÃO FINANCEIRA</p>
            <h2 class="mt-2 text-xl font-semibold text-white">{{ transaction ? 'Editar lançamento' : 'Novo lançamento' }}</h2>
            <p class="mt-1 text-xs leading-relaxed text-zinc-500">Registre uma entrada ou despesa no caixa do Studio S.</p>
          </div>
          <button type="button" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-zinc-400 transition hover:bg-white/10 hover:text-white" aria-label="Fechar" :disabled="saving" @click="close">×</button>
        </header>

        <form class="space-y-4 p-5 sm:p-6" @submit.prevent="submit">
          <div class="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.07] bg-black/15 p-1">
            <button
              type="button"
              class="rounded-lg px-3 py-2.5 text-xs font-semibold transition"
              :class="form.type === 'entrada' ? 'bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/20' : 'text-zinc-500 hover:text-zinc-200'"
              @click="form.type = 'entrada'"
            >Entrada</button>
            <button
              type="button"
              class="rounded-lg px-3 py-2.5 text-xs font-semibold transition"
              :class="form.type === 'saida' ? 'bg-rose-400/15 text-rose-200 ring-1 ring-rose-300/20' : 'text-zinc-500 hover:text-zinc-200'"
              @click="form.type = 'saida'"
            >Despesa / saída</button>
          </div>

          <label class="block">
            <span class="mb-2 block text-[10px] font-medium text-zinc-400">Descrição</span>
            <input v-model.trim="form.description" type="text" maxlength="180" required placeholder="Ex.: Compra de materiais, venda de produto..." class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/60" />
          </label>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="mb-2 block text-[10px] font-medium text-zinc-400">Categoria</span>
              <input v-model.trim="form.category" type="text" maxlength="80" required placeholder="Ex.: Materiais, Atendimentos..." class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/60" />
            </label>
            <label class="block">
              <span class="mb-2 block text-[10px] font-medium text-zinc-400">Valor (R$)</span>
              <input v-model.number="form.amount" type="number" min="0.01" step="0.01" required placeholder="0,00" class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/60" />
            </label>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="mb-2 block text-[10px] font-medium text-zinc-400">Data</span>
              <input v-model="form.date" type="date" required class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60" />
            </label>
            <label class="block">
              <span class="mb-2 block text-[10px] font-medium text-zinc-400">Situação</span>
              <select v-model="form.status" class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60">
                <option value="pago">Pago</option>
                <option value="pendente">Pendente</option>
              </select>
            </label>
          </div>

          <label class="block">
            <span class="mb-2 block text-[10px] font-medium text-zinc-400">Forma de pagamento</span>
            <select v-model="form.paymentMethod" class="h-11 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60">
              <option value="dinheiro">Dinheiro</option>
              <option value="pix">PIX</option>
              <option value="cartao_credito">Cartão de crédito</option>
              <option value="cartao_debito">Cartão de débito</option>
              <option value="transferencia">Transferência</option>
              <option value="outro">Outro / não informado</option>
            </select>
          </label>

          <label class="block">
            <span class="mb-2 block text-[10px] font-medium text-zinc-400">Observações (opcional)</span>
            <textarea v-model.trim="form.notes" rows="3" maxlength="1500" placeholder="Informações adicionais sobre o lançamento..." class="w-full resize-y rounded-lg border border-white/10 bg-[#120d16] px-3 py-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/60"></textarea>
          </label>

          <p v-if="error || externalError" role="alert" class="rounded-lg border border-rose-400/20 bg-rose-400/[0.07] p-3 text-[10px] leading-4 text-rose-200">
            {{ error || externalError }}
          </p>

          <div class="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button type="button" :disabled="saving" class="rounded-lg border border-white/10 px-4 py-3 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.05] disabled:opacity-40" @click="close">Cancelar</button>
            <button type="submit" :disabled="saving" class="rounded-lg bg-gradient-to-r from-pink-600 to-fuchsia-600 px-5 py-3 text-xs font-semibold text-white transition hover:from-pink-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50">
              {{ saving ? 'Salvando...' : transaction ? 'Salvar alterações' : 'Cadastrar lançamento' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </Transition>
</template>
