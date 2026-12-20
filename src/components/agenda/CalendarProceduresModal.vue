<script setup>
import { reactive, ref, watch } from 'vue'

const props = defineProps({
  aberto: { type: Boolean, default: false },
  procedimentos: { type: Array, default: () => [] },
  fmtMoeda: { type: Function, required: true },
  salvando: { type: Boolean, default: false },
})

const emit = defineEmits(['fechar', 'salvar', 'excluir'])
const vazio = () => ({ id: null, nome: '', categoria: 'Massagem', duracao: 30, preco: 0 })
const form = reactive(vazio())
const erro = ref('')

watch(() => props.aberto, (aberto) => {
  if (aberto) limpar()
})

function limpar() {
  Object.assign(form, vazio())
  erro.value = ''
}

function editar(item) {
  Object.assign(form, { ...item })
  erro.value = ''
}

function salvar() {
  if (props.salvando) return
  if (!form.nome.trim()) {
    erro.value = 'Informe o nome do procedimento.'
    return
  }
  if (!Number.isFinite(Number(form.duracao)) || Number(form.duracao) < 5) {
    erro.value = 'A duração precisa ser de pelo menos 5 minutos.'
    return
  }
  if (!Number.isFinite(Number(form.preco)) || Number(form.preco) < 0) {
    erro.value = 'Informe um preço válido.'
    return
  }
  emit('salvar', { ...form, duracao: Number(form.duracao), preco: Number(form.preco) })
  limpar()
}

function excluir(id) {
  if (props.salvando) return
  if (window.confirm('Remover este procedimento do catálogo? Os atendimentos antigos manterão seus valores registrados.')) {
    emit('excluir', id)
    if (String(form.id) === String(id)) limpar()
  }
}
</script>

<template>
  <Transition enter-active-class="transition duration-200 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100" leave-active-class="transition duration-150 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0">
    <div v-if="props.aberto" class="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-5" @click.self="emit('fechar')" @keydown.esc="emit('fechar')">
      <section class="my-auto grid max-h-[94vh] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-[#1d1522] shadow-[0_25px_100px_rgba(0,0,0,0.65)] lg:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-h-0 overflow-y-auto p-5 sm:p-7">
          <div class="mb-6 flex items-start justify-between gap-3">
            <div>
              <span class="text-[10px] font-bold tracking-[0.2em] text-pink-300/70">CATÁLOGO DE SERVIÇOS</span>
              <h3 class="mt-2 text-xl font-semibold text-white">Procedimentos</h3>
              <p class="mt-1 text-xs leading-5 text-zinc-500">Cadastre as opções disponíveis para selecionar nos agendamentos.</p>
            </div>
            <button type="button" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-zinc-400 transition hover:bg-white/10 hover:text-white" aria-label="Fechar" @click="emit('fechar')">×</button>
          </div>

          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs font-semibold text-zinc-200">Serviços cadastrados <span class="ml-1 text-zinc-500">({{ props.procedimentos.length }})</span></p>
            <button type="button" :disabled="props.salvando" class="rounded-lg border border-pink-300/20 bg-pink-400/10 px-3 py-2 text-[10px] font-semibold text-pink-200 transition hover:bg-pink-400/20 disabled:opacity-50" @click="limpar">+ Novo procedimento</button>
          </div>

          <div v-if="props.procedimentos.length" class="space-y-2">
            <article v-for="item in props.procedimentos" :key="item.id" class="flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-black/10 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <h4 class="text-xs font-semibold text-zinc-100">{{ item.nome }}</h4>
                  <span class="rounded-full bg-white/[0.05] px-2 py-0.5 text-[9px] text-zinc-500">{{ item.categoria }}</span>
                </div>
                <p class="mt-1.5 text-[10px] text-zinc-500">{{ item.duracao }} minutos <span class="px-1 text-zinc-700">·</span> <strong class="font-semibold text-emerald-200">{{ props.fmtMoeda(item.preco) }}</strong></p>
              </div>
              <div class="flex shrink-0 gap-2">
                <button type="button" :disabled="props.salvando" class="rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-zinc-300 transition hover:bg-white/[0.06] disabled:opacity-50" @click="editar(item)">Editar</button>
                <button type="button" :disabled="props.salvando" class="rounded-lg border border-rose-400/15 px-3 py-2 text-[10px] font-semibold text-rose-300 transition hover:bg-rose-400/10 disabled:opacity-50" @click="excluir(item.id)">Remover</button>
              </div>
            </article>
          </div>
          <p v-else class="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-zinc-500">Nenhum procedimento cadastrado.</p>

          <div class="mt-5 rounded-xl border border-emerald-300/10 bg-emerald-300/[0.045] p-3 text-[10px] leading-5 text-emerald-100/65">
            O catálogo é salvo no banco de dados do Studio S. Cada atendimento preserva uma cópia dos procedimentos, preços e durações escolhidos, mesmo que o catálogo seja alterado depois.
          </div>
        </div>

        <form class="border-t border-white/[0.08] bg-black/15 p-5 sm:p-7 lg:border-l lg:border-t-0" @submit.prevent="salvar">
          <span class="text-[10px] font-bold tracking-[0.2em] text-pink-300/70">{{ form.id ? 'EDITAR CADASTRO' : 'NOVO CADASTRO' }}</span>
          <h4 class="mt-2 text-lg font-semibold text-white">{{ form.id ? 'Editar procedimento' : 'Adicionar procedimento' }}</h4>
          <div class="mt-5 space-y-4">
            <label class="flex flex-col gap-2">
              <span class="text-[10px] font-medium text-zinc-400">Nome do procedimento</span>
              <input v-model.trim="form.nome" type="text" maxlength="90" required placeholder="Ex.: Massagem com ventosa" class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/60" />
            </label>
            <label class="flex flex-col gap-2">
              <span class="text-[10px] font-medium text-zinc-400">Categoria</span>
              <select v-model="form.categoria" class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60">
                <option>Massagem</option><option>Pés</option><option>Mãos</option><option>Mãos e pés</option><option>Unhas</option><option>Outros</option>
              </select>
            </label>
            <div class="grid grid-cols-2 gap-3">
              <label class="flex flex-col gap-2">
                <span class="text-[10px] font-medium text-zinc-400">Duração (min)</span>
                <input v-model.number="form.duracao" type="number" min="5" max="720" step="5" required class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none focus:border-pink-400/60" />
              </label>
              <label class="flex flex-col gap-2">
                <span class="text-[10px] font-medium text-zinc-400">Preço (R$)</span>
                <input v-model.number="form.preco" type="number" min="0" step="0.01" required class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none focus:border-pink-400/60" />
              </label>
            </div>
          </div>
          <p v-if="erro" class="mt-4 rounded-lg border border-rose-400/20 bg-rose-400/[0.07] p-3 text-[10px] leading-4 text-rose-200">{{ erro }}</p>
          <div class="mt-6 flex flex-col gap-2">
            <button type="submit" :disabled="props.salvando" class="rounded-lg bg-gradient-to-r from-pink-600 to-fuchsia-600 px-4 py-3 text-xs font-semibold text-white transition hover:from-pink-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50">{{ props.salvando ? 'Salvando...' : form.id ? 'Salvar alterações' : 'Cadastrar procedimento' }}</button>
            <button v-if="form.id" type="button" :disabled="props.salvando" class="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.05] disabled:opacity-50" @click="limpar">Cancelar edição</button>
          </div>
        </form>
      </section>
    </div>
  </Transition>
</template>
