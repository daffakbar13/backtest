<script setup lang="ts">
import { computed } from 'vue'
import type { Trade } from '@/types'

const props = defineProps<{
  trade: Trade
  getX: (index: number) => number
  getY: (price: number) => number
  candleWidth: number
  canvasHeight: number
  paddingBottom: number
  viewStart: number
  viewEnd: number
}>()

// Only render if trade overlaps with visible window
const isVisible = computed(() => {
  const { entryIndex, exitIndex } = props.trade
  const end = exitIndex ?? props.viewEnd + 50
  return end >= props.viewStart && entryIndex <= props.viewEnd
})

const entryX = computed(() => props.getX(props.trade.entryIndex))
const exitX = computed(() => {
  const exitIdx = props.trade.exitIndex ?? props.viewEnd
  return props.getX(exitIdx) + props.candleWidth
})
const boxWidth = computed(() => Math.max(2, exitX.value - entryX.value))

const entryY = computed(() => props.getY(props.trade.entryPrice))
const tpY = computed(() => props.getY(props.trade.tpPrice))
const slY = computed(() => props.getY(props.trade.slPrice))

// TP box: from entryPrice → tpPrice
const tpBoxTop = computed(() => Math.min(entryY.value, tpY.value))
const tpBoxHeight = computed(() => Math.abs(tpY.value - entryY.value))

// SL box: from entryPrice → slPrice
const slBoxTop = computed(() => Math.min(entryY.value, slY.value))
const slBoxHeight = computed(() => Math.abs(slY.value - entryY.value))
</script>

<template>
  <g v-if="isVisible" class="trade-box">
    <!-- TP Zone (blue) -->
    <rect
      :x="entryX"
      :y="tpBoxTop"
      :width="boxWidth"
      :height="tpBoxHeight"
      fill="var(--zone-tp)"
      stroke="var(--zone-tp-border)"
      stroke-width="1"
      opacity="0.85"
    />

    <!-- SL Zone (red) -->
    <rect
      :x="entryX"
      :y="slBoxTop"
      :width="boxWidth"
      :height="slBoxHeight"
      fill="var(--zone-sl)"
      stroke="var(--zone-sl-border)"
      stroke-width="1"
      opacity="0.85"
    />

    <!-- Entry price line (yellow) -->
    <line
      :x1="entryX"
      :y1="entryY"
      :x2="entryX + boxWidth"
      :y2="entryY"
      stroke="var(--zone-entry)"
      stroke-width="1.5"
    />

    <!-- TP price label -->
    <text
      :x="entryX + boxWidth + 3"
      :y="tpY + 4"
      fill="var(--zone-tp-border)"
      font-size="9"
      font-family="'JetBrains Mono', monospace"
      >TP {{ trade.tpPrice.toFixed(1) }}</text
    >

    <!-- SL price label -->
    <text
      :x="entryX + boxWidth + 3"
      :y="slY + 4"
      fill="var(--zone-sl-border)"
      font-size="9"
      font-family="'JetBrains Mono', monospace"
      >SL {{ trade.slPrice.toFixed(1) }}</text
    >

    <!-- Action badge -->
    <!-- <rect
      :x="entryX + 2"
      :y="entryY - 14"
      width="28"
      height="13"
      :fill="trade.action === 'BUY' ? 'rgba(61,154,255,0.8)' : 'rgba(255,75,75,0.8)'"
      rx="2"
    /> -->
    <!-- <text
      :x="entryX + 16"
      :y="entryY - 4"
      fill="white"
      font-size="8"
      font-family="'JetBrains Mono', monospace"
      font-weight="bold"
      text-anchor="middle"
      >{{ trade.action }}</text
    > -->
  </g>
</template>
