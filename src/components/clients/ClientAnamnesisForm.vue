<script setup>
const props = defineProps({
  schema: { type: Object, required: true },
  modelValue: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

function updateField(key, value) {
  // Emite um novo objeto para manter a reatividade do v-model.
  const updated = { ...props.modelValue, [key]: value }
  emitUpdate(updated)
}

const emitUpdate = (value) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="field in schema.fields" :key="field.key" class="rounded-xl border border-white/[0.055] bg-[#100b13]/55 p-3.5">
      <template v-if="field.type === 'checkbox'">
        <label class="flex cursor-pointer items-start gap-3">
          <input :checked="Boolean(modelValue[field.key])" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-white/20 bg-[#211824] text-[#c875a5] accent-[#c875a5] focus:ring-[#d982b5]/30" @change="updateField(field.key, $event.target.checked)" />
          <span class="text-[11px] leading-relaxed text-zinc-300">{{ field.label }}</span>
        </label>
      </template>

      <template v-else>
        <label class="mb-2 block text-[11px] font-medium leading-relaxed text-zinc-300">{{ field.label }}</label>

        <select
          v-if="field.type === 'select'"
          :value="modelValue[field.key] || ''"
          class="w-full rounded-lg border border-white/[0.08] bg-[#1b1420] px-3 py-2.5 text-xs text-zinc-200 outline-none transition focus:border-[#d982b5]/40"
          @change="updateField(field.key, $event.target.value)"
        >
          <option value="" disabled>Selecione uma opção</option>
          <option v-for="option in field.options" :key="option" :value="option">{{ option }}</option>
        </select>

        <textarea
          v-else
          :value="modelValue[field.key] || ''"
          rows="2"
          :placeholder="field.placeholder || 'Digite sua resposta...'"
          class="w-full resize-y rounded-lg border border-white/[0.08] bg-[#1b1420] px-3 py-2.5 text-xs leading-relaxed text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-[#d982b5]/40"
          @input="updateField(field.key, $event.target.value)"
        ></textarea>
      </template>
    </div>
  </div>
</template>
