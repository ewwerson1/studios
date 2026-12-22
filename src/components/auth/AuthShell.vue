
<script setup>
import SiteLogo from '@/assets/images/SiteLogo.vue'

defineProps({
  eyebrow: {
    type: String,
    default: 'ÁREA ADMINISTRATIVA',
  },
  title: {
    type: String,
    default: 'Seu Studio, em boas mãos.',
  },
  description: {
    type: String,
    default: 'Um espaço reservado para cuidar da agenda, dos atendimentos e da gestão do Studio S.',
  },
})
</script>

<template>
  <main
    class="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#100b13] px-4 py-8 text-zinc-100 sm:px-6"
  >
    <!-- Background -->
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div class="absolute -left-48 -top-52 h-[35rem] w-[35rem] rounded-full bg-fuchsia-700/10 blur-[140px]"></div>
      <div class="absolute -right-44 top-[25%] h-[34rem] w-[34rem] rounded-full bg-violet-700/10 blur-[145px]"></div>
      <div class="absolute -bottom-56 left-[30%] h-[34rem] w-[34rem] rounded-full bg-rose-700/[0.09] blur-[150px]"></div>
    </div>

    <section
      class="grid w-full max-w-[1080px] overflow-hidden rounded-[28px] border border-white/[0.075] bg-[#17111a]/95 shadow-[0_35px_120px_rgba(0,0,0,0.42)] backdrop-blur-xl lg:min-h-[650px] lg:grid-cols-[0.92fr_1.08fr]"
    >
      <!-- Desktop sidebar -->
      <aside
        class="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] bg-gradient-to-br from-[#241522] via-[#1b121d] to-[#151018] p-10 lg:flex xl:p-12"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -right-28 top-24 h-80 w-80 rounded-full border border-[#d982b5]/10"
        ></div>

        <div
          aria-hidden="true"
          class="pointer-events-none absolute -right-12 top-40 h-48 w-48 rounded-full border border-[#d982b5]/10"
        ></div>

        <div
          aria-hidden="true"
          class="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#a94e83]/10 blur-3xl"
        ></div>

        <div class="relative z-10 flex items-center gap-3">
          <SiteLogo class="h-20 w-24 shrink-0 object-contain object-left" />

          <div>
            <p class="text-sm font-bold tracking-[0.24em] text-[#f4edf3]">
              STUDIO <span class="text-[#d982b5]">S</span>
            </p>

            <p class="mt-1 text-[9px] tracking-[0.2em] text-[#8e808e]">
              GESTÃO DE ATENDIMENTOS
            </p>
          </div>
        </div>

        <div class="relative z-10 max-w-sm">
          <div
            class="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d982b5]/15 bg-[#d982b5]/[0.06] px-3 py-1.5 text-[9px] font-semibold tracking-[0.17em] text-[#e9b6d2]"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-[#d982b5] shadow-[0_0_9px_rgba(217,130,181,.6)]"></span>
            {{ eyebrow }}
          </div>

          <h1
            class="text-[38px] font-semibold leading-[1.12] tracking-[-0.04em] text-[#f4edf3] xl:text-[44px]"
          >
            {{ title }}
          </h1>

          <p class="mt-5 max-w-xs text-sm leading-7 text-[#a99aa9]">
            {{ description }}
          </p>
        </div>

        <div
          class="relative z-10 flex items-center justify-between border-t border-white/[0.07] pt-5 text-[9px] tracking-[0.13em] text-[#766b77]"
        >
          <!--<span>STUDIO S · PAINEL DE GESTÃO</span>-->

          <span class="flex items-center gap-2 normal-case tracking-normal">
            <span class="h-1.5 w-1.5 rounded-full bg-[#d982b5]"></span>
            Acesso individual
          </span>
        </div>
      </aside>

      <!-- Form area -->
      <div
        class="flex min-w-0 flex-col justify-center px-5 py-8 sm:px-10 sm:py-10 lg:px-12 xl:px-16"
      >
        <!-- Mobile header with real logo -->
        <div class="mb-8 flex items-center gap-3 lg:hidden">
          <div
            class="flex h-14 w-16 shrink-0 items-center justify-center"
          >
            <SiteLogo class="block h-full w-full object-contain" />
          </div>

          <div class="min-w-0">
             <p class="text-[13px] font-bold tracking-[0.22em] text-[#f4edf3]"> 
              STUDIO <span class="text-[#d982b5]">S</span>
            </p> 

            <p class="mt-0.5 text-[8px] tracking-[0.18em] text-[#8e808e]">
              GESTÃO DE ATENDIMENTOS
            </p>
          </div>
        </div>

        <slot />

        <!-- Footer -->
        <footer
          class="mt-9 border-t border-white/[0.06] pt-4 text-center text-[9px] tracking-wide text-zinc-600"
        >
          © {{ new Date().getFullYear() }} Studio S · Acesso restrito à proprietária
        </footer>
      </div>
    </section>
  </main>
</template>
