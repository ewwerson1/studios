<script setup>
import { useRouter } from 'vue-router'
import { clearDemoSession } from '../../utils/studioSAuthDemo'

const router = useRouter()

function logout() {
  clearDemoSession()
  router.replace({ name: 'login' })
}
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-2 rounded-lg border border-white/[0.07] px-3 py-2 text-xs font-medium text-zinc-400 transition hover:border-rose-300/20 hover:bg-rose-400/[0.06] hover:text-rose-200"
    @click="logout"
  >
    <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/>
    </svg>
    Sair da conta
  </button>
</template>
