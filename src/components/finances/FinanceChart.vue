<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  option: { type: Object, required: true },
  height: { type: String, default: '320px' },
})

const chartElement = ref(null)
let chart = null
let resizeObserver = null

function updateChart() {
  if (!chart || !props.option) return
  chart.setOption(props.option, true)
  chart.resize()
}

onMounted(() => {
  if (!chartElement.value) return
  chart = echarts.init(chartElement.value, null, { renderer: 'canvas' })
  updateChart()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => chart?.resize())
    resizeObserver.observe(chartElement.value)
  } else {
    window.addEventListener('resize', handleResize)
  }
})

function handleResize() {
  chart?.resize()
}

watch(() => props.option, updateChart, { deep: true, flush: 'post' })

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div ref="chartElement" class="w-full" :style="{ height }" aria-label="Gráfico financeiro" role="img"></div>
</template>
