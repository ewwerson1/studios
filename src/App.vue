
<script setup>
import { RouterView, useRoute } from 'vue-router'
import AsideMenu from './components/AsideMenuComponent.vue'

const route = useRoute()
</script>

<template>
  <div class="flex min-h-screen w-full flex-col md:flex-row">

    <!-- Conteúdo principal -->
    <main
      class="min-w-0 flex-1"
      :class="!route.meta.public ? 'pb-32 md:pb-0' : ''"
    >
      <RouterView />
    </main>

    <!-- Menu lateral / navegação inferior -->
    <AsideMenu
      v-if="!route.meta.public"
      class="
        fixed inset-x-0 bottom-0 z-50
        !h-auto !w-full !min-w-0
        md:sticky md:inset-auto md:top-0
        md:!h-screen md:!w-[280px] md:!min-w-[280px]
        md:shrink-0
      "
    />

  </div>
</template>
