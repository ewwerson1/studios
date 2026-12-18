<script setup>
import { computed } from 'vue'
import { formatCurrency, formatDuration } from '../../utils/bookingStorage'

const props = defineProps({
  procedures: { type: Array, default: () => [] },
  modelValue: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const groups = computed(() => {
  const map = new Map()
  for (const procedure of props.procedures) {
    const category = procedure.categoria || 'Outros serviços'
    if (!map.has(category)) map.set(category, [])
    map.get(category).push(procedure)
  }
  return [...map.entries()].map(([name, items]) => ({ name, items }))
})

function toggle(id) {
  const key = String(id)
  const selected = new Set(props.modelValue.map(String))
  if (selected.has(key)) selected.delete(key)
  else selected.add(key)
  emit('update:modelValue', [...selected])
}
</script>

<template>
  <div class="space-y-5">
    <div v-for="group in groups" :key="group.name" class="space-y-2.5">
      <p class="px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a88a9f]">
        {{ group.name }}
      </p>

      <label
        v-for="procedure in group.items"
        :key="procedure.id"
        class="group flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition duration-200"
        :class="modelValue.map(String).includes(String(procedure.id))
          ? 'border-[#d982b5]/40 bg-[#d982b5]/[0.09] shadow-[0_8px_24px_rgba(217,130,181,0.07)]'
          : 'border-white/[0.07] bg-[#17111a]/75 hover:border-white/[0.14] hover:bg-white/[0.025]'"
      >
        <input
          type="checkbox"
          class="h-4 w-4 shrink-0 accent-[#d982b5]"
          :checked="modelValue.map(String).includes(String(procedure.id))"
          @change="toggle(procedure.id)"
        />
        <span class="min-w-0 flex-1">
          <span class="block text-[12px] font-semibold text-zinc-200">{{ procedure.nome }}</span>
          <span class="mt-1 block text-[10px] text-zinc-500">Aproximadamente {{ formatDuration(procedure.duracao) }}</span>
        </span>
        <span class="shrink-0 text-[11px] font-semibold text-[#dba7c5]">
          {{ formatCurrency(procedure.preco) }}
        </span>
      </label>
    </div>

    <p v-if="!procedures.length" class="rounded-xl border border-amber-200/10 bg-amber-200/[0.04] p-4 text-xs leading-relaxed text-amber-100/70">
      Não há procedimentos cadastrados no momento. Entre em contato com o Studio S para agendar.
    </p>
  </div>
</template>
