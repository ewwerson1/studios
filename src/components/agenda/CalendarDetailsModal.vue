<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  detalhe: { type: Object, default: null },
  status: { type: Object, required: true },
  fmtDataLonga: { type: Function, required: true },
  fmtHora: { type: Function, required: true },
  fmtMoeda: { type: Function, required: true },
})

const emit = defineEmits(['fechar', 'alterar-status', 'editar', 'remover', 'registrar-pagamento'])
const valorPagamento = ref('')
const formaPagamento = ref('pix')
const erroPagamento = ref('')

const saldo = computed(() => Math.max(0, Number(props.detalhe?.valorTotal || 0) - Number(props.detalhe?.valorPago || 0)))
const percentualPago = computed(() => {
  const total = Number(props.detalhe?.valorTotal || 0)
  if (!total) return 0
  return Math.min(100, (Number(props.detalhe?.valorPago || 0) / total) * 100)
})

watch(() => props.detalhe?.id, () => {
  valorPagamento.value = ''
  formaPagamento.value = 'pix'
  erroPagamento.value = ''
})

function mudarStatus(status) {
  emit('alterar-status', props.detalhe.id, status)
  emit('fechar')
}

function registrar() {
  const valor = Number(valorPagamento.value)
  if (!Number.isFinite(valor) || valor <= 0) {
    erroPagamento.value = 'Informe um valor válido para o recebimento.'
    return
  }
  if (valor > saldo.value) {
    erroPagamento.value = `O valor não pode ultrapassar o saldo de ${props.fmtMoeda(saldo.value)}.`
    return
  }

  emit('registrar-pagamento', props.detalhe.id, { valor, forma: formaPagamento.value })
  valorPagamento.value = ''
  erroPagamento.value = ''
}

