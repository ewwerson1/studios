
<script setup>
import { computed, ref } from 'vue'

const props = defineProps({
  aberto: { type: Boolean, default: false },
  form: { type: Object, required: true },
  erro: { type: String, default: '' },
  clientes: { type: Array, default: () => [] },
  salvando: { type: Boolean, default: false },
  procedimentos: { type: Array, default: () => [] },
  duracaoCalculada: { type: Number, default: 0 },
  duracaoFinal: { type: Number, default: 0 },
  valorCalculado: { type: Number, default: 0 },
  fmtMoeda: { type: Function, required: true },
})

const emit = defineEmits([
  'fechar',
  'salvar',
  'alternar-procedimento',
  'ajustar-hora-fim',
  'gerenciar-procedimentos',
])

const busca = ref('')
const categoriaAtiva = ref('Todas')

const categorias = computed(() => [
  'Todas',
  ...new Set(props.procedimentos.map((item) => item.categoria || 'Outros')),
])

const procedimentosFiltrados = computed(() => {
  const termo = busca.value.trim().toLocaleLowerCase('pt-BR')

  return props.procedimentos.filter((item) => {
    const correspondeCategoria =
      categoriaAtiva.value === 'Todas' ||
      (item.categoria || 'Outros') === categoriaAtiva.value

    const correspondeBusca =
      !termo ||
      `${item.nome} ${item.categoria}`
        .toLocaleLowerCase('pt-BR')
        .includes(termo)

    return correspondeCategoria && correspondeBusca
  })
})

const selecionados = computed(() => {
  const ids = new Set((props.form.procedimentoIds || []).map(String))

  return props.procedimentos.filter((item) =>
    ids.has(String(item.id)),
  )
})

const clienteSelecionada = computed(() =>
  props.clientes.find(
    (item) => String(item._id || item.id) === String(props.form.clientId),
  ) || null,
)

function selecionado(id) {
  return (props.form.procedimentoIds || []).some(
    (item) => String(item) === String(id),
  )
}

function textoDuracao(minutos) {
  const valor = Number(minutos) || 0
  const horas = Math.floor(valor / 60)
  const resto = valor % 60

  if (horas && resto) return `${horas}h ${resto}min`
  if (horas) return `${horas}h`

  return `${resto} min`
}

