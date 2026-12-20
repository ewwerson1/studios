
<script setup>
defineProps({
  clients: { type: Array, default: () => [] },
  search: { type: String, default: '' },
})

defineEmits([
  'view',
  'edit',
  'delete',
  'toggle-active',
])

const initials = (name) =>
  String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')

const dateLabel = (value) =>
  value
    ? new Date(`${String(value).slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR')
    : 'Não informada'

const hasSheets = (client) =>
  Object.keys(client.anamnese || {}).length
</script>

<template>
  <section>
    <div
      v-if="clients.length"
      class="mb-4 flex items-center justify-between"
    >
      <div>
        <h2 class="text-sm font-semibold text-zinc-200">
          Todos os clientes
        </h2>

        <p class="mt-1 text-[11px] text-zinc-500">
          Selecione um cadastro para consultar suas informações e fichas.
        </p>
      </div>

      <span class="text-[10px] text-zinc-600">
        {{ clients.length }} encontrados
      </span>
    </div>

    <div
      v-if="clients.length"
      class="grid gap-3 md:grid-cols-2 2xl:grid-cols-3"
    >
      <article
        v-for="client in clients"
        :key="client.id"
        class="
          group rounded-2xl border border-white/[0.07]
          bg-[#19121d]/90 p-4
          transition duration-300
          hover:-translate-y-0.5 hover:border-[#d982b5]/20
          hover:bg-[#201722]
        "
        :class="!client.isActive ? 'opacity-75' : ''"
      >
        <div class="flex items-start gap-3">
          <div
            class="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-xl
              border border-[#d982b5]/15
              bg-gradient-to-br from-[#61304d] to-[#302033]
              text-sm font-semibold text-[#f1c6df]
            "
          >
            {{ initials(client.nome) }}
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="truncate text-sm font-semibold text-zinc-100">
                {{ client.nome }}
              </h3>

              <span
                class="rounded-full border px-2 py-1 text-[9px]"
                :class="
                  client.isActive
                    ? 'border-emerald-300/15 bg-emerald-300/[0.06] text-emerald-200'
                    : 'border-zinc-300/10 bg-zinc-300/[0.04] text-zinc-500'
                "
              >
                {{ client.isActive ? 'Ativa' : 'Inativa' }}
              </span>
            </div>

            <p class="mt-1 text-[11px] text-zinc-500">
              {{ client.telefone || 'Telefone não informado' }}
            </p>

            <p class="mt-0.5 truncate text-[11px] text-zinc-600">
              {{ client.email || 'E-mail não informado' }}
            </p>
          </div>

          <span
            class="rounded-full border px-2 py-1 text-[9px]"
            :class="
              hasSheets(client)
                ? 'border-emerald-300/15 bg-emerald-300/[0.06] text-emerald-200'
                : 'border-white/[0.07] bg-white/[0.025] text-zinc-500'
            "
          >
            {{ hasSheets(client) }}
            {{ hasSheets(client) === 1 ? 'ficha' : 'fichas' }}
          </span>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/[0.045] bg-black/10 p-3">
          <div>
            <p class="text-[9px] uppercase tracking-[0.12em] text-zinc-600">
              Nascimento
            </p>

            <p class="mt-1 text-[11px] text-zinc-300">
              {{ dateLabel(client.nascimento) }}
            </p>
          </div>

          <div>
            <p class="text-[9px] uppercase tracking-[0.12em] text-zinc-600">
              Cadastro
            </p>

            <p class="mt-1 text-[11px] text-zinc-300">
              {{
                client.createdAt
                  ? new Date(client.createdAt).toLocaleDateString('pt-BR')
                  : '—'
              }}
            </p>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="
              flex-1 rounded-lg border border-[#d982b5]/20
              bg-[#d982b5]/[0.07] px-3 py-2.5
              text-[11px] font-semibold text-[#edc0da]
              transition hover:bg-[#d982b5]/[0.13]
            "
            @click="$emit('view', client)"
          >
            Ver cadastro
          </button>

          <button
            type="button"
            class="
              rounded-lg border border-white/[0.07]
              bg-white/[0.025] px-3 py-2.5
              text-[11px] text-zinc-300
              transition hover:border-white/15 hover:text-white
            "
            @click="$emit('edit', client)"
          >
            Editar
          </button>
        </div>

        <div class="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.05] pt-3">
          <button
            type="button"
            class="text-[10px] font-medium transition"
            :class="
              client.isActive
                ? 'text-amber-200/70 hover:text-amber-200'
                : 'text-emerald-200/70 hover:text-emerald-200'
            "
            @click="$emit('toggle-active', client)"
          >
            {{ client.isActive ? 'Inativar cadastro' : 'Reativar cadastro' }}
          </button>

          <button
            type="button"
            class="text-[10px] text-zinc-600 transition hover:text-rose-200"
            @click="$emit('delete', client)"
          >
            Excluir
          </button>
        </div>
      </article>
    </div>

    <div
      v-else
      class="
        flex min-h-[310px] flex-col items-center justify-center
        rounded-2xl border border-dashed border-white/[0.10]
        bg-[#19121d]/50 px-6 py-12 text-center
      "
    >
      <div class="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d982b5]/15 bg-[#d982b5]/[0.06] text-2xl text-[#d99abe]">
        ♧
      </div>

      <h3 class="mt-5 text-sm font-semibold text-zinc-200">
        {{ search ? 'Nenhum cliente encontrado' : 'Sua lista de clientes está vazia' }}
      </h3>

      <p class="mt-2 max-w-sm text-xs leading-relaxed text-zinc-500">
        {{
          search
            ? 'Tente pesquisar usando outro nome, telefone ou e-mail.'
            : 'Cadastre a primeira cliente para organizar seus dados e suas fichas de anamnese.'
        }}
      </p>
    </div>
  </section>
</template>
