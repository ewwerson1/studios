
<script setup>
import { RouterView, useRoute } from 'vue-router'
import AsideMenu from './components/AsideMenuComponent.vue'

const route = useRoute()
</script>

<template>
  <div class="flex min-h-screen w-full">
    <!-- Menu lateral: oculto nas páginas públicas -->
    <AsideMenu
      v-if="!route.meta.public"
      class="min-w-[280px]"
    />

    <!-- Conteúdo principal -->
    <main class="min-w-0 flex-1">
      <RouterView />
    </main>
  </div>
</template>
