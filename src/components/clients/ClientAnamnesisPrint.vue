<script setup>
import { computed } from 'vue'
import { getAnamnesisType, formatAnamnesisValue } from '../../utils/clientAnamnesis'

const props = defineProps({
  client: { type: Object, required: true },
  sheetId: { type: String, required: true },
})

const schema = computed(() => getAnamnesisType(props.sheetId))
const record = computed(() => props.client?.anamnese?.[props.sheetId] || {})
const answers = computed(() => record.value.answers || {})
const printedAt = new Date().toLocaleString('pt-BR')
</script>

<template>
  <div v-if="schema" class="client-anamnesis-print-root">
    <div class="print-document">
      <header class="print-header">
        <div>
          <p class="print-kicker">STUDIO S · REGISTRO DE ATENDIMENTO</p>
          <h1>Ficha de anamnese</h1>
          <h2>{{ schema.title }}</h2>
        </div>
        <div class="print-brand">S</div>
      </header>

      <section class="print-client">
        <div>
          <span>CLIENTE</span>
          <strong>{{ client.nome }}</strong>
        </div>
        <div>
          <span>TELEFONE</span>
          <strong>{{ client.telefone || 'Não informado' }}</strong>
        </div>
        <div>
          <span>DATA DE NASCIMENTO</span>
          <strong>{{ client.nascimento ? new Date(`${client.nascimento}T12:00:00`).toLocaleDateString('pt-BR') : 'Não informada' }}</strong>
        </div>
        <div>
          <span>DATA DA IMPRESSÃO</span>
          <strong>{{ printedAt }}</strong>
        </div>
      </section>

      <section class="print-answers">
        <article v-for="field in schema.fields" :key="field.key" class="print-answer">
          <p>{{ field.label }}</p>
          <strong>{{ formatAnamnesisValue(answers[field.key], field) }}</strong>
        </article>
      </section>

      <section class="print-notice">
        As respostas desta ficha representam informações relatadas pela cliente. O documento auxilia o registro e a organização do atendimento, não substituindo avaliação, diagnóstico ou orientação de profissional de saúde.
      </section>

      <section class="print-signatures">
        <div><span>Assinatura da cliente</span></div>
        <div><span>Assinatura da profissional</span></div>
      </section>

      <footer class="print-footer">STUDIO S · DOCUMENTO DE USO INTERNO · {{ client.nome }}</footer>
    </div>
  </div>
</template>

<style>
.client-anamnesis-print-root {
  position: fixed;
  left: -100000px;
  top: 0;
  width: 210mm;
  background: #ffffff;
  color: #2d2630;
  z-index: -1;
}

.print-document {
  box-sizing: border-box;
  width: 210mm;
  min-height: 297mm;
  padding: 18mm 17mm;
  font-family: Arial, Helvetica, sans-serif;
  background: #ffffff;
  color: #302832;
}

.print-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  padding-bottom: 18px;
  border-bottom: 2px solid #ead9e4;
}

.print-kicker {
  color: #a45b86;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 2px;
}

.print-header h1 {
  margin: 10px 0 0;
  font-family: Georgia, serif;
  font-size: 27px;
  font-weight: 500;
}

.print-header h2 {
  margin: 5px 0 0;
  color: #8f6681;
  font-size: 13px;
  font-weight: 600;
}

.print-brand {
  display: flex;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  border: 1px solid #e5cbdc;
  border-radius: 12px;
  background: #fbf4f8;
  color: #a45b86;
  font-family: Georgia, serif;
  font-size: 27px;
  font-style: italic;
}

.print-client {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 13px;
  margin: 22px 0 25px;
  padding: 15px;
  border: 1px solid #eadfe7;
  border-radius: 8px;
  background: #fdfafd;
}

.print-client div span {
  display: block;
  margin-bottom: 5px;
  color: #927f8e;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 1px;
}

.print-client div strong {
  font-size: 11px;
  font-weight: 600;
}

.print-answers {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px 22px;
}

.print-answer {
  min-height: 47px;
  padding-bottom: 11px;
  border-bottom: 1px dashed #e5dbe2;
  break-inside: avoid;
}

.print-answer p {
  margin: 0 0 6px;
  color: #987b90;
  font-size: 9px;
  font-weight: 600;
  line-height: 1.45;
}

.print-answer strong {
  display: block;
  white-space: pre-wrap;
  color: #352d36;
  font-size: 10px;
  font-weight: 400;
  line-height: 1.5;
}

.print-notice {
  margin-top: 24px;
  padding: 12px 14px;
  border: 1px solid #eadfe7;
  border-radius: 7px;
  background: #fcf8fb;
  color: #786c76;
  font-size: 9px;
  line-height: 1.55;
}

.print-signatures {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 35px;
  margin-top: 75px;
}

.print-signatures div {
  padding-top: 8px;
  border-top: 1px solid #998c96;
  text-align: center;
}

.print-signatures span {
  color: #776b75;
  font-size: 9px;
}

.print-footer {
  margin-top: 35px;
  padding-top: 10px;
  border-top: 1px solid #eee6ec;
  color: #aa9eaa;
  font-size: 8px;
  letter-spacing: 1px;
}

@media screen {
  .client-anamnesis-print-root { pointer-events: none; }
}

@media print {
  @page { size: A4; margin: 0; }
  html, body { background: #ffffff !important; }
  body * { visibility: hidden !important; }
  .client-anamnesis-print-root,
  .client-anamnesis-print-root * { visibility: visible !important; }
  .client-anamnesis-print-root {
    position: absolute !important;
    inset: 0 auto auto 0 !important;
    z-index: 999999 !important;
    width: 210mm !important;
    background: #ffffff !important;
  }
  .print-document { width: 210mm !important; min-height: 297mm !important; }
}
</style>
