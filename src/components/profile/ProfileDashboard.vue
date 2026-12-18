<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import ProfileHero from './ProfileHero.vue'
import ProfilePersonalInfo from './ProfilePersonalInfo.vue'
import ProfileSecurity from './ProfileSecurity.vue'
import ProfileRecoveryEmail from './ProfileRecoveryEmail.vue'
import AuthLogoutButton from '../auth/AuthLogoutButton.vue'

const PROFILE_STORAGE_KEY = 'studio_s_profile_demo_v1'
const PBKDF2_ITERATIONS = 120000

// Conta fictícia única para testar a interface enquanto a autenticação real não é integrada.
// Senha inicial da demonstração: StudioS@2026
const DEFAULT_PROFILE = {
  fullName: 'Cliente Studio S',
  email: 'cliente@studio-s.example',
  phone: '',
  avatar: '',
  recoveryEmail: '',
  recoveryEmailVerified: false,
  passwordSalt: '73747564696f2d732d64656d6f2d73616c742d32303236',
  passwordHash: '29cffef971b749e096039c103e6209b235aa2a8bfeaf43322cf20b79770dfb5a',
  passwordChangedAt: '',
  updatedAt: '',
}

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || 'null')
    return saved && typeof saved === 'object'
      ? { ...DEFAULT_PROFILE, ...saved }
      : { ...DEFAULT_PROFILE }
  } catch (error) {
    console.warn('Não foi possível carregar o perfil demonstrativo:', error)
    return { ...DEFAULT_PROFILE }
  }
}

const profile = ref(loadProfile())
const toast = ref({ message: '', type: 'success' })
const busyPersonal = ref(false)
const busyPassword = ref(false)
const busyRecovery = ref(false)
const pendingRecoveryEmail = ref('')
const recoveryCode = ref('')
const recoveryCodeExpiresAt = ref(0)
const demoRecoveryCode = ref('')
const securityRef = ref(null)
let toastTimer = null

const formattedUpdatedAt = computed(() => formatDateTime(profile.value.updatedAt))
const formattedPasswordChangedAt = computed(() => formatDateTime(profile.value.passwordChangedAt))

function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function notify(message, type = 'success') {
  toast.value = { message, type }
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = { message: '', type: 'success' }
  }, 4500)
}

function persistProfile(nextProfile, successMessage = '') {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile))
    profile.value = nextProfile
    if (successMessage) notify(successMessage)
    return true
  } catch (error) {
    console.error('Não foi possível salvar o perfil no navegador:', error)
    notify('Não foi possível salvar. A imagem pode ser grande demais para o armazenamento local.', 'error')
    return false
  }
}

function saveProfileFields(fields, message) {
  const next = {
    ...profile.value,
    ...fields,
    updatedAt: new Date().toISOString(),
  }
  return persistProfile(next, message)
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2)
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16)
  }
  return bytes
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)].map((value) => value.toString(16).padStart(2, '0')).join('')
}

async function derivePasswordHash(password, saltHex) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('A criptografia do navegador não está disponível. Acesse o projeto por localhost ou HTTPS.')
  }
  const material = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    salt: hexToBytes(saltHex),
    iterations: PBKDF2_ITERATIONS,
    hash: 'SHA-256',
  }, material, 256)
  return bytesToHex(bits)
}

function createSalt() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Não foi possível gerar uma chave segura neste navegador.')
  }
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  return bytesToHex(salt)
}

async function verifyPassword(password) {
  const candidate = await derivePasswordHash(password, profile.value.passwordSalt)
  return candidate === profile.value.passwordHash
}

async function savePersonalInfo(fields) {
  busyPersonal.value = true
  try {
    const emailChanged = fields.email !== String(profile.value.email || '').toLowerCase()
    if (emailChanged) {
      if (!fields.currentPassword) {
        notify('Informe sua senha atual para alterar o e-mail principal.', 'error')
        return
      }
      if (!(await verifyPassword(fields.currentPassword))) {
        notify('A senha atual está incorreta. O e-mail não foi alterado.', 'error')
        return
      }
    }

    const { currentPassword, ...safeFields } = fields
    if (saveProfileFields(safeFields, 'Informações do perfil atualizadas com sucesso.')) {
      // A referência atualizada faz o formulário refletir imediatamente os dados salvos.
    }
  } catch (error) {
    notify(error.message || 'Não foi possível validar a senha.', 'error')
  } finally {
    busyPersonal.value = false
  }
}

