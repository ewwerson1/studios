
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

import appointmentService from '../services/appointmentService.js'
import clientService from '../services/clientService.js'
import procedureService from '../services/procedureService.js'
import availabilityService from '../services/availabilityService.js'
import { getAvailabilityBounds } from '../utils/availabilitySettings.js'

/* -------------------------------------------------------------------------- */
/* Utilitários                                                                */
/* -------------------------------------------------------------------------- */

const pad = (value) => String(value).padStart(2, '0')

const toLocalISO = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`

const toDateKey = (date) => toLocalISO(date).slice(0, 10)

const addMin = (date, minutes) =>
  new Date(date.getTime() + minutes * 60_000)

const fmtHora = (value) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

const fmtMoeda = (value) =>
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0)

const fmtDataCurta = (value) =>
  new Date(value).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })

const fmtDataLonga = (value) =>
  new Date(value).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const minutosEntre = (inicio, fim) =>
  Math.max(
    0,
    Math.round(
      (new Date(fim).getTime() - new Date(inicio).getTime()) / 60_000,
    ),
  )

const horaDepoisDe = (data, hora, minutos) => {
  if (!data || !hora || !Number.isFinite(Number(minutos))) return ''

  const inicio = new Date(`${data}T${hora}:00`)

  if (Number.isNaN(inicio.getTime())) return ''

  const fim = addMin(inicio, Number(minutos))

  return `${pad(fim.getHours())}:${pad(fim.getMinutes())}`
}

function extractList(response, key) {
  if (Array.isArray(response)) return response

  if (Array.isArray(response?.data?.[key])) {
    return response.data[key]
  }

  if (Array.isArray(response?.[key])) {
    return response[key]
  }

  if (Array.isArray(response?.data)) {
    return response.data
  }

  return []
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  )
}

/* -------------------------------------------------------------------------- */
/* Catálogo e configurações carregados pela API                                */
/* -------------------------------------------------------------------------- */

const procedimentos = ref([])

function normalizarProcedimento(item) {
  return {
    id: String(item._id || item.id || ''),
    nome: item.name || item.nome || '',
    categoria: item.category || item.categoria || 'Outros',
    duracao: Number(item.durationMinutes ?? item.duracao) || 0,
    preco: Number(item.price ?? item.preco) || 0,
  }
}

async function migrarCatalogoLocal(registrosAtuais) {
  if (registrosAtuais.length || typeof window === 'undefined') return registrosAtuais

  try {
    const saved = JSON.parse(window.localStorage.getItem('studio_s_procedimentos_demo_v1') || 'null')
    if (!Array.isArray(saved) || !saved.length) return registrosAtuais

    for (const item of saved) {
      await procedureService.create({
        name: String(item.nome || '').trim(),
        category: String(item.categoria || 'Outros').trim(),
        durationMinutes: Number(item.duracao),
        price: Number(item.preco),
      })
    }

    window.localStorage.removeItem('studio_s_procedimentos_demo_v1')
    const response = await procedureService.getAll()
    return extractList(response, 'procedures')
  } catch (error) {
    console.warn('Não foi possível migrar o catálogo antigo automaticamente:', error)
    return registrosAtuais
  }
}

async function migrarDisponibilidadeLocalSeNecessario(record) {
  if (record?.configured || typeof window === 'undefined') return record?.settings || {}

  try {
    const saved = JSON.parse(window.localStorage.getItem('studio_s_availability_v1') || 'null')
    if (!saved || typeof saved !== 'object') return record?.settings || {}

    const response = await availabilityService.update(saved)
    window.localStorage.removeItem('studio_s_availability_v1')
    return response?.data?.settings || saved
  } catch (error) {
    console.warn('Não foi possível migrar os horários antigos automaticamente:', error)
    return record?.settings || {}
  }
}

/* -------------------------------------------------------------------------- */
/* Estado da integração                                                       */
/* -------------------------------------------------------------------------- */

const clientes = ref([])
const agendamentos = ref([])

const carregando = ref(true)
const salvando = ref(false)
const erroCarregamento = ref('')

function procedimentosDoAgendamento(item) {
  if (Array.isArray(item.procedures) && item.procedures.length) {
    return item.procedures.map((procedure, index) => ({
      id: String(procedure.procedureId || procedure._id || `snapshot-${item._id}-${index}`),
      nome: procedure.name || 'Procedimento',
      categoria: procedure.category || 'Outros',
      duracao: Number(procedure.durationMinutes) || 0,
      preco: Number(procedure.price) || 0,
      legado: !procedure.procedureId,
    }))
  }

  // Registros antigos continuam editáveis mesmo antes da migração do catálogo.
  return [{
    id: `api-${item._id}`,
    nome: item.serviceName || 'Atendimento',
    categoria: 'Atendimento anterior',
    duracao: minutosEntre(item.startAt, item.endAt) || 30,
    preco: Number(item.price) || 0,
    legado: true,
  }]
}

function normalizarAgendamento(item) {
  const cliente = item.client && typeof item.client === 'object'
    ? item.client
    : null

  const id = String(item._id || item.id || '')
  const price = Number(item.price) || 0
  const paymentStatus = item.paymentStatus || 'pendente'

  return {
    id,
    clientId: String(cliente?._id || item.client || ''),
    cliente: cliente?.name || 'Cliente não informado',

    procedimentos: procedimentosDoAgendamento(item),
    servico: item.serviceName || 'Atendimento',

    obs: item.notes || '',
    status: item.status || 'agendado',

    inicio: item.startAt,
    fim: item.endAt,

    ajusteManual: false,
    valorTotal: price,

    // O backend atual só possui pago/pendente.
    valorPago: paymentStatus === 'pago' ? price : 0,
    paymentStatus,
    pagamentos: [],
  }
}

/* -------------------------------------------------------------------------- */
/* Carregamento de clientes e agendamentos                                    */
/* -------------------------------------------------------------------------- */

function extrairClienteDoAgendamento(item) {
  if (!item.client || typeof item.client !== 'object') return null

  const id = String(item.client._id || item.client.id || '')
  if (!id) return null

  return {
    ...item.client,
    _id: id,
    isActive: item.client.isActive ?? false,
  }
}

function incluirClientesHistoricos(listaClientes, listaAgendamentos) {
  const mapa = new Map(
    listaClientes.map((cliente) => [
      String(cliente._id || cliente.id),
      cliente,
    ]),
  )

  for (const appointment of listaAgendamentos) {
    const cliente = extrairClienteDoAgendamento(appointment)

    if (cliente && !mapa.has(cliente._id)) {
      mapa.set(cliente._id, {
        ...cliente,
        name: cliente.name || 'Cliente inativa',
        isActive: false,
      })
    }
  }

  return [...mapa.values()].sort((a, b) =>
    String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR'),
  )
}

async function atualizarAgendamentos() {
  const response = await appointmentService.getAll()
  const registros = extractList(response, 'appointments')

  agendamentos.value = registros.map(normalizarAgendamento)

  return registros
}

async function carregarDados() {
  carregando.value = true
  erroCarregamento.value = ''

  try {
    const [clientsResponse, appointmentsResponse, proceduresResponse, availabilityResponse] = await Promise.all([
      clientService.getAll({ includeInactive: 'false' }),
      appointmentService.getAll(),
      procedureService.getAll(),
      availabilityService.get(),
    ])

    const registrosClientes = extractList(clientsResponse, 'clients')
    const registrosAgendamentos = extractList(appointmentsResponse, 'appointments')
    let registrosProcedimentos = extractList(proceduresResponse, 'procedures')
    registrosProcedimentos = await migrarCatalogoLocal(registrosProcedimentos)

    clientes.value = incluirClientesHistoricos(registrosClientes, registrosAgendamentos)
    agendamentos.value = registrosAgendamentos.map(normalizarAgendamento)
    procedimentos.value = registrosProcedimentos.map(normalizarProcedimento)
    disponibilidade.value = await migrarDisponibilidadeLocalSeNecessario(availabilityResponse?.data)
  } catch (error) {
    console.error('Erro ao carregar a Agenda:', error)

    erroCarregamento.value = getErrorMessage(
      error,
      'Não foi possível carregar os dados da Agenda.',
    )
  } finally {
    carregando.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Status automáticos                                                         */
/* -------------------------------------------------------------------------- */

const agora = ref(new Date())
let timer = null

onMounted(() => {
  carregarDados()

  timer = window.setInterval(() => {
    agora.value = new Date()
  }, 30_000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

const STATUS = {
  andamento: {
    label: 'Em andamento',
    cor: '#F276B5',
    texto: '#29101F',
    classe: 'bg-pink-400/10 text-pink-200 ring-pink-300/20',
  },
  agendado: {
    label: 'Agendado',
    cor: '#E9B2D5',
    texto: '#29101F',
    classe: 'bg-fuchsia-300/10 text-fuchsia-200 ring-fuchsia-300/20',
  },
  concluido: {
    label: 'Concluído',
    cor: '#69D6B0',
    texto: '#09271E',
    classe: 'bg-emerald-400/10 text-emerald-200 ring-emerald-300/20',
  },
  cancelado: {
    label: 'Cancelado',
    cor: '#85808D',
    texto: '#17151B',
    classe: 'bg-zinc-400/10 text-zinc-300 ring-zinc-300/15',
  },
  encerrado: {
    label: 'Encerrado',
    cor: '#B1A0FF',
    texto: '#1F173B',
    classe: 'bg-violet-400/10 text-violet-200 ring-violet-300/20',
  },
}

function statusEfetivo(agendamento) {
  if (['cancelado', 'concluido', 'encerrado'].includes(agendamento.status)) {
    return agendamento.status
  }

  if (agendamento.status === 'andamento') {
    return 'andamento'
  }

  const inicio = new Date(agendamento.inicio)
  const fim = new Date(agendamento.fim)

  if (agora.value >= inicio && agora.value < fim) {
    return 'andamento'
  }

  if (agora.value >= fim) {
    return 'encerrado'
  }

  return 'agendado'
}

const lista = computed(() => agendamentos.value.map((item) => ({
  ...item,
  efetivo: statusEfetivo(item),
  saldo: Math.max(
    0,
    (Number(item.valorTotal) || 0) - (Number(item.valorPago) || 0),
  ),
})))

const emAndamento = computed(() =>
  lista.value.filter((item) => item.efetivo === 'andamento'),
)

const proximos = computed(() =>
  lista.value
    .filter((item) => item.efetivo === 'agendado')
    .sort((a, b) => new Date(a.inicio) - new Date(b.inicio)),
)

const historico = computed(() =>
  lista.value
    .filter((item) =>
      ['concluido', 'cancelado', 'encerrado'].includes(item.efetivo),
    )
    .sort((a, b) => new Date(b.inicio) - new Date(a.inicio)),
)

const hojeISO = computed(() => toDateKey(agora.value))

const resumo = computed(() => [
  {
    titulo: 'Em andamento',
    valor: emAndamento.value.length,
    descricao: 'Atendimentos acontecendo',
    icone: '◉',
    classe: 'text-pink-200',
  },
  {
    titulo: 'Próximos',
    valor: proximos.value.length,
    descricao: 'Na sua programação',
    icone: '↗',
    classe: 'text-violet-200',
  },
  {
    titulo: 'Hoje',
    valor: lista.value.filter((item) =>
      toDateKey(new Date(item.inicio)) === hojeISO.value &&
      item.efetivo !== 'cancelado',
    ).length,
    descricao: 'Agendamentos do dia',
    icone: '▦',
    classe: 'text-amber-100',
  },
  {
    titulo: 'No histórico',
    valor: historico.value.length,
    descricao: 'Atendimentos anteriores',
    icone: '✓',
    classe: 'text-emerald-200',
  },
])

/* -------------------------------------------------------------------------- */
/* Disponibilidade integrada à API                                            */
/* -------------------------------------------------------------------------- */

const filtros = reactive({
  andamento: true,
  agendado: true,
  concluido: true,
  cancelado: true,
  encerrado: true,
})

const calendarGridRef = ref(null)
const procedimentosModalAberto = ref(false)
const disponibilidadeModalAberto = ref(false)
const disponibilidade = ref({})
const limitesDeHorario = computed(() => getAvailabilityBounds(disponibilidade.value))

async function salvarDisponibilidade(novaConfiguracao) {
  try {
    salvando.value = true
    const response = await availabilityService.update(novaConfiguracao)
    disponibilidade.value = response?.data?.settings || novaConfiguracao
    disponibilidadeModalAberto.value = false
  } catch (error) {
    console.error('Erro ao salvar disponibilidade:', error)
    window.alert(getErrorMessage(error, 'Não foi possível salvar os horários.'))
  } finally {
    salvando.value = false
  }
}

function alternarFiltro(chave) {
  filtros[chave] = !filtros[chave]
}

/* -------------------------------------------------------------------------- */
/* Eventos do FullCalendar                                                    */
/* -------------------------------------------------------------------------- */

const eventos = computed(() =>
  lista.value
    .filter((item) => filtros[item.efetivo])
    .map((item) => ({
      id: String(item.id),
      title: `${item.cliente} · ${item.servico}`,
      start: item.inicio,
      end: item.fim,
      backgroundColor: STATUS[item.efetivo].cor,
      borderColor: STATUS[item.efetivo].cor,
      textColor: STATUS[item.efetivo].texto,
      classNames: item.efetivo === 'cancelado'
        ? ['fc-evento-cancelado']
        : [],
      extendedProps: {
        efetivo: item.efetivo,
        cliente: item.cliente,
        servico: item.servico,
        valorTotal: item.valorTotal,
        saldo: item.saldo,
      },
    })),
)

const calendarOptions = computed(() => ({
  initialView: 'dayGridMonth',
  headerToolbar: {
    left: 'prev,next today',
    center: 'title',
    right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek',
  },
  buttonText: {
    today: 'Hoje',
    month: 'Mês',
    week: 'Semana',
    day: 'Dia',
    list: 'Lista',
  },
  height: 'auto',
  contentHeight: 650,
  expandRows: true,
  fixedWeekCount: false,
  navLinks: true,
  nowIndicator: true,
  dayMaxEvents: 3,
  eventDisplay: 'block',
  eventTimeFormat: {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  },
  slotLabelFormat: {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  },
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
  clientId: '',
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
  const idsCatalogo = new Set(
    procedimentos.value.map((item) => String(item.id)),
  )

  const legados = (form.procedimentosLegados || []).filter(
    (item) => !idsCatalogo.has(String(item.id)),
  )

  return [...procedimentos.value, ...legados]
})

const procedimentosSelecionados = computed(() => {
  const mapa = new Map(
    procedimentosParaFormulario.value.map((item) => [
      String(item.id),
      item,
    ]),
  )

  return (form.procedimentoIds || [])
    .map((id) => mapa.get(String(id)))
    .filter(Boolean)
})

const duracaoCalculada = computed(() =>
  procedimentosSelecionados.value.reduce(
    (total, item) => total + (Number(item.duracao) || 0),
    0,
  ),
)

const valorCalculado = computed(() =>
  procedimentosSelecionados.value.reduce(
    (total, item) => total + (Number(item.preco) || 0),
    0,
  ),
)

const duracaoFinal = computed(() => {
  if (!form.data || !form.hora || !form.horaFim) return 0

  return minutosEntre(
    `${form.data}T${form.hora}:00`,
    `${form.data}T${form.horaFim}:00`,
  )
})

function atualizarHoraFimAutomaticamente() {
  if (
    form.ajusteManual ||
    !form.data ||
    !form.hora ||
    duracaoCalculada.value <= 0
  ) {
    return
  }

  form.horaFim = horaDepoisDe(
    form.data,
    form.hora,
    duracaoCalculada.value,
  )
}

watch(
  () => [form.data, form.hora, form.procedimentoIds.join('|')],
  atualizarHoraFimAutomaticamente,
)

function alternarProcedimento(id) {
  const chave = String(id)
  const selecionados = new Set(form.procedimentoIds.map(String))

  if (selecionados.has(chave)) {
    selecionados.delete(chave)
  } else {
    selecionados.add(chave)
  }

  form.procedimentoIds = [...selecionados]
  form.ajusteManual = false

  atualizarHoraFimAutomaticamente()
}

function abrirForm(agendamento = null, dataStr = null) {
  erro.value = ''

  if (agendamento) {
    const snapshots = (agendamento.procedimentos || [])
      .map((item) => ({ ...item }))

    Object.assign(form, {
      id: agendamento.id,
      clientId: String(agendamento.clientId || ''),
      cliente: agendamento.cliente,
      procedimentoIds: snapshots.map((item) => String(item.id)),
      procedimentosLegados: snapshots.filter(
        (item) =>
          item.legado ||
          !procedimentos.value.some(
            (catalogo) => String(catalogo.id) === String(item.id),
          ),
      ),
      data: toDateKey(new Date(agendamento.inicio)),
      hora: fmtHora(agendamento.inicio),
      horaFim: fmtHora(agendamento.fim),
      ajusteManual: false,
      obs: agendamento.obs || '',
      status: agendamento.status || 'agendado',
    })
  } else {
    const rawDate = dataStr ? String(dataStr) : toDateKey(new Date())

    Object.assign(form, formVazio(), {
      data: rawDate.slice(0, 10),
      hora: rawDate.length > 10 ? rawDate.slice(11, 16) : '09:00',
    })
  }

  fecharDetalhe()
  formAberto.value = true

  if (!agendamento) {
    atualizarHoraFimAutomaticamente()
  }
}

function fecharForm() {
  formAberto.value = false
  erro.value = ''
}

async function salvar() {
  if (salvando.value) return

  erro.value = ''

  const inicio = new Date(`${form.data}T${form.hora}:00`)
  const fim = new Date(`${form.data}T${form.horaFim}:00`)

  if (!form.clientId) {
    erro.value = 'Selecione uma cliente cadastrada.'
    return
  }

  if (!form.procedimentoIds.length || !procedimentosSelecionados.value.length) {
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

  const clienteSelecionada = clientes.value.find(
    (item) => String(item._id || item.id) === String(form.clientId),
  )

  if (!clienteSelecionada) {
    erro.value = 'A cliente selecionada não foi encontrada. Atualize a página.'
    return
  }

  const existente = agendamentos.value.find(
    (item) => String(item.id) === String(form.id),
  )

  const mudouCliente = !existente ||
    String(existente.clientId) !== String(form.clientId)

  if (mudouCliente && clienteSelecionada.isActive === false) {
    erro.value = 'Não é possível criar ou transferir um agendamento para uma cliente inativa.'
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

  const selecionados = procedimentosSelecionados.value
    .map((item) => ({ ...item }))

  // O backend consulta o catálogo e grava snapshots individuais dos procedimentos.
  const procedureIds = selecionados
    .filter((item) => !item.legado)
    .map((item) => String(item.id))

  const payload = {
    startAt: inicio.toISOString(),
    endAt: fim.toISOString(),
    status: form.status,
    paymentStatus: existente?.paymentStatus || 'pendente',
    notes: form.obs.trim(),
    includeLegacyProcedure: selecionados.some((item) => item.legado),
  }

  if (procedureIds.length) payload.procedureIds = procedureIds

  // Compatibilidade para um eventual cadastro antigo sem snapshot.
  if (!procedureIds.length && !payload.includeLegacyProcedure) {
    payload.serviceName = selecionados.map((item) => item.nome).join(' + ')
    payload.price = Number(valorCalculado.value.toFixed(2))
  }

  // Em uma edição, só envia client quando a cliente realmente mudou.
  // Isso permite editar registros antigos vinculados a clientes inativas.
  if (mudouCliente) {
    payload.client = form.clientId
  }

  salvando.value = true

  try {
    if (form.id !== null) {
      await appointmentService.update(form.id, payload)
    } else {
      await appointmentService.create({
        ...payload,
        client: form.clientId,
      })
    }

    await atualizarAgendamentos()

    fecharForm()
    calendarGridRef.value?.irParaData(inicio.toISOString())
  } catch (error) {
    console.error('Erro ao salvar agendamento:', error)

    erro.value = getErrorMessage(
      error,
      'Não foi possível salvar o agendamento.',
    )
  } finally {
    salvando.value = false
  }
}

/* -------------------------------------------------------------------------- */
/* Detalhes, status e pagamento                                                */
/* -------------------------------------------------------------------------- */

const detalheId = ref(null)

const detalhe = computed(() =>
  lista.value.find(
    (item) => String(item.id) === String(detalheId.value),
  ) || null,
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

async function alterarStatus(id, status) {
  try {
    await appointmentService.update(id, { status })
    await atualizarAgendamentos()
  } catch (error) {
    console.error('Erro ao alterar status:', error)

    erroCarregamento.value = getErrorMessage(
      error,
      'Não foi possível alterar o status do atendimento.',
    )
  }
}

async function registrarPagamento(id) {
  try {
    await appointmentService.update(id, {
      paymentStatus: 'pago',
    })

    await atualizarAgendamentos()
  } catch (error) {
    console.error('Erro ao atualizar pagamento:', error)

    erroCarregamento.value = getErrorMessage(
      error,
      'Não foi possível atualizar a situação do pagamento.',
    )
  }
}

async function remover(id) {
  if (!window.confirm('Tem certeza de que deseja excluir este agendamento?')) {
    return
  }

  try {
    await appointmentService.delete(id)

    agendamentos.value = agendamentos.value.filter(
      (item) => String(item.id) !== String(id),
    )

    fecharDetalhe()
  } catch (error) {
    console.error('Erro ao excluir agendamento:', error)

    erroCarregamento.value = getErrorMessage(
      error,
      'Não foi possível excluir o agendamento.',
    )
  }
}

/* -------------------------------------------------------------------------- */
/* Gerenciamento do catálogo pela API                                         */
/* -------------------------------------------------------------------------- */

async function salvarProcedimento(procedimento) {
  try {
    salvando.value = true
    const payload = {
      name: String(procedimento.nome || '').trim(),
      category: String(procedimento.categoria || 'Outros').trim(),
      durationMinutes: Number(procedimento.duracao),
      price: Number(procedimento.preco),
    }

    if (procedimento.id) await procedureService.update(procedimento.id, payload)
    else await procedureService.create(payload)

    const response = await procedureService.getAll()
    procedimentos.value = extractList(response, 'procedures').map(normalizarProcedimento)
  } catch (error) {
    console.error('Erro ao salvar procedimento:', error)
    window.alert(getErrorMessage(error, 'Não foi possível salvar o procedimento.'))
  } finally {
    salvando.value = false
  }
}

async function excluirProcedimento(id) {
  try {
    await procedureService.delete(id)
    procedimentos.value = procedimentos.value.filter((item) => String(item.id) !== String(id))
  } catch (error) {
    console.error('Erro ao excluir procedimento:', error)
    window.alert(getErrorMessage(error, 'Não foi possível remover o procedimento.'))
  }
}
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <!-- Fundo -->
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-1/4 h-[34rem] w-[34rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem] rounded-full bg-violet-700/10 blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem] rounded-full bg-rose-700/10 blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
      <CalendarHeader @novo-agendamento="abrirForm()" />

      <!-- Erro de comunicação -->
      <div
        v-if="erroCarregamento"
        class="flex flex-col gap-3 rounded-xl border border-rose-300/15 bg-rose-300/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between"
        role="alert"
      >
        <p class="text-xs leading-relaxed text-rose-200">
          {{ erroCarregamento }}
        </p>

        <button
          type="button"
          class="w-fit shrink-0 rounded-lg border border-rose-300/20 px-3 py-2 text-[10px] font-semibold text-rose-200 transition hover:bg-rose-300/10"
          @click="carregarDados"
        >
          Tentar novamente
        </button>
      </div>

      <!-- Carregamento -->
      <div
        v-if="carregando"
        class="rounded-xl border border-white/[0.07] bg-[#19121d] px-5 py-8 text-center"
      >
        <p class="text-xs text-zinc-400">
          Carregando agendamentos e clientes...
        </p>
      </div>

      <template v-else>
        <!-- Configurações -->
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
      </template>

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> GESTÃO DE ATENDIMENTOS</span>
        <span class="normal-case tracking-normal text-zinc-600">
          Agendamentos e clientes sincronizados com o banco de dados.
        </span>
      </footer>
    </div>

    <!-- Detalhes -->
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

    <!-- Cadastro e edição -->
    <CalendarFormModal
      :aberto="formAberto"
      :form="form"
      :erro="erro"
      :clientes="clientes"
      :salvando="salvando"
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

    <!-- Catálogo integrado -->
    <CalendarProceduresModal
      :aberto="procedimentosModalAberto"
      :procedimentos="procedimentos"
      :fmt-moeda="fmtMoeda"
      :salvando="salvando"
      @fechar="procedimentosModalAberto = false"
      @salvar="salvarProcedimento"
      @excluir="excluirProcedimento"
    />

    <!-- Disponibilidade integrada -->
    <CalendarAvailabilityModal
      :aberto="disponibilidadeModalAberto"
      :settings="disponibilidade"
      :salvando="salvando"
      @fechar="disponibilidadeModalAberto = false"
      @salvar="salvarDisponibilidade"
    />
  </main>
</template>
