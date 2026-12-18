<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  agendamentos: { type: Array, default: () => [] },
  fmtMoeda: { type: Function, required: true },
  fmtDataCurta: { type: Function, required: true },
})

const emit = defineEmits(['abrir-agendamento'])
const periodo = ref('mes')
const hoje = new Date()

function pertenceAoMes(item) {
  const data = new Date(item.inicio)
  return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear()
}

const porPeriodo = computed(() => props.agendamentos.filter((item) => periodo.value === 'todos' || pertenceAoMes(item)))
const validos = computed(() => porPeriodo.value.filter((item) => item.status !== 'cancelado' && item.efetivo !== 'cancelado'))
const faturamentoPrevisto = computed(() => validos.value.reduce((total, item) => total + (Number(item.valorTotal) || 0), 0))
const recebido = computed(() => validos.value.reduce((total, item) => total + (Number(item.valorPago) || 0), 0))
const aReceber = computed(() => validos.value.reduce((total, item) => total + Math.max(0, (Number(item.valorTotal) || 0) - (Number(item.valorPago) || 0)), 0))
const quantidadeAtendimentos = computed(() => validos.value.length)
const percentualRecebido = computed(() => faturamentoPrevisto.value > 0 ? Math.min(100, (recebido.value / faturamentoPrevisto.value) * 100) : 0)

const porProcedimento = computed(() => {
  const mapa = new Map()
  validos.value.forEach((atendimento) => {
    ;(atendimento.procedimentos || []).forEach((procedimento) => {
      const nome = procedimento.nome || 'Procedimento sem nome'
      const atual = mapa.get(nome) || { nome, quantidade: 0, valor: 0 }
      atual.quantidade += 1
      atual.valor += Number(procedimento.preco) || 0
      mapa.set(nome, atual)
    })
  })
  return [...mapa.values()].sort((a, b) => b.valor - a.valor)
})

const maxProcedimento = computed(() => Math.max(1, ...porProcedimento.value.map((item) => item.valor)))

const porFormaPagamento = computed(() => {
  const mapa = new Map()
  validos.value.forEach((atendimento) => {
    ;(atendimento.pagamentos || []).forEach((pagamento) => {
      const forma = pagamento.forma || 'outro'
      mapa.set(forma, (mapa.get(forma) || 0) + (Number(pagamento.valor) || 0))
    })
  })
  return [...mapa.entries()].map(([forma, valor]) => ({ forma, valor })).sort((a, b) => b.valor - a.valor)
})

const maxForma = computed(() => Math.max(1, ...porFormaPagamento.value.map((item) => item.valor)))
const atendimentosRecentes = computed(() => [...porPeriodo.value].sort((a, b) => b.inicio.localeCompare(a.inicio)))

function rotuloForma(forma) {
  const nomes = { pix: 'Pix', dinheiro: 'Dinheiro', debito: 'Cartão de débito', credito: 'Cartão de crédito', transferencia: 'Transferência', outro: 'Outro' }
  return nomes[forma] || forma
}

function rotuloPagamento(item) {
  if (item.status === 'cancelado' || item.efetivo === 'cancelado') return 'Cancelado'
  if ((Number(item.valorPago) || 0) >= (Number(item.valorTotal) || 0)) return 'Pago'
  if ((Number(item.valorPago) || 0) > 0) return 'Parcial'
  return 'Pendente'
}

function classePagamento(item) {
  const rotulo = rotuloPagamento(item)
  if (rotulo === 'Pago') return 'bg-emerald-400/10 text-emerald-200 ring-emerald-300/20'
  if (rotulo === 'Parcial') return 'bg-amber-400/10 text-amber-200 ring-amber-300/20'
  if (rotulo === 'Cancelado') return 'bg-zinc-400/10 text-zinc-300 ring-zinc-300/20'
  return 'bg-rose-400/10 text-rose-200 ring-rose-300/20'
}
</script>

