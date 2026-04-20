<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useChartStore } from '@/stores/chartStore'
import { useTradeStore } from '@/stores/tradeStore'
import { useChartMapper } from '@/composables/useChartMapper'
import TradeBox from './TradeBox.vue'
import ChartTooltip from './ChartTooltip.vue'
import type { Candle } from '@/types'

const emit = defineEmits<{
  (e: 'chartClick', payload: { price: number; index: number; date: string }): void
}>()

const chartStore = useChartStore()
const tradeStore = useTradeStore()

// SVG dimensions
const svgEl = ref<SVGElement | null>(null)
const canvasWidth = ref(1400)
const canvasHeight = ref(520)
const PADDING = { left: 10, right: 72, top: 16, bottom: 36 }

// Crosshair state
const mouseX = ref(0)
const mouseY = ref(0)
const showCrosshair = ref(false)
const hoveredCandle = ref<Candle | null>(null)
const tooltipX = ref(0)
const tooltipY = ref(0)

const viewport = computed(() => ({
  canvasWidth: canvasWidth.value,
  canvasHeight: canvasHeight.value,
  paddingLeft: PADDING.left,
  paddingRight: PADDING.right,
  paddingTop: PADDING.top,
  paddingBottom: PADDING.bottom,
  viewStart: chartStore.viewStart,
  viewEnd: chartStore.viewEnd,
  priceMin: chartStore.visiblePriceRange.min,
  priceMax: chartStore.visiblePriceRange.max,
}))

const { getX, getY, priceFromY, indexFromX, getCandleWidth } = useChartMapper(() => viewport.value)

// Price grid lines (5 horizontal levels)
const priceGridLines = computed(() => {
  const { min, max } = chartStore.visiblePriceRange
  const step = (max - min) / 5
  return Array.from({ length: 6 }, (_, i) => {
    const price = min + i * step
    return {
      y: getY(price),
      label: price.toFixed(2),
    }
  })
})

// Candle rendering
const yearLines = computed(() => {
  const lines: Array<{ x: number; label: string }> = []
  const candles = chartStore.visibleCandles
  if (candles.length === 0) return lines

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i]!
    if (c.index > 0) {
      const prevYear = chartStore.historyData[c.index - 1]!.date.substring(0, 4)
      const currentYear = c.date.substring(0, 4)
      if (prevYear !== currentYear) {
        lines.push({
          x: getX(c.index),
          label: currentYear,
        })
      }
    }
  }
  return lines
})

const candleWidth = computed(() => {
  const count = chartStore.viewEnd - chartStore.viewStart
  return getCandleWidth(count, canvasWidth.value, PADDING.left, PADDING.right)
})

const renderedCandles = computed(() =>
  chartStore.visibleCandles.map((c) => {
    const x = getX(c.index)
    const openY = getY(c.open)
    const closeY = getY(c.close)
    const highY = getY(c.high)
    const lowY = getY(c.low)
    const isBull = c.close >= c.open
    const bodyTop = Math.min(openY, closeY)
    const bodyBottom = Math.max(openY, closeY)
    const bodyHeight = Math.max(1, bodyBottom - bodyTop)

    return {
      ...c,
      x,
      bodyX: x - candleWidth.value / 2,
      bodyTop,
      bodyHeight,
      highY,
      lowY,
      wickX: x,
      isBull,
    }
  }),
)

// Price label on Y axis for crosshair
const crosshairPrice = computed(() => priceFromY(mouseY.value).toFixed(2))
const crosshairIndex = computed(() => {
  const idx = indexFromX(mouseX.value)
  return Math.max(0, Math.min(chartStore.historyData.length - 1, idx))
})

// ─── Events ───
function onKeyDown(e: KeyboardEvent) {
  // Ignore keyboard scroll if focused clearly on input fields
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    chartStore.scrollLeft(1)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    chartStore.scrollRight(1)
  }
}

function onSvgMouseMove(e: MouseEvent) {
  const rect = svgEl.value!.getBoundingClientRect()
  mouseX.value = e.clientX - rect.left
  mouseY.value = e.clientY - rect.top
  showCrosshair.value = true

  // Find hovered candle
  const idx = crosshairIndex.value
  hoveredCandle.value = chartStore.historyData[idx] ?? null

  // Tooltip offset
  tooltipX.value = mouseX.value > canvasWidth.value - 200 ? mouseX.value - 180 : mouseX.value + 14
  tooltipY.value = mouseY.value > canvasHeight.value - 120 ? mouseY.value - 110 : mouseY.value + 14
}

function onSvgMouseLeave() {
  showCrosshair.value = false
  hoveredCandle.value = null
}

function onSvgClick(e: MouseEvent) {
  const rect = svgEl.value!.getBoundingClientRect()
  const pixelY = e.clientY - rect.top
  const pixelX = e.clientX - rect.left
  const price = parseFloat(priceFromY(pixelY).toFixed(2))
  const idx = Math.max(0, Math.min(chartStore.historyData.length - 1, indexFromX(pixelX)))
  const candle = chartStore.historyData[idx]
  if (!candle) return
  emit('chartClick', { price, index: idx, date: candle.date })
}

// ─── Scroll ───
function onWheel(e: WheelEvent) {
  e.preventDefault()
  const amount = e.deltaY > 0 ? 5 : -5
  if (amount > 0) chartStore.scrollRight(amount)
  else chartStore.scrollLeft(-amount)
}

// ─── Resize ───
const resizeObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    // Keep width fixed at 1400, only auto-resize height internally
    canvasHeight.value = entry.contentRect.height
  }
})

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)

  if (svgEl.value?.parentElement) {
    resizeObserver.observe(svgEl.value.parentElement)
    canvasHeight.value = svgEl.value.parentElement.clientHeight
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  resizeObserver.disconnect()
})
</script>

