/**
 * Autenticação demonstrativa do Studio S.
 *
 * Esta implementação mantém compatibilidade com o perfil já criado em:
 * localStorage['studio_s_profile_demo_v1']
 *
 * ATENÇÃO: serve somente para desenvolvimento local. Login, sessão, recuperação
 * e troca de senha de produção devem ser validados no backend.
 */

export const PROFILE_STORAGE_KEY = 'studio_s_profile_demo_v1'
export const AUTH_SESSION_KEY = 'studio_s_authenticated_demo_v1'
export const PBKDF2_ITERATIONS = 120000
export const SESSION_DURATION_MS = 12 * 60 * 60 * 1000

const DEFAULT_PROFILE = {
  fullName: 'Proprietária do Studio S',
  // E-mail fictício compatível com o módulo Perfil demonstrativo anterior.
  email: 'cliente@studio-s.example',
  phone: '',
  avatar: '',
  recoveryEmail: '',
  recoveryEmailVerified: false,
  // Hash PBKDF2-SHA256 da senha demonstrativa: StudioS@2026
  // Mantém compatibilidade com o módulo Perfil já fornecido.
  passwordSalt: '73747564696f2d732d64656d6f2d73616c742d32303236',
  passwordHash: '29cffef971b749e096039c103e6209b235aa2a8bfeaf43322cf20b79770dfb5a',
  passwordChangedAt: '',
  updatedAt: '',
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function ensureBrowserStorage() {
  if (typeof window === 'undefined' || !window.localStorage || !window.sessionStorage) {
    throw new Error('O armazenamento do navegador não está disponível.')
  }
}

function ensureCrypto() {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('A criptografia do navegador não está disponível. Use localhost ou HTTPS.')
  }
}

function hexToBytes(hex) {
  if (typeof hex !== 'string' || !/^(?:[0-9a-f]{2})+$/i.test(hex)) {
    throw new Error('Os dados de segurança da conta estão inválidos.')
  }

  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')
}

export async function derivePasswordHash(password, saltHex) {
  ensureCrypto()

  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits'],
  )

  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: hexToBytes(saltHex),
    iterations: PBKDF2_ITERATIONS,
    hash: 'SHA-256',
  }, material, 256)

  return bytesToHex(bits)
}

export function createPasswordSalt() {
  ensureCrypto()
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  return bytesToHex(salt)
}

/** Cria a conta demonstrativa somente quando ainda não existe perfil salvo. */
export function getDemoProfile() {
  ensureBrowserStorage()

  try {
    const stored = localStorage.getItem(PROFILE_STORAGE_KEY)

    if (!stored) {
      const initialProfile = { ...DEFAULT_PROFILE }
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(initialProfile))
      return initialProfile
    }

    const parsed = JSON.parse(stored)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Os dados salvos do perfil não possuem um formato válido.')
    }

    // Preenche apenas campos ausentes. Os dados já salvos pelo módulo Perfil
    // (e-mail, foto, telefone, senha e e-mail de recuperação) são preservados.
    const profile = { ...DEFAULT_PROFILE, ...parsed }

    // Corrige o nome-padrão antigo do pacote de Perfil, sem substituir um nome
    // que a proprietária já tenha escolhido.
    if (profile.fullName === 'Cliente Studio S') {
      profile.fullName = 'Proprietária do Studio S'
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    }

    return profile
  } catch (error) {
    console.error('Não foi possível carregar o perfil demonstrativo:', error)
    throw error instanceof SyntaxError
      ? new Error('Os dados locais do perfil estão corrompidos. Limpe os dados demonstrativos e tente novamente.')
      : error
  }
}

export function saveDemoProfile(profile) {
  ensureBrowserStorage()

  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('Não foi possível salvar os dados do perfil.')
  }

  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    return profile
  } catch (error) {
    console.error('Não foi possível salvar o perfil demonstrativo:', error)
    throw new Error('Não foi possível salvar os dados no navegador.')
  }
}

export async function verifyDemoPassword(password, profile = getDemoProfile()) {
  if (!profile?.passwordSalt || !profile?.passwordHash) return false

  const candidate = await derivePasswordHash(password, profile.passwordSalt)
  return candidate === profile.passwordHash
}

export async function signInDemo(email, password) {
  const profile = getDemoProfile()
  if (normalizeEmail(email) !== normalizeEmail(profile.email)) return false
  return verifyDemoPassword(password, profile)
}

export function createDemoSession(email) {
  ensureBrowserStorage()

  try {
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
      email: normalizeEmail(email),
      authenticatedAt: new Date().toISOString(),
    }))
  } catch (error) {
    console.error('Não foi possível iniciar a sessão:', error)
    throw new Error('Não foi possível iniciar a sessão neste navegador.')
  }
}

export function isDemoAuthenticated() {
  try {
    if (typeof window === 'undefined') return false

    const session = JSON.parse(sessionStorage.getItem(AUTH_SESSION_KEY) || 'null')
    if (!session?.email || !session?.authenticatedAt) return false

    const profile = getDemoProfile()
    if (normalizeEmail(session.email) !== normalizeEmail(profile.email)) {
      clearDemoSession()
      return false
    }

    const issuedAt = new Date(session.authenticatedAt).getTime()
    if (!Number.isFinite(issuedAt)) {
      clearDemoSession()
      return false
    }

    const valid = Date.now() >= issuedAt && Date.now() - issuedAt < SESSION_DURATION_MS
    if (!valid) clearDemoSession()
    return valid
  } catch {
    return false
  }
}

export function clearDemoSession() {
  try {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(AUTH_SESSION_KEY)
    }
  } catch (error) {
    console.warn('Não foi possível encerrar a sessão demonstrativa:', error)
  }
}

export function getRecoveryDestination() {
  const profile = getDemoProfile()
  const destination = normalizeEmail(profile.recoveryEmail)

  if (!destination || !profile.recoveryEmailVerified) return null
  if (destination === normalizeEmail(profile.email)) return null

  return destination
}

export function maskEmail(email) {
  const value = normalizeEmail(email)
  const [name, domain] = value.split('@')
  if (!name || !domain) return 'e-mail cadastrado'

  const visibleName = name.slice(0, Math.min(2, name.length))
  const maskedName = `${visibleName}${'•'.repeat(Math.max(2, name.length - visibleName.length))}`
  const [domainName, ...domainParts] = domain.split('.')
  const visibleDomain = domainName.slice(0, 1)
  const maskedDomain = `${visibleDomain}${'•'.repeat(Math.max(2, domainName.length - 1))}`

  return `${maskedName}@${maskedDomain}.${domainParts.join('.')}`
}

export function createDemoVerificationCode() {
  ensureCrypto()
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return String(values[0] % 1_000_000).padStart(6, '0')
}

/** Redefine a senha sem exigir a senha anterior, após validar o código local. */
export async function resetDemoPassword(newPassword) {
  const profile = getDemoProfile()
  const newSalt = createPasswordSalt()
  const newHash = await derivePasswordHash(newPassword, newSalt)
  const now = new Date().toISOString()

  const updatedProfile = {
    ...profile,
    passwordSalt: newSalt,
    passwordHash: newHash,
    passwordChangedAt: now,
    updatedAt: now,
  }

  saveDemoProfile(updatedProfile)
  clearDemoSession()
  return updatedProfile
}