function fechar() {
  busca.value = ''
  categoriaAtiva.value = 'Todas'
  emit('fechar')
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
      v-if="props.aberto"
      class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      @click.self="fechar"
      @keydown.esc="fechar"
    >
      <form
        class="my-auto max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#1d1522] p-5 shadow-[0_25px_100px_rgba(0,0,0,0.65)] sm:p-7"
        @submit.prevent="emit('salvar')"
      >
        <div class="mb-5 flex items-start justify-between gap-3">
          <div>
            <span class="text-[10px] font-bold tracking-[0.2em] text-pink-300/70">
              {{ props.form.id !== null ? 'ATUALIZE AS INFORMAÇÕES' : 'ADICIONE À SUA ROTINA' }}
            </span>

            <h3 class="mt-2 text-xl font-semibold text-white">
              {{ props.form.id !== null ? 'Editar agendamento' : 'Novo agendamento' }}
            </h3>

            <p class="mt-1 text-xs text-zinc-500">
              Selecione uma cliente e os procedimentos do atendimento.
            </p>
          </div>

          <button
            class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-zinc-400 transition hover:bg-white/10 hover:text-white"
            type="button"
            aria-label="Fechar"
            @click="fechar"
          >
            ×
          </button>
        </div>

        <div class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div class="min-w-0 space-y-5">

            <!-- CLIENTE -->
            <section>
              <label class="flex flex-col gap-2">
                <span class="text-xs font-medium text-zinc-300">
                  Cliente <i class="text-pink-400">*</i>
                </span>

                <select
                  v-model="props.form.clientId"
                  required
                  class="h-11 w-full rounded-xl border border-white/10 bg-[#120d16] px-3.5 text-sm text-white outline-none transition [color-scheme:dark] hover:border-white/20 focus:border-pink-400/60 focus:ring-2 focus:ring-pink-400/10"
                >
                  <option value="" disabled>
                    Selecione uma cliente
                  </option>

                  <option
                    v-for="cliente in props.clientes"
                    :key="cliente._id || cliente.id"
                    :value="String(cliente._id || cliente.id)"
                    :disabled="
                      cliente.isActive === false &&
                      String(cliente._id || cliente.id) !== String(props.form.clientId)
                    "
                  >
                    {{ cliente.name || 'Cliente sem nome' }}
                    {{ cliente.isActive === false ? '(Inativa)' : '' }}
                  </option>
                </select>
              </label>

              <div
                v-if="clienteSelecionada"
                class="mt-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-3 py-2.5"
              >
                <p class="text-[10px] font-medium text-zinc-300">
                  {{ clienteSelecionada.name }}
                </p>

                <p v-if="clienteSelecionada.phone" class="mt-1 text-[10px] text-zinc-500">
                  {{ clienteSelecionada.phone }}
                </p>

                <p
                  v-if="clienteSelecionada.isActive === false"
                  class="mt-1 text-[10px] text-amber-200"
                >
                  Cliente inativa. Você pode manter este vínculo em um atendimento antigo.
                </p>
              </div>

              <div
                v-if="!props.clientes.some((cliente) => cliente.isActive !== false)"
                class="mt-3 rounded-xl border border-dashed border-white/10 px-4 py-4 text-center"
              >
                <p class="text-xs text-zinc-400">
                  Nenhuma cliente ativa disponível.
                </p>

                <router-link
                  to="/clientes"
                  class="mt-2 inline-block text-[10px] font-semibold text-pink-300 transition hover:text-pink-200"
                >
                  Cadastrar cliente ↗
                </router-link>
              </div>
            </section>

            <!-- PROCEDIMENTOS -->
            <section class="rounded-xl border border-white/[0.08] bg-black/10 p-3.5 sm:p-4">
              <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 class="text-xs font-semibold text-zinc-100">
                    Procedimentos
                  </h4>

                  <p class="mt-1 text-[10px] text-zinc-500">
                    Escolha todos os serviços que serão realizados.
                  </p>
                </div>

                <button
                  type="button"
                  class="text-[10px] font-semibold text-pink-300 transition hover:text-pink-200"
                  @click="emit('gerenciar-procedimentos')"
                >
                  Gerenciar catálogo ↗
                </button>
              </div>

              <input
                v-model="busca"
                type="search"
                placeholder="Buscar procedimento..."
                class="mb-3 h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none placeholder:text-zinc-600 focus:border-pink-400/50"
              />

              <div class="mb-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
                <button
                  v-for="categoria in categorias"
                  :key="categoria"
                  type="button"
                  class="shrink-0 rounded-full border px-3 py-1.5 text-[10px] font-medium transition"
                  :class="
                    categoriaAtiva === categoria
                      ? 'border-pink-300/30 bg-pink-400/15 text-pink-100'
                      : 'border-white/[0.07] bg-white/[0.025] text-zinc-500 hover:text-zinc-200'
                  "
                  @click="categoriaAtiva = categoria"
                >
                  {{ categoria }}
                </button>
              </div>

              <div
                v-if="procedimentosFiltrados.length"
                class="grid grid-cols-1 gap-2 sm:grid-cols-2"
              >
                <button
                  v-for="procedimento in procedimentosFiltrados"
                  :key="procedimento.id"
                  type="button"
                  :aria-pressed="selecionado(procedimento.id)"
                  class="flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition"
                  :class="
                    selecionado(procedimento.id)
                      ? 'border-pink-400/40 bg-pink-400/[0.09]'
                      : 'border-white/[0.07] bg-white/[0.025] hover:border-white/15 hover:bg-white/[0.05]'
                  "
                  @click="emit('alternar-procedimento', procedimento.id)"
                >
                  <span
                    class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm"
                    :class="
                      selecionado(procedimento.id)
                        ? 'bg-pink-400/20 text-pink-200'
                        : 'bg-white/[0.06] text-zinc-500'
                    "
                  >
                    {{ selecionado(procedimento.id) ? '✓' : '+' }}
                  </span>

                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[11px] font-semibold text-zinc-100">
                      {{ procedimento.nome }}
                    </span>

                    <span class="mt-1 block text-[10px] text-zinc-500">
                      {{ textoDuracao(procedimento.duracao) }}
                      ·
                      {{ props.fmtMoeda(procedimento.preco) }}
                    </span>
                  </span>
                </button>
              </div>

              <p
                v-else
                class="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-xs text-zinc-500"
              >
                Nenhum procedimento encontrado.
              </p>

              <div class="mt-4 border-t border-white/[0.07] pt-3">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <span class="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Selecionados
                  </span>

                  <span class="text-[10px] text-zinc-500">
                    {{ selecionados.length }} serviço(s)
                  </span>
                </div>

                <div v-if="selecionados.length" class="flex flex-wrap gap-2">
                  <span
                    v-for="item in selecionados"
                    :key="item.id"
                    class="inline-flex max-w-full items-center gap-2 rounded-lg border border-pink-300/15 bg-pink-400/[0.07] px-2.5 py-1.5 text-[10px] text-pink-100"
                  >
                    <span class="max-w-[210px] truncate">
                      {{ item.nome }}
                    </span>

                    <button
                      type="button"
                      class="text-pink-300 hover:text-white"
                      :aria-label="`Remover ${item.nome}`"
                      @click="emit('alternar-procedimento', item.id)"
                    >
                      ×
                    </button>
                  </span>
                </div>

                <p v-else class="text-[10px] text-zinc-600">
                  Nenhum procedimento selecionado ainda.
                </p>
              </div>
            </section>

            <!-- DATA E HORÁRIO -->
            <div>
              <h4 class="mb-3 text-xs font-semibold text-zinc-200">
                Data e horário
              </h4>

              <div class="grid grid-cols-1 gap-3 min-[440px]:grid-cols-3">
                <label class="flex min-w-0 flex-col gap-2">
                  <span class="text-[10px] font-medium text-zinc-400">
                    Data
                  </span>

                  <input
                    v-model="props.form.data"
                    type="date"
                    required
                    class="h-10 min-w-0 w-full rounded-lg border border-white/10 bg-[#120d16] px-2.5 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60"
                  />
                </label>

                <label class="flex min-w-0 flex-col gap-2">
                  <span class="text-[10px] font-medium text-zinc-400">
                    Início
                  </span>

                  <input
                    v-model="props.form.hora"
                    type="time"
                    required
                    class="h-10 min-w-0 w-full rounded-lg border border-white/10 bg-[#120d16] px-2.5 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60"
                  />
                </label>

                <label class="flex min-w-0 flex-col gap-2">
                  <span class="text-[10px] font-medium text-zinc-400">
                    Término · editável
                  </span>

                  <input
                    :value="props.form.horaFim"
                    type="time"
                    required
                    class="h-10 min-w-0 w-full rounded-lg border border-pink-300/20 bg-[#120d16] px-2.5 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60"
                    @change="emit('ajustar-hora-fim', $event.target.value)"
                  />
                </label>
              </div>

              <p class="mt-2 text-[10px] leading-4 text-zinc-500">
                O término é calculado pela soma das durações. Você pode alterá-lo manualmente quando precisar.
              </p>
            </div>

            <!-- OBSERVAÇÕES -->
            <label class="flex flex-col gap-2">
              <span class="text-xs font-medium text-zinc-300">
                Observações
                <small class="text-zinc-600">(opcional)</small>
              </span>

              <textarea
                v-model.trim="props.form.obs"
                rows="2"
                maxlength="2000"
                placeholder="Adicione alguma informação importante..."
                class="w-full resize-y rounded-xl border border-white/10 bg-[#120d16] px-3.5 py-3 text-sm leading-6 text-white outline-none transition placeholder:text-zinc-600 focus:border-pink-400/60 focus:ring-2 focus:ring-pink-400/10"
              ></textarea>
            </label>
          </div>

          <!-- RESUMO -->
          <aside class="h-fit rounded-xl border border-pink-300/15 bg-gradient-to-b from-pink-500/[0.08] to-transparent p-4">
            <p class="text-[9px] font-bold tracking-[0.18em] text-pink-300/70">
              RESUMO DO ATENDIMENTO
            </p>

            <div class="mt-4 flex items-center justify-between gap-2">
              <span class="text-[10px] text-zinc-500">Procedimentos</span>
              <strong class="text-xs text-zinc-200">
                {{ selecionados.length }}
              </strong>
            </div>

            <div class="mt-2 flex items-center justify-between gap-2">
              <span class="text-[10px] text-zinc-500">Duração do catálogo</span>
              <strong class="text-xs text-zinc-200">
                {{ textoDuracao(props.duracaoCalculada) }}
              </strong>
            </div>

            <div class="mt-2 flex items-center justify-between gap-2">
              <span class="text-[10px] text-zinc-500">Tempo agendado</span>
              <strong class="text-xs text-zinc-200">
                {{ textoDuracao(props.duracaoFinal) }}
              </strong>
            </div>

            <div class="mt-4 border-t border-white/[0.08] pt-4">
              <span class="text-[10px] text-zinc-500">
                Valor total dos procedimentos
              </span>

              <strong class="mt-1 block text-2xl font-semibold tracking-tight text-white">
                {{ props.fmtMoeda(props.valorCalculado) }}
              </strong>
            </div>

            <div class="mt-4 rounded-lg border border-white/[0.07] bg-black/15 p-3">
              <p class="text-[10px] leading-4 text-zinc-400">
                O agendamento será armazenado no banco de dados com o nome dos procedimentos e o valor total.
              </p>
            </div>

            <label class="mt-4 flex flex-col gap-2">
              <span class="text-xs font-medium text-zinc-300">
                Status
              </span>

              <select
                v-model="props.form.status"
                class="h-10 w-full rounded-lg border border-white/10 bg-[#120d16] px-3 text-xs text-white outline-none [color-scheme:dark] focus:border-pink-400/60"
              >
                <option value="agendado">Agendado</option>
                <option value="andamento">Em andamento</option>
                <option value="concluido">Concluído</option>
                <option value="cancelado">Cancelado</option>
                <option value="encerrado">Encerrado</option>
              </select>
            </label>
          </aside>
        </div>

        <p
          v-if="props.erro"
          class="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-3.5 py-3 text-xs leading-5 text-rose-200"
          role="alert"
        >
          {{ props.erro }}
        </p>

        <div class="mt-6 flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-5 min-[420px]:flex-row min-[420px]:justify-end">
          <button
            class="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06]"
            type="button"
            :disabled="props.salvando"
            @click="fechar"
          >
            Voltar
          </button>

          <button
            class="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-600 to-fuchsia-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-pink-950/30 transition hover:from-pink-500 hover:to-fuchsia-500 disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            :disabled="props.salvando || !props.form.clientId"
          >
            <span>✓</span>
            {{
              props.salvando
                ? 'Salvando...'
                : props.form.id !== null
                  ? 'Salvar alterações'
                  : 'Criar agendamento'
            }}
          </button>
        </div>
      </form>
    </div>
  </Transition>
</template>
