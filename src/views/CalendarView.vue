<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import CalendarHeader from '../components/agenda/CalendarHeader.vue'
import CalendarStats from '../components/agenda/CalendarStats.vue'
import CalendarGrid from '../components/agenda/CalendarGrid.vue'
import CalendarSidebar from '../components/agenda/CalendarSidebar.vue'
import CalendarDetailsModal from '../components/agenda/CalendarDetailsModal.vue'
import CalendarFormModal from '../components/agenda/CalendarFormModal.vue'
import CalendarProceduresModal from '../components/agenda/CalendarProceduresModal.vue'
import CalendarAvailabilityModal from '../components/agenda/CalendarAvailabilityModal.vue'
import { getAvailabilityBounds, loadAvailabilitySettings, saveAvailabilitySettings } from '../utils/availabilitySettings'

/* -------------------------------------------------------------------------- */
/* Utilitários de data e moeda                                                */
/* -------------------------------------------------------------------------- */
const pad = (value) => String(value).padStart(2, '0')

const toLocalISO = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`

const addMin = (date, minutes) => new Date(date.getTime() + minutes * 60_000)
const fmtHora = (iso) => String(iso || '').slice(11, 16)
const fmtMoeda = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value) || 0)

const fmtDataCurta = (iso) =>
  new Date(iso).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })

const fmtDataLonga = (iso) =>
  new Date(iso).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const minutosEntre = (inicio, fim) =>
  Math.max(0, Math.round((new Date(fim).getTime() - new Date(inicio).getTime()) / 60_000))

const horaDepoisDe = (data, hora, minutos) => {
  if (!data || !hora || !Number.isFinite(Number(minutos))) return ''
  const inicio = new Date(`${data}T${hora}:00`)
  if (Number.isNaN(inicio.getTime())) return ''
  const fim = addMin(inicio, Number(minutos))
  return `${pad(fim.getHours())}:${pad(fim.getMinutes())}`
}

/* -------------------------------------------------------------------------- */
/* Catálogo fictício de procedimentos                                         */
/* Os nomes, durações e preços abaixo são exemplos para testar a interface.   */
/* -------------------------------------------------------------------------- */
const CATALOGO_STORAGE_KEY = 'studio_s_procedimentos_demo_v1'
const AGENDA_STORAGE_KEY = 'agenda_rosa_v1'

function catalogoExemplo() {
  return [
    { id: 'massagem-10-sem-ventosa', nome: 'Massagem 10 min · sem ventosa', categoria: 'Massagem', duracao: 10, preco: 35 },
    { id: 'massagem-20-sem-ventosa', nome: 'Massagem 20 min · sem ventosa', categoria: 'Massagem', duracao: 20, preco: 52 },
    { id: 'massagem-30-sem-ventosa', nome: 'Massagem 30 min · sem ventosa', categoria: 'Massagem', duracao: 30, preco: 68 },
    { id: 'massagem-40-sem-ventosa', nome: 'Massagem 40 min · sem ventosa', categoria: 'Massagem', duracao: 40, preco: 84 },
    { id: 'massagem-10-com-ventosa', nome: 'Massagem 10 min · com ventosa', categoria: 'Massagem', duracao: 10, preco: 42 },
    { id: 'massagem-20-com-ventosa', nome: 'Massagem 20 min · com ventosa', categoria: 'Massagem', duracao: 20, preco: 60 },
    { id: 'massagem-30-com-ventosa', nome: 'Massagem 30 min · com ventosa', categoria: 'Massagem', duracao: 30, preco: 78 },
    { id: 'massagem-40-com-ventosa', nome: 'Massagem 40 min · com ventosa', categoria: 'Massagem', duracao: 40, preco: 96 },
    { id: 'spa-dos-pes', nome: 'Spa dos pés', categoria: 'Pés', duracao: 60, preco: 75 },
    { id: 'manicure', nome: 'Manicure', categoria: 'Mãos', duracao: 45, preco: 40 },
    { id: 'pedicure', nome: 'Pedicure', categoria: 'Pés', duracao: 50, preco: 45 },
    { id: 'manicure-pedicure', nome: 'Manicure + pedicure', categoria: 'Mãos e pés', duracao: 90, preco: 78 },
    { id: 'nail-design', nome: 'Nail design', categoria: 'Unhas', duracao: 120, preco: 130 },
    { id: 'manutencao-unhas', nome: 'Manutenção de unhas', categoria: 'Unhas', duracao: 90, preco: 90 },
  ]
}

function carregarCatalogo() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CATALOGO_STORAGE_KEY))
    if (Array.isArray(salvo) && salvo.length) return salvo
  } catch (error) {
    console.warn('Não foi possível carregar o catálogo de demonstração:', error)
  }
  return catalogoExemplo()
}

const procedimentos = ref(carregarCatalogo())

function obterProcedimentos(ids) {
  return (ids || [])
    .map((id) => procedimentos.value.find((item) => String(item.id) === String(id)))
    .filter(Boolean)
}

/* -------------------------------------------------------------------------- */
/* Dados fictícios e compatibilidade com agendamentos antigos                 */
/* -------------------------------------------------------------------------- */
function criarPagamentoDemo(id, valor, forma = 'pix', data = new Date()) {
  if (!valor || valor <= 0) return []
  return [{ id: `demo-${id}`, valor, forma, data: toLocalISO(data) }]
}

function dadosExemplo() {
  const base = new Date()
  base.setSeconds(0, 0)

  const dia = (offset, hour, minute = 0) => {
    const date = new Date(base)
    date.setDate(date.getDate() + offset)
    date.setHours(hour, minute, 0, 0)
    return date
  }

  const criar = (id, cliente, idsProcedimentos, inicio, status = 'agendado', obs = '', valorPago = 0, forma = 'pix') => {
    const selecionados = obterProcedimentos(idsProcedimentos)
    const duracao = selecionados.reduce((total, item) => total + Number(item.duracao || 0), 0)
    const valorTotal = selecionados.reduce((total, item) => total + Number(item.preco || 0), 0)
    const fim = addMin(inicio, duracao)
    return {
      id,
      cliente,
      procedimentos: selecionados.map((item) => ({ ...item })),
      servico: selecionados.map((item) => item.nome).join(' + '),
      obs,
      status,
      inicio: toLocalISO(inicio),
      fim: toLocalISO(fim),
      ajusteManual: false,
      valorTotal,
      valorPago,
      pagamentos: criarPagamentoDemo(id, valorPago, forma, inicio),
    }
  }

  const agoraDemo = addMin(base, -25)
  return [
    criar(1, 'Maria Souza', ['spa-dos-pes', 'manicure'], agoraDemo, 'agendado', 'Primeira visita. Preferência por esmalte claro.', 50),
    criar(2, 'João Pereira', ['massagem-30-com-ventosa'], dia(0, 17), 'agendado', 'Confirmar se deseja ventosa em toda a sessão.'),
    criar(3, 'Ana Lima', ['massagem-20-sem-ventosa', 'spa-dos-pes'], dia(1, 9, 30), 'agendado', 'Trazer chinelo confortável.', 30),
    criar(4, 'Carla Mendes', ['nail-design'], dia(2, 14), 'agendado', 'Referência de nail art salva no celular.', 60),
    criar(5, 'Beatriz Alves', ['manicure', 'massagem-10-sem-ventosa'], dia(4, 10)),
    criar(6, 'Fernanda Costa', ['massagem-40-com-ventosa'], dia(7, 16)),
    criar(7, 'Paula Ribeiro', ['manicure-pedicure'], dia(-1, 11), 'concluido', '', 78, 'dinheiro'),
    criar(8, 'Lucas Martins', ['spa-dos-pes'], dia(-2, 15), 'cancelado', 'Cliente remarcou.'),
    criar(9, 'Renata Dias', ['massagem-40-sem-ventosa', 'manicure'], dia(-4, 9), 'concluido', '', 124, 'pix'),
    criar(10, 'Camila Torres', ['pedicure'], dia(-6, 13, 30), 'concluido', '', 45, 'cartao'),
    criar(11, 'Julia Rocha', ['manutencao-unhas'], dia(-8, 10), 'concluido', 'Retorno de manutenção.', 45),
  ]
}

function normalizarAgendamento(item) {
  const duracaoAntiga = minutosEntre(item.inicio, item.fim) || Number(item.duracao) || 30
  let selecionados = Array.isArray(item.procedimentos) ? item.procedimentos : []

  // Mantém legíveis os registros criados na versão anterior, que tinham apenas "servico".
  if (!selecionados.length && item.servico) {
    selecionados = [{
      id: `legado-${item.id}`,
      nome: item.servico,
      categoria: 'Registro anterior',
      duracao: duracaoAntiga,
      preco: Number(item.valorTotal) || 0,
      legado: true,
    }]
  }

  const valorTotal = Number.isFinite(Number(item.valorTotal))
    ? Number(item.valorTotal)
    : selecionados.reduce((total, procedimento) => total + (Number(procedimento.preco) || 0), 0)

  return {
    ...item,
    procedimentos: selecionados.map((procedimento) => ({ ...procedimento })),
    servico: item.servico || selecionados.map((procedimento) => procedimento.nome).join(' + '),
    valorTotal,
    valorPago: Number(item.valorPago) || 0,
    pagamentos: Array.isArray(item.pagamentos) ? item.pagamentos : [],
    ajusteManual: Boolean(item.ajusteManual),
  }
}

function carregarAgendamentos() {
  try {
    const salvo = JSON.parse(localStorage.getItem(AGENDA_STORAGE_KEY))
    if (Array.isArray(salvo)) return salvo.map(normalizarAgendamento)
  } catch (error) {
    console.warn('Não foi possível carregar os agendamentos:', error)
  }
  return dadosExemplo()
}

const agendamentos = ref(carregarAgendamentos())

watch(procedimentos, (value) => {
  try {
    localStorage.setItem(CATALOGO_STORAGE_KEY, JSON.stringify(value))
  } catch (error) {
    console.warn('Não foi possível salvar o catálogo local:', error)
  }
}, { deep: true })

watch(agendamentos, (value) => {
  try {
    localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(value))
  } catch (error) {
    console.warn('Não foi possível salvar a agenda local:', error)
  }
}, { deep: true })

/* -------------------------------------------------------------------------- */
/* Status automáticos                                                         */
/* -------------------------------------------------------------------------- */
const agora = ref(new Date())
let timer = null

onMounted(() => {
  timer = window.setInterval(() => {
    agora.value = new Date()
  }, 30_000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const STATUS = {
  andamento: {
    label: 'Em andamento', cor: '#F276B5', texto: '#29101F',
    classe: 'bg-pink-400/10 text-pink-200 ring-pink-300/20',
  },
  agendado: {
    label: 'Agendado', cor: '#E9B2D5', texto: '#29101F',
    classe: 'bg-fuchsia-300/10 text-fuchsia-200 ring-fuchsia-300/20',
  },
  concluido: {
    label: 'Concluído', cor: '#69D6B0', texto: '#09271E',
    classe: 'bg-emerald-400/10 text-emerald-200 ring-emerald-300/20',
  },
  cancelado: {
    label: 'Cancelado', cor: '#85808D', texto: '#17151B',
    classe: 'bg-zinc-400/10 text-zinc-300 ring-zinc-300/15',
  },
  encerrado: {
    label: 'Encerrado', cor: '#B1A0FF', texto: '#1F173B',
    classe: 'bg-violet-400/10 text-violet-200 ring-violet-300/20',
  },
}

function statusEfetivo(agendamento) {
  if (agendamento.status === 'cancelado') return 'cancelado'
  if (agendamento.status === 'concluido') return 'concluido'

  const inicio = new Date(agendamento.inicio)
  const fim = new Date(agendamento.fim)
  if (agora.value >= inicio && agora.value < fim) return 'andamento'
  if (agora.value >= fim) return 'encerrado'
  return 'agendado'
}

const lista = computed(() => agendamentos.value.map((item) => ({
  ...item,
  efetivo: statusEfetivo(item),
  saldo: Math.max(0, (Number(item.valorTotal) || 0) - (Number(item.valorPago) || 0)),
})))

const emAndamento = computed(() => lista.value.filter((item) => item.efetivo === 'andamento'))
const proximos = computed(() => lista.value
  .filter((item) => item.efetivo === 'agendado')
  .sort((a, b) => a.inicio.localeCompare(b.inicio)))
const historico = computed(() => lista.value
  .filter((item) => ['concluido', 'cancelado', 'encerrado'].includes(item.efetivo))
  .sort((a, b) => b.inicio.localeCompare(a.inicio)))

const hojeISO = computed(() => toLocalISO(agora.value).slice(0, 10))
const resumo = computed(() => [
  {
    titulo: 'Em andamento', valor: emAndamento.value.length,
    descricao: 'Atendimentos acontecendo', icone: '◉', classe: 'text-pink-200',
  },
  {
    titulo: 'Próximos', valor: proximos.value.length,
    descricao: 'Na sua programação', icone: '↗', classe: 'text-violet-200',
  },
  {
    titulo: 'Hoje',
    valor: lista.value.filter((item) => item.inicio.startsWith(hojeISO.value) && item.efetivo !== 'cancelado').length,
    descricao: 'Agendamentos do dia', icone: '▦', classe: 'text-amber-100',
  },
  {
    titulo: 'No histórico', valor: historico.value.length,
    descricao: 'Atendimentos anteriores', icone: '✓', classe: 'text-emerald-200',
  },
])

/* -------------------------------------------------------------------------- */
/* Calendário                                                                  */
/* -------------------------------------------------------------------------- */
const filtros = reactive({ andamento: true, agendado: true, concluido: true, cancelado: true, encerrado: true })
const calendarGridRef = ref(null)
const procedimentosModalAberto = ref(false)
const disponibilidadeModalAberto = ref(false)
const disponibilidade = ref(loadAvailabilitySettings())
const limitesDeHorario = computed(() => getAvailabilityBounds(disponibilidade.value))

function salvarDisponibilidade(novaConfiguracao) {
  const salva = saveAvailabilitySettings(novaConfiguracao)
  if (!salva) {
    window.alert('Não foi possível salvar os horários. Verifique o espaço disponível no navegador e tente novamente.')
    return
  }
  disponibilidade.value = salva
  disponibilidadeModalAberto.value = false
}

function alternarFiltro(chave) {
  filtros[chave] = !filtros[chave]
}

const eventos = computed(() => lista.value
  .filter((item) => filtros[item.efetivo])
  .map((item) => ({
    id: String(item.id),
    title: `${item.cliente} · ${item.servico}`,
    start: item.inicio,
    end: item.fim,
    backgroundColor: STATUS[item.efetivo].cor,
    borderColor: STATUS[item.efetivo].cor,
    textColor: STATUS[item.efetivo].texto,
    classNames: item.efetivo === 'cancelado' ? ['fc-evento-cancelado'] : [],
    extendedProps: {
      efetivo: item.efetivo,
      cliente: item.cliente,
      servico: item.servico,
      valorTotal: item.valorTotal,
      saldo: item.saldo,
    },
  })))

const calendarOptions = computed(() => ({
  initialView: 'dayGridMonth',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
  },
  buttonText: { today: 'Hoje', month: 'Mês', week: 'Semana', day: 'Dia', list: 'Lista' },
  height: 'auto',
  contentHeight: 650,
  expandRows: true,
  fixedWeekCount: false,
  navLinks: true,
  nowIndicator: true,
  dayMaxEvents: 3,
  eventDisplay: 'block',
  eventTimeFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
  slotLabelFormat: { hour: '2-digit', minute: '2-digit', hour12: false },
  slotMinTime: limitesDeHorario.value.start,
  slotMaxTime: limitesDeHorario.value.end,
  slotDuration: '00:30:00',
  scrollTime: '08:00:00',
  allDaySlot: false,
  weekends: true,
  events: eventos.value,
  dateClick: (info) => abrirForm(null, info.dateStr),
  eventClick: (info) => abrirDetalhe(info.event.id),
}))

/* -------------------------------------------------------------------------- */
/* Formulário de agendamento                                                  */
/* -------------------------------------------------------------------------- */
const formAberto = ref(false)
const erro = ref('')
const formVazio = () => ({
  id: null,
  cliente: '',
  procedimentoIds: [],
  procedimentosLegados: [],
  data: '',
  hora: '09:00',
  horaFim: '09:30',
  ajusteManual: false,
  obs: '',
  status: 'agendado',
})
const form = reactive(formVazio())

const procedimentosParaFormulario = computed(() => {
  const idsCatalogo = new Set(procedimentos.value.map((item) => String(item.id)))
  const legados = (form.procedimentosLegados || []).filter((item) => !idsCatalogo.has(String(item.id)))
  return [...procedimentos.value, ...legados]
})

const procedimentosSelecionados = computed(() => {
  const mapa = new Map(procedimentosParaFormulario.value.map((item) => [String(item.id), item]))
  return (form.procedimentoIds || []).map((id) => mapa.get(String(id))).filter(Boolean)
})

const duracaoCalculada = computed(() =>
  procedimentosSelecionados.value.reduce((total, item) => total + (Number(item.duracao) || 0), 0),
)
const valorCalculado = computed(() =>
  procedimentosSelecionados.value.reduce((total, item) => total + (Number(item.preco) || 0), 0),
)
const duracaoFinal = computed(() => {
  if (!form.data || !form.hora || !form.horaFim) return 0
  return minutosEntre(`${form.data}T${form.hora}:00`, `${form.data}T${form.horaFim}:00`)
})

function atualizarHoraFimAutomaticamente() {
  if (form.ajusteManual || !form.data || !form.hora || duracaoCalculada.value <= 0) return
  form.horaFim = horaDepoisDe(form.data, form.hora, duracaoCalculada.value)
}

watch(
  () => [form.data, form.hora, form.procedimentoIds.join('|')],
  () => atualizarHoraFimAutomaticamente(),
)

function alternarProcedimento(id) {
  const chave = String(id)
  const selecionados = new Set(form.procedimentoIds.map(String))
  if (selecionados.has(chave)) selecionados.delete(chave)
  else selecionados.add(chave)
  form.procedimentoIds = [...selecionados]
  // Ao mudar os serviços, o término volta a ser calculado pela duração do catálogo.
  form.ajusteManual = false
  atualizarHoraFimAutomaticamente()
}

function abrirForm(agendamento = null, dataStr = null) {
  erro.value = ''

  if (agendamento) {
    const snapshots = (agendamento.procedimentos || []).map((item) => ({ ...item }))
    Object.assign(form, {
      id: agendamento.id,
      cliente: agendamento.cliente,
      procedimentoIds: snapshots.map((item) => String(item.id)),
      procedimentosLegados: snapshots.filter((item) => item.legado || !procedimentos.value.some((catalogo) => String(catalogo.id) === String(item.id))),
      data: agendamento.inicio.slice(0, 10),
      hora: fmtHora(agendamento.inicio),
      horaFim: fmtHora(agendamento.fim),
      ajusteManual: Boolean(agendamento.ajusteManual),
      obs: agendamento.obs || '',
      status: agendamento.status || 'agendado',
    })
  } else {
    const dataSelecionada = dataStr || toLocalISO(new Date())
    Object.assign(form, formVazio(), { data: dataSelecionada.slice(0, 10) })
    if (dataStr && dataStr.length > 10) form.hora = dataStr.slice(11, 16)
  }

  fecharDetalhe()
  formAberto.value = true
  if (!agendamento) atualizarHoraFimAutomaticamente()
}

function fecharForm() {
  formAberto.value = false
  erro.value = ''
}

function salvar() {
  const inicio = new Date(`${form.data}T${form.hora}:00`)
  const fim = new Date(`${form.data}T${form.horaFim}:00`)

  if (!form.cliente.trim()) {
    erro.value = 'Informe o nome do cliente.'
    return
  }
  if (procedimentosSelecionados.value.length === 0) {
    erro.value = 'Selecione pelo menos um procedimento.'
    return
  }
  if (!form.data || !form.hora || Number.isNaN(inicio.getTime())) {
    erro.value = 'Informe uma data e um horário de início válidos.'
    return
  }
  if (!form.horaFim || Number.isNaN(fim.getTime()) || fim <= inicio) {
    erro.value = 'O horário de término precisa ser posterior ao início.'
    return
  }

  const conflito = agendamentos.value.find((item) =>
    String(item.id) !== String(form.id) &&
    item.status !== 'cancelado' &&
    inicio < new Date(item.fim) &&
    fim > new Date(item.inicio),
  )

  if (conflito) {
    erro.value = `Conflito de horário com ${conflito.cliente} (${fmtHora(conflito.inicio)}–${fmtHora(conflito.fim)}).`
    return
  }

  const selecionados = procedimentosSelecionados.value.map((item) => ({ ...item }))
  const existente = agendamentos.value.find((item) => String(item.id) === String(form.id))
  const registro = {
    id: form.id ?? Date.now(),
    cliente: form.cliente.trim(),
    procedimentos: selecionados,
    servico: selecionados.map((item) => item.nome).join(' + '),
    obs: form.obs.trim(),
    status: form.status,
    inicio: toLocalISO(inicio),
    fim: toLocalISO(fim),
    ajusteManual: Boolean(form.ajusteManual),
    valorTotal: selecionados.reduce((total, item) => total + (Number(item.preco) || 0), 0),
    // Mantém o que já foi recebido quando o agendamento é editado.
    valorPago: existente?.valorPago || 0,
    pagamentos: existente?.pagamentos || [],
  }

  if (form.id !== null) {
    const indice = agendamentos.value.findIndex((item) => String(item.id) === String(form.id))
    if (indice >= 0) agendamentos.value[indice] = registro
    else agendamentos.value.push(registro)
  } else {
    agendamentos.value.push(registro)
  }

  fecharForm()
  calendarGridRef.value?.irParaData(registro.inicio)
}

/* -------------------------------------------------------------------------- */
/* Detalhes, status e pagamentos                                               */
/* -------------------------------------------------------------------------- */
const detalheId = ref(null)
const detalhe = computed(() =>
  lista.value.find((item) => String(item.id) === String(detalheId.value)) || null,
)

function abrirDetalhe(id) {
  detalheId.value = String(id)
}
function fecharDetalhe() {
  detalheId.value = null
}
function focar(agendamento) {
  calendarGridRef.value?.irParaData(agendamento.inicio)
  abrirDetalhe(agendamento.id)
}

function alterarStatus(id, status) {
  const agendamento = agendamentos.value.find((item) => String(item.id) === String(id))
  if (agendamento) agendamento.status = status
}

function registrarPagamento(id, pagamento) {
  const agendamento = agendamentos.value.find((item) => String(item.id) === String(id))
  if (!agendamento) return

  const valor = Number(pagamento.valor)
  const saldo = Math.max(0, Number(agendamento.valorTotal || 0) - Number(agendamento.valorPago || 0))
  if (!Number.isFinite(valor) || valor <= 0 || valor > saldo) return

  const movimento = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    valor,
    forma: pagamento.forma,
    data: toLocalISO(new Date()),
  }

  agendamento.pagamentos = [...(agendamento.pagamentos || []), movimento]
  agendamento.valorPago = Number((Number(agendamento.valorPago || 0) + valor).toFixed(2))
}

function remover(id) {
  if (!window.confirm('Tem certeza de que deseja excluir este agendamento?')) return
  agendamentos.value = agendamentos.value.filter((item) => String(item.id) !== String(id))
  fecharDetalhe()
}

/* -------------------------------------------------------------------------- */
/* Gerenciamento local do catálogo de procedimentos                           */
/* -------------------------------------------------------------------------- */
function salvarProcedimento(procedimento) {
  const item = {
    ...procedimento,
    id: procedimento.id || `proc-${Date.now()}`,
    nome: String(procedimento.nome || '').trim(),
    categoria: String(procedimento.categoria || 'Outros').trim(),
    duracao: Number(procedimento.duracao),
    preco: Number(procedimento.preco),
  }

  if (procedimento.id) {
    const indice = procedimentos.value.findIndex((registro) => String(registro.id) === String(procedimento.id))
    if (indice >= 0) procedimentos.value[indice] = item
  } else {
    procedimentos.value.push(item)
  }
}

function excluirProcedimento(id) {
  procedimentos.value = procedimentos.value.filter((item) => String(item.id) !== String(id))
}
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-1/4 h-[34rem] w-[34rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem] rounded-full bg-violet-700/10 blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem] rounded-full bg-rose-700/10 blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
      <CalendarHeader @novo-agendamento="abrirForm()" />

      <div class="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-end">
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex w-fit items-center gap-2 rounded-xl border border-[#d982b5]/20 bg-[#d982b5]/[0.06] px-4 py-2.5 text-xs font-semibold text-[#e8bad5] transition hover:border-[#d982b5]/35 hover:bg-[#d982b5]/[0.12]"
            @click="disponibilidadeModalAberto = true"
          >
            <span class="text-base">◷</span>
            Horários disponíveis
          </button>

          <button
            type="button"
            class="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-pink-300/25 hover:bg-pink-400/[0.07] hover:text-pink-100"
            @click="procedimentosModalAberto = true"
          >
            <span class="text-base text-pink-300">＋</span>
            Gerenciar procedimentos
          </button>
        </div>
      </div>

      <CalendarStats :resumo="resumo" />

        <div class="grid min-w-0 grid-cols-1 items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_350px] 2xl:gap-6">
          <CalendarGrid
            ref="calendarGridRef"
            :calendar-options="calendarOptions"
            :status="STATUS"
            :filtros="filtros"
            @toggle-filtro="alternarFiltro"
          />

          <CalendarSidebar
            :em-andamento="emAndamento"
            :proximos="proximos"
            :historico="historico"
            :status="STATUS"
            :fmt-hora="fmtHora"
            :fmt-data-curta="fmtDataCurta"
            @focar="focar"
          />
        </div>

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> GESTÃO DE ATENDIMENTOS</span>
        <span class="normal-case tracking-normal text-zinc-600">Dados demonstrativos salvos neste navegador.</span>
      </footer>
    </div>

    <CalendarDetailsModal
      :detalhe="detalhe"
      :status="STATUS"
      :fmt-data-longa="fmtDataLonga"
      :fmt-hora="fmtHora"
      :fmt-moeda="fmtMoeda"
      @fechar="fecharDetalhe"
      @alterar-status="alterarStatus"
      @editar="abrirForm"
      @remover="remover"
      @registrar-pagamento="registrarPagamento"
    />

    <CalendarFormModal
      :aberto="formAberto"
      :form="form"
      :erro="erro"
      :procedimentos="procedimentosParaFormulario"
      :duracao-calculada="duracaoCalculada"
      :duracao-final="duracaoFinal"
      :valor-calculado="valorCalculado"
      :fmt-moeda="fmtMoeda"
      @fechar="fecharForm"
      @salvar="salvar"
      @alternar-procedimento="alternarProcedimento"
      @ajustar-hora-fim="(valor) => { form.horaFim = valor; form.ajusteManual = true }"
      @gerenciar-procedimentos="procedimentosModalAberto = true"
    />

    <CalendarProceduresModal
      :aberto="procedimentosModalAberto"
      :procedimentos="procedimentos"
      :fmt-moeda="fmtMoeda"
      @fechar="procedimentosModalAberto = false"
      @salvar="salvarProcedimento"
      @excluir="excluirProcedimento"
    />

    <CalendarAvailabilityModal
      :aberto="disponibilidadeModalAberto"
      :settings="disponibilidade"
      @fechar="disponibilidadeModalAberto = false"
      @salvar="salvarDisponibilidade"
    />
  </main>
</template>
