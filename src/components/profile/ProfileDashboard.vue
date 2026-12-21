<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import profileService from '../../services/profileService.js'
import ProfileHero from './ProfileHero.vue'
import ProfilePersonalInfo from './ProfilePersonalInfo.vue'
import ProfileSecurity from './ProfileSecurity.vue'
import ProfileRecoveryEmail from './ProfileRecoveryEmail.vue'
import AuthLogoutButton from '../auth/AuthLogoutButton.vue'

const emptyProfile = () => ({
  id: '',
  fullName: '',
  email: '',
  phone: '',
  avatarUrl: '',
  recoveryEmail: '',
  recoveryEmailVerified: false,
  passwordChangedAt: '',
  createdAt: '',
  updatedAt: '',
})

const profile = ref(emptyProfile())
const loading = ref(true)
const pageError = ref('')
const toast = ref({ message: '', type: 'success' })
const busyPersonal = ref(false)
const busyPassword = ref(false)
const busyRecovery = ref(false)
const securityRef = ref(null)
let toastTimer = null

const formattedUpdatedAt = computed(() => formatDateTime(profile.value.updatedAt))
const formattedPasswordChangedAt = computed(() => formatDateTime(profile.value.passwordChangedAt))

function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback
}

function normalizeProfile(data = {}) {
  return {
    id: String(data.id || data._id || ''),
    fullName: data.name || data.fullName || '',
    email: data.email || '',
    phone: data.phone || '',
    avatarUrl: data.avatarUrl || '',
    recoveryEmail: data.recoveryEmail || '',
    recoveryEmailVerified: Boolean(data.recoveryEmailVerified),
    pendingRecoveryEmail: data.recoveryEmailPending || '',
    passwordChangedAt: data.passwordChangedAt || '',
    createdAt: data.createdAt || '',
    updatedAt: data.updatedAt || '',
  }
}

function notify(message, type = 'success') {
  toast.value = { message, type }
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = { message: '', type: 'success' }
  }, 4500)
}

async function loadProfile() {
  loading.value = true
  pageError.value = ''

  try {
    const response = await profileService.getProfile()
    const data = response?.data?.profile
    if (!data) throw new Error('A API não retornou os dados do perfil.')
    profile.value = normalizeProfile(data)
  } catch (error) {
    console.error('Erro ao carregar perfil:', error)
    pageError.value = getErrorMessage(error, 'Não foi possível carregar os dados do perfil.')
  } finally {
    loading.value = false
  }
}

async function updateProfile(payload, successMessage) {
  const response = await profileService.updateProfile(payload)
  const data = response?.data?.profile
  if (!data) throw new Error('A API não retornou o perfil atualizado.')
  profile.value = normalizeProfile(data)
  notify(successMessage)
}

async function savePersonalInfo(fields) {
  busyPersonal.value = true

  try {
    const emailChanged = fields.email !== String(profile.value.email || '').toLowerCase()

    if (emailChanged && !fields.currentPassword) {
      notify('Informe sua senha atual para alterar o e-mail principal.', 'error')
      return
    }

    await updateProfile({
      name: fields.fullName,
      email: fields.email,
      phone: fields.phone,
      currentPassword: fields.currentPassword || '',
    }, 'Informações do perfil atualizadas com sucesso.')
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error)
    notify(getErrorMessage(error, 'Não foi possível atualizar o perfil.'), 'error')
  } finally {
    busyPersonal.value = false
  }
}

async function requestRecoveryEmailCode(email) {
  busyRecovery.value = true

  try {
    const response = await profileService.requestRecoveryEmailCode(email)
    const result = response?.data || {}

    if (result.alreadyVerified) {
      profile.value.recoveryEmail = result.recoveryEmail || email
      profile.value.recoveryEmailVerified = true
      profile.value.pendingRecoveryEmail = ''
      notify(result.message || 'Este e-mail já está verificado.')
      return
    }

    profile.value.pendingRecoveryEmail = result.pendingEmail || email
    notify(result.message || `Enviamos um código de verificação para ${email}.`)
  } catch (error) {
    console.error('Erro ao solicitar código de recuperação:', error)
    notify(getErrorMessage(error, 'Não foi possível enviar o código de verificação.'), 'error')
  } finally {
    busyRecovery.value = false
  }
}

async function verifyRecoveryEmailCode(code) {
  busyRecovery.value = true

  try {
    const response = await profileService.verifyRecoveryEmailCode(code)
    const updatedProfile = response?.data?.profile

    if (!updatedProfile) throw new Error('A API não retornou o perfil após a verificação.')

    profile.value = normalizeProfile(updatedProfile)
    notify(response?.data?.message || 'E-mail de recuperação verificado com sucesso.')
  } catch (error) {
    console.error('Erro ao verificar e-mail de recuperação:', error)
    notify(getErrorMessage(error, 'Não foi possível verificar o código.'), 'error')
  } finally {
    busyRecovery.value = false
  }
}