function savePhoto(dataUrl) {
  saveProfileFields({ avatar: dataUrl }, dataUrl ? 'Foto do perfil atualizada.' : 'Foto do perfil removida.')
}

async function changePassword(payload) {
  busyPassword.value = true
  try {
    if (!(await verifyPassword(payload.currentPassword))) {
      notify('A senha atual está incorreta.', 'error')
      return
    }
    const salt = createSalt()
    const hash = await derivePasswordHash(payload.newPassword, salt)
    const saved = saveProfileFields({
      passwordSalt: salt,
      passwordHash: hash,
      passwordChangedAt: new Date().toISOString(),
    }, 'Senha atualizada com sucesso nesta demonstração.')
    if (saved) securityRef.value?.clearForm()
  } catch (error) {
    notify(error.message || 'Não foi possível atualizar a senha.', 'error')
  } finally {
    busyPassword.value = false
  }
}

function createDemoCode() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Não foi possível gerar o código demonstrativo neste navegador.')
  }
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return String(values[0] % 1_000_000).padStart(6, '0')
}

function requestRecoveryCode(email) {
  busyRecovery.value = true
  try {
    if (email === String(profile.value.email || '').toLowerCase()) {
      notify('Use um e-mail diferente do endereço principal da conta.', 'error')
      return
    }
    pendingRecoveryEmail.value = email
    recoveryCode.value = createDemoCode()
    demoRecoveryCode.value = recoveryCode.value
    recoveryCodeExpiresAt.value = Date.now() + 10 * 60 * 1000
    notify('Código demonstrativo gerado. Nenhum e-mail foi enviado.', 'info')
  } catch (error) {
    notify(error.message || 'Não foi possível gerar o código.', 'error')
  } finally {
    busyRecovery.value = false
  }
}

function verifyRecoveryCode(code) {
  busyRecovery.value = true
  try {
    if (!recoveryCode.value || Date.now() > recoveryCodeExpiresAt.value) {
      recoveryCode.value = ''
      demoRecoveryCode.value = ''
      notify('O código expirou. Solicite um novo código.', 'error')
      return
    }
    if (code !== recoveryCode.value) {
      notify('Código incorreto. Confira os números e tente novamente.', 'error')
      return
    }

    const saved = saveProfileFields({
      recoveryEmail: pendingRecoveryEmail.value,
      recoveryEmailVerified: true,
    }, 'E-mail de recuperação verificado e salvo.')

    if (saved) {
      recoveryCode.value = ''
      demoRecoveryCode.value = ''
      pendingRecoveryEmail.value = ''
      recoveryCodeExpiresAt.value = 0
    }
  } finally {
    busyRecovery.value = false
  }
}

function cancelRecoveryEdit() {
  pendingRecoveryEmail.value = ''
  recoveryCode.value = ''
  demoRecoveryCode.value = ''
  recoveryCodeExpiresAt.value = 0
}

function handlePhotoError(message) {
  notify(message, 'error')
}

onBeforeUnmount(() => {
  if (toastTimer) window.clearTimeout(toastTimer)
})
</script>