function dataPagamento(data) {
  return new Date(data).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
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
      v-if="props.detalhe"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
      @click.self="emit('fechar')"
      @keydown.esc="emit('fechar')"
    >
      <section class="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#1d1522] p-5 shadow-[0_25px_100px_rgba(0,0,0,0.65)] sm:p-7" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div class="mb-5 flex items-center justify-between gap-3">
          <span class="text-[10px] font-bold tracking-[0.2em] text-pink-300/70">DETALHES DO ATENDIMENTO</span>
          <button class="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-zinc-400 transition hover:bg-white/10 hover:text-white" type="button" aria-label="Fechar" @click="emit('fechar')">×</button>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="grid h-14 w-14 place-items-center rounded-2xl border border-pink-300/15 bg-pink-400/10 text-xl font-semibold text-pink-200">
            {{ (props.detalhe.cliente || '?').charAt(0).toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1">
            <h3 id="detail-title" class="truncate text-xl font-semibold text-white">{{ props.detalhe.cliente }}</h3>
            <p class="mt-1 text-xs text-zinc-500">{{ (props.detalhe.procedimentos || []).length }} procedimento(s) selecionado(s)</p>
          </div>
          <span class="rounded-full px-3 py-1.5 text-[10px] font-semibold ring-1 ring-inset" :class="props.status[props.detalhe.efetivo].classe">
            {{ props.status[props.detalhe.efetivo].label }}
          </span>
        </div>

        <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="rounded-xl border border-white/[0.07] bg-black/15 p-4">
            <span class="text-[9px] font-bold tracking-[0.18em] text-zinc-500">DATA</span>
            <strong class="mt-2 block text-sm font-medium capitalize text-zinc-200">{{ props.fmtDataLonga(props.detalhe.inicio) }}</strong>
          </div>
          <div class="rounded-xl border border-white/[0.07] bg-black/15 p-4">
            <span class="text-[9px] font-bold tracking-[0.18em] text-zinc-500">HORÁRIO</span>
            <strong class="mt-2 block text-sm font-medium text-zinc-200">{{ props.fmtHora(props.detalhe.inicio) }} — {{ props.fmtHora(props.detalhe.fim) }}</strong>
            <span class="mt-1 block text-[10px] text-zinc-500">{{ Math.max(0, Math.round((new Date(props.detalhe.fim) - new Date(props.detalhe.inicio)) / 60000)) }} minutos</span>
          </div>
        </div>

        <section class="mt-4 rounded-xl border border-white/[0.07] bg-black/15 p-4">
          <div class="mb-3 flex items-center justify-between gap-2">
            <h4 class="text-xs font-semibold text-zinc-200">Procedimentos do atendimento</h4>
            <span class="text-[10px] text-zinc-500">Valores registrados</span>
          </div>
          <div v-if="props.detalhe.procedimentos?.length" class="space-y-2">
            <div v-for="item in props.detalhe.procedimentos" :key="item.id" class="flex items-center justify-between gap-3 border-b border-white/[0.05] pb-2 last:border-0 last:pb-0">
              <div class="min-w-0">
                <p class="truncate text-xs font-medium text-zinc-200">{{ item.nome }}</p>
                <p class="mt-1 text-[10px] text-zinc-500">{{ item.duracao }} min · {{ item.categoria }}</p>
              </div>
              <strong class="shrink-0 text-xs font-semibold text-zinc-100">{{ props.fmtMoeda(item.preco) }}</strong>
            </div>
          </div>
          <p v-else class="text-xs text-zinc-500">Não há procedimentos detalhados neste registro.</p>
        </section>

        <section class="mt-4 rounded-xl border border-emerald-300/15 bg-emerald-400/[0.045] p-4">
          <div class="grid grid-cols-3 gap-3">
            <div>
              <span class="text-[9px] font-bold tracking-wider text-zinc-500">TOTAL</span>
              <strong class="mt-1 block text-sm font-semibold text-white">{{ props.fmtMoeda(props.detalhe.valorTotal) }}</strong>
            </div>
            <div>
              <span class="text-[9px] font-bold tracking-wider text-zinc-500">RECEBIDO</span>
              <strong class="mt-1 block text-sm font-semibold text-emerald-200">{{ props.fmtMoeda(props.detalhe.valorPago) }}</strong>
            </div>
            <div>
              <span class="text-[9px] font-bold tracking-wider text-zinc-500">A RECEBER</span>
              <strong class="mt-1 block text-sm font-semibold" :class="saldo > 0 ? 'text-amber-200' : 'text-emerald-200'">{{ props.fmtMoeda(saldo) }}</strong>
            </div>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <div class="h-full rounded-full bg-emerald-400 transition-all" :style="{ width: `${percentualPago}%` }"></div>
          </div>
          <p class="mt-2 text-[9px] text-zinc-500">{{ Math.round(percentualPago) }}% do atendimento recebido</p>
        </section>

        <section v-if="saldo > 0 && props.detalhe.status !== 'cancelado'" class="mt-4 rounded-xl border border-white/[0.07] bg-black/15 p-4">
          <h4 class="text-xs font-semibold text-zinc-200">Registrar recebimento</h4>
          <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <label class="flex flex-col gap-1.5">
              <span class="text-[10px] text-zinc-500">Valor recebido</span>
              <input v-model.number="valorPagamento" type="number" min="0.01" :max="saldo" step="0.01" :placeholder="`Até ${saldo.toFixed(2)}`" class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none focus:border-emerald-400/50" />
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="text-[10px] text-zinc-500">Forma de pagamento</span>
              <select v-model="formaPagamento" class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-emerald-400/50">
                <option value="pix">Pix</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="debito">Cartão de débito</option>
                <option value="credito">Cartão de crédito</option>
                <option value="transferencia">Transferência</option>
                <option value="outro">Outro</option>
              </select>
            </label>
            <button type="button" class="h-10 self-end rounded-lg bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25" @click="registrar">Registrar</button>
          </div>
          <p v-if="erroPagamento" class="mt-2 text-[10px] text-rose-300">{{ erroPagamento }}</p>
        </section>

        <section v-if="props.detalhe.pagamentos?.length" class="mt-4 rounded-xl border border-white/[0.07] bg-black/15 p-4">
          <h4 class="mb-3 text-xs font-semibold text-zinc-200">Histórico de recebimentos</h4>
          <div class="space-y-2">
            <div v-for="pagamento in props.detalhe.pagamentos" :key="pagamento.id" class="flex items-center justify-between gap-3 text-[10px]">
              <div>
                <p class="font-medium capitalize text-zinc-300">{{ pagamento.forma }}</p>
                <p class="mt-0.5 text-zinc-600">{{ dataPagamento(pagamento.data) }}</p>
              </div>
              <strong class="text-emerald-200">{{ props.fmtMoeda(pagamento.valor) }}</strong>
            </div>
          </div>
        </section>

        <div v-if="props.detalhe.obs" class="mt-4 rounded-xl border border-white/[0.07] bg-black/15 p-4">
          <span class="text-[9px] font-bold tracking-[0.18em] text-zinc-500">OBSERVAÇÕES</span>
          <p class="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">{{ props.detalhe.obs }}</p>
        </div>

        <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-5">
          <button v-if="!['concluido', 'cancelado'].includes(props.detalhe.status)" class="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/20" type="button" @click="mudarStatus('concluido')">Concluir</button>
          <button v-if="props.detalhe.status !== 'cancelado'" class="rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20" type="button" @click="mudarStatus('cancelado')">Cancelar</button>
          <button v-if="['concluido', 'cancelado'].includes(props.detalhe.status)" class="rounded-lg border border-pink-400/20 bg-pink-400/10 px-3 py-2 text-xs font-semibold text-pink-200 transition hover:bg-pink-400/20" type="button" @click="mudarStatus('agendado')">Reabrir</button>
          <span class="flex-1"></span>
          <button class="rounded-lg px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.07]" type="button" @click="emit('editar', props.detalhe)">Editar</button>
          <button class="rounded-lg px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-400/10" type="button" @click="emit('remover', props.detalhe.id)">Excluir</button>
          <button class="rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10" type="button" @click="emit('fechar')">Fechar</button>
        </div>
      </section>
    </div>
  </Transition>
</template>
