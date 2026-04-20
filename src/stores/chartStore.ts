import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Candle } from '@/types'

const VISIBLE_CANDLES = 150

export const useChartStore = defineStore('chart', () => {
  const historyData = ref<Candle[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // Viewport: which candle range is visible
  const viewEnd = ref(0)
  const viewStart = computed(() => Math.max(0, viewEnd.value - VISIBLE_CANDLES))

  const visibleCandles = computed(() =>
    historyData.value.slice(viewStart.value, viewEnd.value),
  )

  const visiblePriceRange = computed(() => {
    const candles = visibleCandles.value
    if (!candles.length) return { min: 0, max: 1 }
    const padding = 10 // extra price padding (Gold units)
    const min = Math.min(...candles.map((c) => c.low)) - padding
    const max = Math.max(...candles.map((c) => c.high)) + padding
    return { min, max }
  })

  function setHistoryData(candles: Candle[]) {
    historyData.value = candles
    viewEnd.value = candles.length // default: show latest candles
  }

  function scrollLeft(amount = 20) {
    const newEnd = Math.max(VISIBLE_CANDLES, viewEnd.value - amount)
    viewEnd.value = newEnd
  }

  function scrollRight(amount = 20) {
    const newEnd = Math.min(historyData.value.length, viewEnd.value + amount)
    viewEnd.value = newEnd
  }

  function jumpTo(index: number) {
    viewEnd.value = Math.min(historyData.value.length, Math.max(VISIBLE_CANDLES, index + 10))
  }

  function goToDate(dateStr: string) {
    if (!historyData.value.length) return
    
    // dateStr is 'YYYY-MM-DD'
    // historyData[i].date is 'YYYY.MM.DD HH:mm'
    const target = dateStr.replace(/-/g, '.')
    
    const index = historyData.value.findIndex(c => c.date >= target)
    if (index !== -1) {
      // jumpTo aligns viewEnd so that the index is visible and shifted to the right side
      // Let's center it: if VISIBLE_CANDLES is 150, we want it in the middle -> index + 75
      const offset = Math.floor(VISIBLE_CANDLES / 2)
      viewEnd.value = Math.min(historyData.value.length, Math.max(VISIBLE_CANDLES, index + offset))
    }
  }

  return {
    historyData,
    isLoading,
    error,
    viewStart,
    viewEnd,
    visibleCandles,
    visiblePriceRange,
    setHistoryData,
    scrollLeft,
    scrollRight,
    jumpTo,
    goToDate,
  }
})