<template>
  <section class="space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="text-[10px] font-bold tracking-[0.22em] text-emerald-300/70">CONTROLE FINANCEIRO</p>
        <h2 class="mt-1 text-2xl font-semibold tracking-tight text-white">Financeiro<span class="text-emerald-300">.</span></h2>
        <p class="mt-1 text-xs text-zinc-500">Acompanhe valores dos serviços, recebimentos e saldos em aberto.</p>
      </div>
      <label class="flex items-center gap-2 self-start rounded-xl border border-white/[0.08] bg-[#19121d] px-3 py-2 sm:self-auto">
        <span class="text-[10px] text-zinc-500">Período</span>
        <select v-model="periodo" class="bg-transparent text-xs font-semibold text-zinc-200 outline-none [color-scheme:dark]">
          <option value="mes">Este mês</option>
          <option value="todos">Todo o período</option>
        </select>
      </label>
    </div>

    <div class="grid grid-cols-1 gap-3 min-[460px]:grid-cols-2 xl:grid-cols-4">
      <article class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 shadow-lg shadow-black/10">
        <p class="text-[10px] font-medium text-zinc-500">Faturamento previsto</p>
        <p class="mt-3 text-2xl font-semibold tracking-tight text-white">{{ props.fmtMoeda(faturamentoPrevisto) }}</p>
        <p class="mt-1 text-[10px] text-zinc-600">Serviços não cancelados</p>
      </article>
      <article class="rounded-2xl border border-emerald-300/15 bg-gradient-to-br from-emerald-400/[0.09] to-[#19121d] p-4 shadow-lg shadow-black/10">
        <p class="text-[10px] font-medium text-emerald-200/70">Total recebido</p>
        <p class="mt-3 text-2xl font-semibold tracking-tight text-emerald-200">{{ props.fmtMoeda(recebido) }}</p>
        <p class="mt-1 text-[10px] text-zinc-500">Pagamentos registrados</p>
      </article>
      <article class="rounded-2xl border border-amber-300/15 bg-gradient-to-br from-amber-400/[0.07] to-[#19121d] p-4 shadow-lg shadow-black/10">
        <p class="text-[10px] font-medium text-amber-100/70">A receber</p>
        <p class="mt-3 text-2xl font-semibold tracking-tight text-amber-100">{{ props.fmtMoeda(aReceber) }}</p>
        <p class="mt-1 text-[10px] text-zinc-500">Saldo em aberto</p>
      </article>
      <article class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 shadow-lg shadow-black/10">
        <p class="text-[10px] font-medium text-zinc-500">Atendimentos</p>
        <p class="mt-3 text-2xl font-semibold tracking-tight text-white">{{ quantidadeAtendimentos }}</p>
        <p class="mt-1 text-[10px] text-zinc-600">No período selecionado</p>
      </article>
    </div>

    <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <section class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 sm:p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-semibold text-white">Recebimentos</h3>
            <p class="mt-1 text-[10px] text-zinc-500">Progresso do faturamento previsto</p>
          </div>
          <strong class="text-sm font-semibold text-emerald-200">{{ Math.round(percentualRecebido) }}%</strong>
        </div>
        <div class="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.07]">
          <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all" :style="{ width: `${percentualRecebido}%` }"></div>
        </div>
        <div class="mt-2 flex items-center justify-between text-[10px] text-zinc-500">
          <span>Recebido: {{ props.fmtMoeda(recebido) }}</span>
          <span>Previsto: {{ props.fmtMoeda(faturamentoPrevisto) }}</span>
        </div>

        <div class="mt-6 border-t border-white/[0.06] pt-4">
          <h4 class="mb-3 text-xs font-semibold text-zinc-200">Por forma de pagamento</h4>
          <div v-if="porFormaPagamento.length" class="space-y-3">
            <div v-for="item in porFormaPagamento" :key="item.forma">
              <div class="mb-1.5 flex items-center justify-between gap-3 text-[10px]">
                <span class="capitalize text-zinc-400">{{ rotuloForma(item.forma) }}</span>
                <strong class="text-zinc-200">{{ props.fmtMoeda(item.valor) }}</strong>
              </div>
              <div class="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div class="h-full rounded-full bg-pink-400/80" :style="{ width: `${(item.valor / maxForma) * 100}%` }"></div>
              </div>
            </div>
          </div>
          <p v-else class="text-[10px] text-zinc-600">Nenhum recebimento registrado neste período.</p>
        </div>
      </section>

      <section class="rounded-2xl border border-white/[0.08] bg-[#19121d]/95 p-4 sm:p-5">
        <div>
          <h3 class="text-sm font-semibold text-white">Receita por procedimento</h3>
          <p class="mt-1 text-[10px] text-zinc-500">Soma dos serviços agendados, exceto cancelamentos</p>
        </div>
        <div v-if="porProcedimento.length" class="mt-5 space-y-4">
          <div v-for="item in porProcedimento" :key="item.nome">
            <div class="mb-1.5 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="truncate text-[11px] font-medium text-zinc-200">{{ item.nome }}</p>
                <p class="mt-0.5 text-[9px] text-zinc-600">{{ item.quantidade }} realização(ões)</p>
              </div>
              <strong class="shrink-0 text-[11px] text-zinc-200">{{ props.fmtMoeda(item.valor) }}</strong>
            </div>
            <div class="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div class="h-full rounded-full bg-gradient-to-r from-violet-500/90 to-pink-400/90" :style="{ width: `${(item.valor / maxProcedimento) * 100}%` }"></div>
            </div>
          </div>
        </div>
        <p v-else class="mt-5 text-[10px] text-zinc-600">Ainda não há procedimentos no período selecionado.</p>
      </section>
    </div>

    <section class="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#19121d]/95">
      <div class="flex flex-col gap-1 border-b border-white/[0.07] px-4 py-4 sm:px-5">
        <h3 class="text-sm font-semibold text-white">Movimentação por atendimento</h3>
        <p class="text-[10px] text-zinc-500">Selecione um registro para consultar detalhes ou adicionar um recebimento.</p>
      </div>

      <div v-if="atendimentosRecentes.length" class="divide-y divide-white/[0.05]">
        <button
          v-for="item in atendimentosRecentes"
          :key="item.id"
          type="button"
          class="grid w-full grid-cols-1 gap-3 px-4 py-4 text-left transition hover:bg-white/[0.025] sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-center sm:px-5"
          @click="emit('abrir-agendamento', item)"
        >
          <span class="min-w-0">
            <span class="flex flex-wrap items-center gap-2">
              <strong class="truncate text-xs font-semibold text-zinc-100">{{ item.cliente }}</strong>
              <span class="rounded-full px-2 py-0.5 text-[9px] font-semibold ring-1 ring-inset" :class="classePagamento(item)">{{ rotuloPagamento(item) }}</span>
            </span>
            <span class="mt-1 block truncate text-[10px] text-zinc-500">{{ (item.procedimentos || []).map((p) => p.nome).join(' + ') }} · {{ props.fmtDataCurta(item.inicio) }}</span>
          </span>
          <span class="flex items-center justify-between gap-2 sm:block sm:text-right">
            <span class="text-[9px] text-zinc-600 sm:block">Total</span>
            <strong class="text-xs text-zinc-200">{{ props.fmtMoeda(item.valorTotal) }}</strong>
          </span>
          <span class="flex items-center justify-between gap-2 sm:block sm:text-right">
            <span class="text-[9px] text-zinc-600 sm:block">Recebido</span>
            <strong class="text-xs text-emerald-200">{{ props.fmtMoeda(item.valorPago) }}</strong>
          </span>
          <span class="flex items-center justify-between gap-2 sm:block sm:text-right">
            <span class="text-[9px] text-zinc-600 sm:block">Saldo</span>
            <strong class="text-xs" :class="item.saldo > 0 ? 'text-amber-200' : 'text-emerald-200'">{{ props.fmtMoeda(item.saldo) }}</strong>
          </span>
        </button>
      </div>
      <p v-else class="px-5 py-10 text-center text-xs text-zinc-500">Nenhum atendimento no período selecionado.</p>
    </section>

    <p class="text-[10px] leading-5 text-zinc-600">Valores demonstrativos. Registros e movimentações são armazenados localmente nesta versão e não representam dados financeiros reais.</p>
  </section>
</template>
