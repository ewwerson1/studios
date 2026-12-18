<script setup>
import { computed } from 'vue'
import { ANAMNESIS_TYPES } from '../../utils/clientAnamnesis'
import ClientAnamnesisPreview from './ClientAnamnesisPreview.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  client: { type: Object, default: null },
})

const emit = defineEmits(['close', 'edit', 'print'])

const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || '').join('')
const dateLabel = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informado'
const birthday = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informada'
const sheetCount = computed(() => props.client ? Object.keys(props.client.anamnese || {}).length : 0)
</script>


<template>
  <div v-if="open && client" class="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6" @click.self="emit('close')">
    <section class="flex max-h-[92vh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border border-white/[0.09] bg-[#17111a] shadow-[0_30px_100px_rgba(0,0,0,0.55)]">
      <header class="flex items-start justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-7">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#d982b5]/20 bg-gradient-to-br from-[#61304d] to-[#302033] text-sm font-semibold text-[#f1c6df]">{{ initials(client.nome) }}</div>
          <div class="min-w-0">
            <p class="text-[9px] font-bold tracking-[0.18em] text-[#d28bb4]">CADASTRO DA CLIENTE</p>
            <h2 class="mt-1 truncate text-lg font-semibold text-zinc-100">{{ client.nome }}</h2>
            <p class="mt-0.5 text-[10px] text-zinc-500">{{ sheetCount }} {{ sheetCount === 1 ? 'ficha de anamnese' : 'fichas de anamnese' }}</p>
          </div>
        </div>
        <button type="button" class="rounded-lg p-2 text-zinc-500 transition hover:bg-white/[0.06] hover:text-white" aria-label="Fechar" @click="emit('close')">✕</button>
      </header>

      <div class="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
        <section>
          <div class="mb-3 flex items-center justify-between gap-3">
            <h3 class="text-xs font-semibold text-zinc-200">Informações pessoais</h3>
            <button type="button" class="rounded-lg border border-[#d982b5]/20 bg-[#d982b5]/[0.07] px-3 py-2 text-[10px] font-semibold text-[#edc0da] transition hover:bg-[#d982b5]/[0.13]" @click="emit('edit', client)">Editar cadastro e fichas</button>
          </div>

          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="item in [
              { label: 'Telefone / WhatsApp', value: client.telefone },
              { label: 'E-mail', value: client.email },
              { label: 'Nascimento', value: birthday(client.nascimento) },
              { label: 'CPF', value: client.cpf },
              { label: 'Endereço', value: client.endereco },
              { label: 'Contato de emergência', value: client.contatoEmergencia },
            ]" :key="item.label" class="rounded-xl border border-white/[0.055] bg-white/[0.02] px-3.5 py-3">
              <p class="text-[9px] uppercase tracking-[0.12em] text-zinc-600">{{ item.label }}</p>
              <p class="mt-1 break-words text-[11px] text-zinc-300">{{ item.value || 'Não informado' }}</p>
            </div>
          </div>

          <div v-if="client.observacoes" class="mt-2 rounded-xl border border-white/[0.055] bg-white/[0.02] px-3.5 py-3">
            <p class="text-[9px] uppercase tracking-[0.12em] text-zinc-600">Observações gerais</p>
            <p class="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-300">{{ client.observacoes }}</p>
          </div>
        </section>

        <div class="h-px bg-white/[0.07]"></div>

        <section>
          <div class="mb-4">
            <h3 class="text-xs font-semibold text-zinc-200">Fichas de anamnese</h3>
            <p class="mt-1 text-[10px] text-zinc-500">Consulte, edite ou imprima cada ficha individualmente.</p>
          </div>

          <div v-if="sheetCount" class="grid gap-5 xl:grid-cols-2">
            <article v-for="type in ANAMNESIS_TYPES.filter((item) => client.anamnese?.[item.id])" :key="type.id" class="min-w-0">
              <div class="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h4 class="text-[11px] font-semibold text-zinc-200">{{ type.title }}</h4>
                  <p class="mt-0.5 text-[9px] text-zinc-600">{{ client.anamnese[type.id].consentimento ? 'Confirmação registrada' : 'Confirmação pendente' }}</p>
                </div>
                <button type="button" class="shrink-0 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-[10px] text-zinc-300 transition hover:border-[#d982b5]/25 hover:text-[#f0c5df]" @click="emit('print', type.id)">Imprimir ficha</button>
              </div>
              <ClientAnamnesisPreview :schema="type" :answers="client.anamnese[type.id].answers || {}" :client-name="client.nome" compact />
            </article>
          </div>
          <div v-else class="rounded-xl border border-dashed border-white/[0.10] px-4 py-8 text-center">
            <p class="text-xs text-zinc-400">Este cadastro ainda não possui fichas.</p>
            <button type="button" class="mt-3 text-[10px] font-semibold text-[#d99abe] hover:underline" @click="emit('edit', client)">Adicionar ficha de anamnese</button>
          </div>
        </section>
      </div>

      <footer class="flex justify-end border-t border-white/[0.07] bg-[#140e16] px-5 py-4 sm:px-7">
        <button type="button" class="rounded-xl border border-white/[0.08] px-5 py-3 text-xs font-medium text-zinc-400 transition hover:bg-white/[0.04] hover:text-white" @click="emit('close')">Fechar</button>
      </footer>
    </section>
  </div>
</template>
