<script setup>
const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  title: { type: String, default: 'Períodos de atendimento' },
  description: { type: String, default: 'Adicione um ou mais intervalos.' },
  addLabel: { type: String, default: 'Adicionar período' },
})

const emit = defineEmits(['update:modelValue'])

function update(index, field, value) {
  const next = props.modelValue.map((item, itemIndex) =>
    itemIndex === index ? { ...item, [field]: value } : { ...item },
  )
  emit('update:modelValue', next)
}

function add() {
  emit('update:modelValue', [
    ...props.modelValue.map((item) => ({ ...item })),
    { start: '12:00', end: '13:00' },
  ])
}

function remove(index) {
  emit('update:modelValue', props.modelValue.filter((_, itemIndex) => itemIndex !== index))
}
</script>

<template>
  <div class="space-y-3" :class="disabled ? 'opacity-45' : ''">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <p class="text-xs font-semibold text-zinc-200">{{ title }}</p>
        <p class="mt-1 text-[10px] leading-relaxed text-zinc-500">{{ description }}</p>
      </div>
      <button
        type="button"
        :disabled="disabled"
        class="inline-flex items-center gap-1 rounded-lg border border-[#d982b5]/20 bg-[#d982b5]/[0.06] px-2.5 py-2 text-[10px] font-semibold text-[#e8bad5] transition hover:bg-[#d982b5]/[0.12] disabled:cursor-not-allowed"
        @click="add"
      >
        <span class="text-sm">＋</span>{{ addLabel }}
      </button>
    </div>

    <div v-if="!modelValue.length" class="rounded-xl border border-dashed border-white/[0.09] px-3 py-4 text-center text-[10px] text-zinc-600">
      Nenhum período adicionado.
    </div>

    <div v-for="(interval, index) in modelValue" :key="index" class="grid grid-cols-[1fr_auto_1fr_auto] items-end gap-2 rounded-xl border border-white/[0.055] bg-black/10 p-3">
      <label class="min-w-0">
        <span class="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-zinc-500">Início</span>
        <input
          type="time"
          :value="interval.start"
          :disabled="disabled"
          class="w-full min-w-0 rounded-lg border border-white/[0.09] bg-[#100b13] px-2 py-2.5 text-xs text-zinc-100 outline-none transition focus:border-[#d982b5]/50 disabled:cursor-not-allowed"
          @input="update(index, 'start', $event.target.value)"
        />
      </label>

      <span class="pb-3 text-[10px] text-zinc-600">até</span>

      <label class="min-w-0">
        <span class="mb-1.5 block text-[9px] font-semibold uppercase tracking-wider text-zinc-500">Término</span>
        <input
          type="time"
          :value="interval.end"
          :disabled="disabled"
          class="w-full min-w-0 rounded-lg border border-white/[0.09] bg-[#100b13] px-2 py-2.5 text-xs text-zinc-100 outline-none transition focus:border-[#d982b5]/50 disabled:cursor-not-allowed"
          @input="update(index, 'end', $event.target.value)"
        />
      </label>

      <button
        type="button"
        :disabled="disabled"
        aria-label="Remover período"
        class="mb-0.5 flex h-9 w-9 items-center justify-center rounded-lg border border-rose-300/10 text-rose-300/70 transition hover:bg-rose-300/10 hover:text-rose-200 disabled:cursor-not-allowed"
        @click="remove(index)"
      >
        ×
      </button>
    </div>
  </div>
</template>
