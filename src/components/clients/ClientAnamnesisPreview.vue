<script setup>
import { formatAnamnesisValue } from '../../utils/clientAnamnesis'

defineProps({
  schema: { type: Object, required: true },
  answers: { type: Object, default: () => ({}) },
  clientName: { type: String, default: 'Nome da cliente' },
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <article class="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#f8f5f7] text-[#302531] shadow-[0_18px_55px_rgba(0,0,0,0.18)]">
    <header class="border-b border-[#e8dfe6] bg-white px-5 py-5">
      <div class="flex items-center justify-between gap-3">
        <div>
          <p class="text-[9px] font-bold tracking-[0.22em] text-[#a45b86]">STUDIO S · FICHA DE ANAMNESE</p>
          <h3 class="mt-2 font-serif text-xl tracking-tight text-[#382b38]">{{ schema.title }}</h3>
          <p class="mt-1 text-[10px] leading-relaxed text-[#8e7f8b]">Registro de informações relatadas pela cliente.</p>
        </div>
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e8d4e1] bg-[#f8edf4] font-serif text-xl italic text-[#a45b86]">S</div>
      </div>
    </header>

    <div class="space-y-4 px-5 py-5">
      <div class="rounded-lg border border-[#eadfe7] bg-white px-3.5 py-3">
        <p class="text-[8px] font-bold uppercase tracking-[0.15em] text-[#9b8796]">Nome da cliente</p>
        <p class="mt-1 text-xs font-semibold text-[#413442]">{{ clientName || 'Nome da cliente' }}</p>
      </div>

      <div class="space-y-3">
        <div v-for="field in schema.fields" :key="field.key" class="border-b border-dashed border-[#e7dce4] pb-3 last:border-0 last:pb-0">
          <p class="text-[9px] font-semibold leading-relaxed text-[#8b7586]">{{ field.label }}</p>
          <p class="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-[#403442]" :class="field.type === 'checkbox' && answers[field.key] ? 'font-semibold text-[#936083]' : ''">
            {{ formatAnamnesisValue(answers[field.key], field) }}
          </p>
        </div>
      </div>

      <div class="rounded-lg border border-[#eadfe7] bg-white px-3 py-2.5">
        <p class="text-[8px] leading-relaxed text-[#9b8796]">As informações desta ficha são declarações fornecidas pela cliente e devem ser consideradas pela profissional antes do atendimento. Este documento não substitui avaliação ou orientação de profissional de saúde.</p>
      </div>
    </div>

    <footer class="border-t border-[#e8dfe6] bg-white px-5 py-3 text-[8px] tracking-wide text-[#a08f9c]">
      STUDIO S · DOCUMENTO DE USO INTERNO
    </footer>
  </article>
</template>