<template>
  <div class="chart-wrapper">
    <!-- Loading state -->
    <div v-if="chartStore.isLoading" class="chart-loading">
      <div class="loading-spinner" />
      <span>Loading XAUUSD H4 data…</span>
    </div>

    <!-- Error state -->
    <div v-else-if="chartStore.error" class="chart-error">
      <span>⚠ {{ chartStore.error }}</span>
    </div>

    <!-- Empty state -->
    <div v-else-if="!chartStore.historyData.length" class="chart-empty">
      <span>No data loaded</span>
    </div>

    <!-- SVG Chart -->
    <svg
      v-else
      ref="svgEl"
      :width="canvasWidth"
      :height="canvasHeight"
      class="chart-svg"
      @mousemove="onSvgMouseMove"
      @mouseleave="onSvgMouseLeave"
      @click="onSvgClick"
      @wheel.prevent="onWheel"
    >
      <!-- Background -->
      <rect x="0" y="0" :width="canvasWidth" :height="canvasHeight" fill="var(--chart-bg)" />

      <!-- Price grid lines -->
      <g class="price-grid">
        <template v-for="line in priceGridLines" :key="line.label">
          <line
            :x1="PADDING.left"
            :y1="line.y"
            :x2="canvasWidth - PADDING.right"
            :y2="line.y"
            stroke="rgba(255,255,255,0.05)"
            stroke-width="1"
          />
          <text
            :x="canvasWidth - PADDING.right + 6"
            :y="line.y + 4"
            fill="rgba(255,255,255,0.3)"
            font-size="10"
            font-family="'JetBrains Mono', monospace"
          >
            {{ line.label }}
          </text>
        </template>
      </g>

      <!-- Year separator lines -->
      <g class="year-lines">
        <template v-for="line in yearLines" :key="line.label">
          <line
            :x1="line.x"
            :y1="PADDING.top"
            :x2="line.x"
            :y2="canvasHeight - PADDING.bottom"
            stroke="rgba(255,255,255,0.15)"
            stroke-width="1"
            stroke-dasharray="2,4"
          />
          <text
            :x="line.x + 4"
            :y="canvasHeight - PADDING.bottom + 14"
            fill="rgba(255,255,255,0.4)"
            font-size="10"
            font-family="'JetBrains Mono', monospace"
          >
            {{ line.label }}
          </text>
        </template>
      </g>

      <!-- Trade Boxes (rendered behind candles) -->
      <TradeBox
        v-for="trade in tradeStore.trades"
        :key="trade.id"
        :trade="trade"
        :get-x="getX"
        :get-y="getY"
        :candle-width="candleWidth"
        :canvas-height="canvasHeight"
        :padding-bottom="PADDING.bottom"
        :view-start="chartStore.viewStart"
        :view-end="chartStore.viewEnd"
      />

      <!-- Candlesticks -->
      <g class="candles" shape-rendering="crispEdges">
        <template v-for="c in renderedCandles" :key="c.index">
          <!-- Wick -->
          <line
            :x1="c.wickX"
            :y1="c.highY"
            :x2="c.wickX"
            :y2="c.lowY"
            :stroke="c.isBull ? 'var(--candle-bull-wick)' : 'var(--candle-bear-wick)'"
            stroke-width="1"
          />
          <!-- Body -->
          <rect
            :x="c.bodyX"
            :y="c.bodyTop"
            :width="candleWidth"
            :height="c.bodyHeight"
            :fill="c.isBull ? 'var(--candle-bull)' : 'var(--chart-bg)'"
            :stroke="c.isBull ? 'var(--candle-bull)' : 'var(--candle-bear)'"
            stroke-width="1"
          />
        </template>
      </g>

      <!-- Crosshair -->
      <g v-if="showCrosshair" class="crosshair" pointer-events="none">
        <!-- Vertical line -->
        <line
          :x1="mouseX"
          :y1="PADDING.top"
          :x2="mouseX"
          :y2="canvasHeight - PADDING.bottom"
          stroke="rgba(255,255,255,0.2)"
          stroke-width="1"
          stroke-dasharray="4,3"
        />
        <!-- Horizontal line -->
        <line
          :x1="PADDING.left"
          :y1="mouseY"
          :x2="canvasWidth - PADDING.right"
          :y2="mouseY"
          stroke="rgba(255,255,255,0.2)"
          stroke-width="1"
          stroke-dasharray="4,3"
        />
        <!-- Price label -->
        <rect
          :x="canvasWidth - PADDING.right + 2"
          :y="mouseY - 9"
          width="66"
          height="18"
          fill="var(--text-accent)"
          rx="3"
        />
        <text
          :x="canvasWidth - PADDING.right + 35"
          :y="mouseY + 4"
          fill="white"
          font-size="10"
          font-family="'JetBrains Mono', monospace"
          text-anchor="middle"
        >
          {{ crosshairPrice }}
        </text>
      </g>
    </svg>

    <!-- Candle Tooltip -->
    <ChartTooltip
      v-if="showCrosshair && hoveredCandle"
      :candle="hoveredCandle"
      :x="tooltipX"
      :y="tooltipY"
    />
  </div>
</template>

<style scoped>
.chart-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  background: var(--chart-bg);
}

.chart-svg {
  display: block;
  cursor: crosshair;
  user-select: none;
}

.chart-loading,
.chart-error,
.chart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: var(--text-secondary);
  font-size: 13px;
}

.loading-spinner {
  width: 28px;
  height: 28px;
  border: 2px solid var(--border-default);
  border-top-color: var(--text-accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