async function cancelRecoveryEmailCode() {
  busyRecovery.value = true

  try {
    const response = await profileService.cancelRecoveryEmailCode()
    profile.value.pendingRecoveryEmail = ''
    notify(response?.data?.message || 'Solicitação de verificação cancelada.')
  } catch (error) {
    console.error('Erro ao cancelar verificação:', error)
    notify(getErrorMessage(error, 'Não foi possível cancelar a verificação.'), 'error')
  } finally {
    busyRecovery.value = false
  }
}

async function changePassword(payload) {
  busyPassword.value = true

  try {
    const response = await profileService.changePassword(payload)
    const result = response?.data || {}
    profile.value.passwordChangedAt = result.passwordChangedAt || new Date().toISOString()
    notify(result.message || 'Senha atualizada com sucesso.')
    securityRef.value?.clearForm()
  } catch (error) {
    console.error('Erro ao alterar senha:', error)
    notify(getErrorMessage(error, 'Não foi possível atualizar a senha.'), 'error')
  } finally {
    busyPassword.value = false
  }
}

onMounted(loadProfile)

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
            <p class="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">Gerencie suas informações pessoais e a segurança da conta da proprietária.</p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <span class="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-300/[0.05] px-3 py-1.5 text-[10px] text-emerald-100/75">
              <span class="h-1.5 w-1.5 rounded-full bg-emerald-200"></span>
              Conta conectada
            </span>
            <AuthLogoutButton />
          </div>
        </div>

        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/[0.07] pb-4 text-[10px] text-zinc-600">
          <span>Conta individual da proprietária</span>
          <span class="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block"></span>
          <span>Sem criação de novos usuários</span>
          <template v-if="formattedUpdatedAt">
            <span class="hidden h-1 w-1 rounded-full bg-zinc-700 sm:block"></span>
            <span>Última atualização: {{ formattedUpdatedAt }}</span>
          </template>
        </div>
      </header>

      <div v-if="loading" class="rounded-2xl border border-white/[0.07] bg-[#19121d]/85 px-5 py-10 text-center">
        <div class="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-[#d982b5]/20 border-t-[#d982b5]"></div>
        <p class="text-xs text-zinc-400">Carregando dados do perfil...</p>
      </div>

      <div v-else-if="pageError" class="rounded-2xl border border-rose-300/15 bg-rose-400/[0.045] p-5">
        <p class="text-sm font-semibold text-rose-200">Não foi possível carregar seu perfil</p>
        <p class="mt-1 text-xs leading-relaxed text-rose-200/70">{{ pageError }}</p>
        <button type="button" class="mt-4 rounded-lg border border-rose-300/20 px-3 py-2 text-xs font-semibold text-rose-100 transition hover:bg-rose-300/10" @click="loadProfile">Tentar novamente</button>
      </div>

      <template v-else>
        <ProfileHero :profile="profile" />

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
          :primary-email="profile.email"
          :pending-email="profile.pendingRecoveryEmail"
          :busy="busyRecovery"
          @request-code="requestRecoveryEmailCode"
          @verify-code="verifyRecoveryEmailCode"
          @cancel="cancelRecoveryEmailCode"
        />

        <div class="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
          <div class="flex items-start gap-3">
            <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-300/10 text-violet-100">ⓘ</span>
            <div>
              <p class="text-xs font-semibold text-zinc-200">Sobre a segurança do perfil</p>
              <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
                O código de verificação é enviado pelo servidor, expira em 10 minutos e tem limite de tentativas. A foto exibida é genérica e pode ser substituída pela URL definida em ProfileHero.vue; o envio de fotos próprias exige um serviço de armazenamento de imagens.
              </p>
            </div>
          </div>
        </div>
      </template>

      <footer class="flex flex-col gap-2 border-t border-white/[0.06] pt-4 text-[9px] font-medium tracking-[0.13em] text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
        <span>STUDIO S <b class="text-pink-400">•</b> PERFIL E SEGURANÇA</span>
        <span class="normal-case tracking-normal text-zinc-600">Informações sincronizadas com a conta da proprietária.</span>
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
      <div
        v-if="toast.message"
        class="fixed bottom-5 right-5 z-50 flex max-w-[min(92vw,420px)] items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-xl"
        :class="toast.type === 'error' ? 'border-rose-300/20 bg-[#27151e]/95 text-rose-100' : 'border-emerald-300/20 bg-[#15231e]/95 text-emerald-100'"
      >
        <span class="mt-0.5 text-sm">{{ toast.type === 'error' ? '!' : '✓' }}</span>
        <p class="text-xs leading-relaxed">{{ toast.message }}</p>
        <button type="button" class="ml-2 text-current/60 transition hover:text-current" aria-label="Fechar aviso" @click="toast.message = ''">×</button>
      </div>
    </Transition>
  </main>
</template>
