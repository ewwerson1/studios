export const CLIENTS_STORAGE_KEY = 'studio_s_clients_v1'

export function loadClients() {
  try {
    const stored = localStorage.getItem(CLIENTS_STORAGE_KEY)
    if (!stored) return []

    const parsed = JSON.parse(stored)
    if (!Array.isArray(parsed)) return []

    return parsed.filter((client) => client && typeof client === 'object' && client.id)
  } catch (error) {
    console.warn('Não foi possível carregar os clientes salvos:', error)
    return []
  }
}

export function saveClients(clients) {
  try {
    localStorage.setItem(CLIENTS_STORAGE_KEY, JSON.stringify(clients))
    return true
  } catch (error) {
    console.error('Não foi possível salvar os clientes:', error)
    return false
  }
}

export function createClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `cliente-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

export function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 11)
  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

export function normalizeClient(client) {
  return {
    id: client.id,
    nome: String(client.nome || '').trim(),
    telefone: String(client.telefone || '').trim(),
    email: String(client.email || '').trim().toLowerCase(),
    nascimento: client.nascimento || '',
    cpf: String(client.cpf || '').trim(),
    endereco: String(client.endereco || '').trim(),
    contatoEmergencia: String(client.contatoEmergencia || '').trim(),
    observacoes: String(client.observacoes || '').trim(),
    anamnese: client.anamnese && typeof client.anamnese === 'object' ? client.anamnese : {},
    createdAt: client.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}