<template>
  <main class="relative isolate min-h-screen overflow-hidden bg-[#100b13] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8 lg:py-9">
    <div aria-hidden="true" class="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div class="absolute -top-48 left-1/4 h-[34rem] w-[34rem] rounded-full bg-fuchsia-700/10 blur-[130px]"></div>
      <div class="absolute right-[-12rem] top-[35%] h-[30rem] w-[30rem] rounded-full bg-violet-700/10 blur-[130px]"></div>
      <div class="absolute bottom-[-18rem] left-[-10rem] h-[32rem] w-[32rem] rounded-full bg-rose-700/10 blur-[140px]"></div>
    </div>

    <div class="mx-auto flex w-full max-w-[1450px] flex-col gap-6">
      <header class="flex flex-col gap-3">
        <div class="flex items-center gap-2 text-[9px] font-bold tracking-[0.22em] text-[#c58aaa]">
          <span class="h-2 w-2 rounded-full bg-[#e77fba] shadow-[0_0_12px_rgba(231,127,186,0.65)]"></span>
          STUDIO S · CONFIGURAÇÕES DA CONTA
        </div>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 class="text-3xl font-semibold tracking-tight text-zinc-100 sm:text-[2.15rem]">Meu perfil<span class="text-[#d982b5]">.</span></h1>
            <p class="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">Gerencie suas informações pessoais, sua senha e os meios de recuperação da sua conta.</p>
          </div>
         <div class="flex flex-wrap items-center gap-3">
          <span class="inline-flex w-fit items-center gap-2 rounded-full border border-amber-300/10 bg-amber-300/[0.05] px-3 py-1.5 text-[10px] text-amber-100/75">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-200"></span>
            Ambiente demonstrativo
          </span>

          <AuthLogoutButton />
        </div>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/[0.07] pb-4 text-[10px] text-zinc-600">
          <span>Conta individual</span>
          <span class="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block"></span>
          <span>Sem criação de novos usuários</span>
          <span v-if="formattedUpdatedAt" class="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block"></span>
          <span v-if="formattedUpdatedAt">Última atualização: {{ formattedUpdatedAt }}</span>
        </div>
      </header>

      <ProfileHero
        :profile="profile"
        @photo-change="savePhoto"
        @photo-error="handlePhotoError"
      />

      <div class="grid min-w-0 grid-cols-1 items-start gap-5 2xl:grid-cols-2 2xl:gap-6">
        <ProfilePersonalInfo
          :profile="profile"
          :busy="busyPersonal"
          @save="savePersonalInfo"
        />
        <ProfileSecurity
          ref="securityRef"
          :password-changed-at="formattedPasswordChangedAt"
          :busy="busyPassword"
          @change-password="changePassword"
        />
      </div>

      <ProfileRecoveryEmail
        :recovery-email="profile.recoveryEmail"
        :verified="profile.recoveryEmailVerified"
        :pending-email="pendingRecoveryEmail"
        :code-sent="Boolean(recoveryCode)"
        :demo-code="demoRecoveryCode"
        :busy="busyRecovery"
        @request-code="requestRecoveryCode"
        @verify-code="verifyRecoveryCode"
        @cancel="cancelRecoveryEdit"
      />

      <div class="rounded-2xl border border-amber-300/10 bg-amber-300/[0.035] p-4 sm:p-5">
        <div class="flex items-start gap-3">
          <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-300/10 text-amber-100">ⓘ</span>
          <div>
            <p class="text-xs font-semibold text-amber-100/90">Sobre esta versão demonstrativa</p>
            <p class="mt-1 text-[11px] leading-relaxed text-amber-100/55">
              Os dados do perfil ficam no localStorage deste navegador. A troca de senha usa hash local apenas para simular a experiência; não substitui autenticação no servidor. O código de recuperação é exibido na tela e não é enviado por e-mail. Antes de disponibilizar para a cliente, conecte essas ações à API, envie os códigos pelo servidor e armazene senhas com hash seguro no backend.
            </p>
          </div>
        </div>
      </div>

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> PERFIL E SEGURANÇA</span>
        <span class="normal-case tracking-normal text-zinc-600">Conta demonstrativa · Dados salvos neste navegador.</span>
      </footer>
    </div>

    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div v-if="toast.message" class="fixed bottom-5 right-5 z-50 flex max-w-[min(92vw,420px)] items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-xl" :class="toast.type === 'error' ? 'border-rose-300/20 bg-[#27151e]/95 text-rose-100' : toast.type === 'info' ? 'border-violet-300/20 bg-[#211729]/95 text-violet-100' : 'border-emerald-300/20 bg-[#15231e]/95 text-emerald-100'">
        <span class="mt-0.5 text-sm">{{ toast.type === 'error' ? '!' : toast.type === 'info' ? 'i' : '✓' }}</span>
        <p class="text-xs leading-relaxed">{{ toast.message }}</p>
        <button type="button" class="ml-2 text-current/60 transition hover:text-current" aria-label="Fechar aviso" @click="toast.message = ''">×</button>
      </div>
    </Transition>
  </main>
</template>
