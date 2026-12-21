<script setup>
defineProps({
  name: { type: String, default: '' },
  phone: { type: String, default: '' },
  suggestions: { type: Array, default: () => [] },
  selectedClientId: { type: [String, Number], default: '' },
  error: { type: String, default: '' },
  whatsappConsent: { type: Boolean, default: false },
})

const emit = defineEmits([
  'name-input',
  'phone-input',
  'select-client',
  'clear-client',
  'whatsapp-consent',
])
</script>

<template>
  <section class="rounded-2xl border border-white/[0.07] bg-[#17111a]/85 p-4 sm:p-5">
    <div class="mb-4">
      <p class="text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
        Seus dados
      </p>

      <h3 class="mt-1 text-sm font-semibold text-zinc-100">
        Quem vai receber o atendimento?
      </h3>

      <p class="mt-1 text-[11px] leading-relaxed text-zinc-500">
        Precisamos apenas do nome completo e telefone para identificar seu cadastro e organizar o atendimento.
      </p>
    </div>

    <div class="space-y-4">
      <div class="relative">
        <label
          for="booking-name"
          class="mb-2 block text-[11px] font-medium text-zinc-400"
        >
          Nome completo
        </label>

        <input
          id="booking-name"
          :value="name"
          type="text"
          autocomplete="name"
          maxlength="100"
          placeholder="Ex.: MARIA DA SILVA"
          class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-3.5 py-3 text-sm uppercase text-zinc-100 outline-none transition placeholder:normal-case placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10"
          @input="emit('name-input', $event.target.value)"
        />

        <div
          v-if="suggestions.length && !selectedClientId"
          class="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-white/10 bg-[#211824] shadow-2xl"
        >
          <p class="px-3.5 py-2 text-[9px] font-bold uppercase tracking-[0.13em] text-zinc-500">
            Cadastro encontrado
          </p>

          <button
            v-for="client in suggestions"
            :key="client.id"
            type="button"
            class="flex w-full items-center justify-between border-t border-white/[0.05] px-3.5 py-3 text-left transition hover:bg-[#d982b5]/[0.08]"
            @click="emit('select-client', client)"
          >
            <span>
              <span class="block text-xs font-semibold text-zinc-200">
                {{ client.nome }}
              </span>

              <span class="mt-0.5 block text-[10px] text-zinc-500">
                Usar cadastro existente
              </span>
            </span>

            <span class="text-[#d982b5]">↗</span>
          </button>
        </div>

        <div
          v-if="selectedClientId"
          class="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-300/10 bg-emerald-300/[0.04] px-3 py-2"
        >
          <span class="text-[10px] text-emerald-100/75">
            Cadastro encontrado. Telefone associado preenchido.
          </span>

          <button
            type="button"
            class="shrink-0 text-[10px] font-semibold text-[#e5add0] hover:text-white"
            @click="emit('clear-client')"
          >
            Alterar
          </button>
        </div>
      </div>

      <div>
        <label
          for="booking-phone"
          class="mb-2 block text-[11px] font-medium text-zinc-400"
        >
          Telefone / WhatsApp
        </label>

        <input
          id="booking-phone"
          :value="phone"
          type="tel"
          inputmode="tel"
          autocomplete="tel"
          maxlength="15"
          placeholder="(00) 00000-0000"
          :readonly="Boolean(selectedClientId)"
          class="w-full rounded-xl border border-white/[0.085] bg-[#100b13]/85 px-3.5 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-700 focus:border-[#d982b5]/45 focus:ring-2 focus:ring-[#d982b5]/10 read-only:cursor-not-allowed read-only:opacity-75"
          @input="emit('phone-input', $event.target.value)"
        />

        <p class="mt-1.5 text-[10px] text-zinc-600">
          O telefone identifica seu cadastro e evita registros duplicados.
        </p>
      </div>

      <!-- Consentimento opcional para receber a confirmação pelo WhatsApp. -->
      <label
        class="flex cursor-pointer items-start gap-3 rounded-xl border border-[#d982b5]/15 bg-[#d982b5]/[0.045] p-3.5 transition hover:bg-[#d982b5]/[0.075]"
      >
        <input
          type="checkbox"
          :checked="whatsappConsent"
          class="mt-0.5 h-4 w-4 shrink-0 accent-[#d982b5]"
          @change="emit('whatsapp-consent', $event.target.checked)"
        />

        <span class="text-[11px] leading-relaxed text-zinc-300">
          Autorizo o Studio S a enviar a confirmação e informações relacionadas a este agendamento pelo WhatsApp.
          <span class="mt-1 block text-[10px] text-zinc-500">
            Opcional. Você pode concluir o agendamento mesmo sem marcar esta opção.
          </span>
        </span>
      </label>

      <p
        v-if="error"
        role="alert"
        class="rounded-lg border border-rose-300/15 bg-rose-400/[0.05] px-3 py-2.5 text-[11px] text-rose-200"
      >
        {{ error }}
      </p>
    </div>
  </section>
</template>
