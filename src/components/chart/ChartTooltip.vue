<script setup lang="ts">
import type { Candle } from '@/types'

defineProps<{
  candle: Candle
  x: number
  y: number
}>()
</script>

<template>
  <div
    class="chart-tooltip"
    :style="{ left: `${x}px`, top: `${y}px` }"
  >
    <div class="tooltip-row">
      <span class="tooltip-label">Date</span>
      <span class="tooltip-value">{{ candle.date }}</span>
    </div>
    <div class="divider-line" />
    <div class="tooltip-row">
      <span class="tooltip-label">O</span>
      <span class="tooltip-value">{{ candle.open.toFixed(2) }}</span>
    </div>
    <div class="tooltip-row">
      <span class="tooltip-label">H</span>
      <span class="tooltip-value text-profit">{{ candle.high.toFixed(2) }}</span>
    </div>
    <div class="tooltip-row">
      <span class="tooltip-label">L</span>
      <span class="tooltip-value text-loss">{{ candle.low.toFixed(2) }}</span>
    </div>
    <div class="tooltip-row">
      <span class="tooltip-label">C</span>
      <span :class="candle.close >= candle.open ? 'text-buy' : 'text-sell'"
            class="tooltip-value">{{ candle.close.toFixed(2) }}</span>
    </div>
  </div>
</template>

<style scoped>
.chart-tooltip {
  position: absolute;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  font-family: var(--font-mono);
  font-size: 11px;
  pointer-events: none;
  z-index: 100;
  box-shadow: 0 8px 24px rgba(0,0,0,0.5);
  min-width: 170px;
}

.tooltip-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 1px 0;
}

.tooltip-label {
  color: var(--text-muted);
  font-size: 10px;
}

.tooltip-value {
  color: var(--text-primary);
  font-weight: 500;
}

.divider-line {
  height: 1px;
  background: var(--border-subtle);
  margin: 4px 0;
}
</style>
