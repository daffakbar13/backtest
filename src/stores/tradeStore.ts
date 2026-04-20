import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Trade, TradeAction } from '@/types'
import { useTradeScanner } from '@/composables/useTradeScanner'
import { useChartStore } from '@/stores/chartStore'
import { PIP_MULTIPLIER } from '@/composables/useChartMapper'

export const useTradeStore = defineStore('trade', () => {
  const trades = ref<Trade[]>([])
  const { scanTrade } = useTradeScanner()

  // Load saved trades from localStorage
  const localSaved = localStorage.getItem('backtest_trades')
  if (localSaved) {
    try {
      trades.value = JSON.parse(localSaved)
    } catch (e) {
      console.error('Failed to parse saved trades', e)
    }
  }

  // Auto-save trades to localStorage whenever it changes
  watch(
    trades,
    (newVal) => {
      localStorage.setItem('backtest_trades', JSON.stringify(newVal))
    },
    { deep: true },
  )

  const defaultSlPips = ref(250)
  const defaultTpPips = ref(500)
  const initialCapital = ref(1000)
  const defaultLotSize = ref(0.1)

  // Load saved config
  const localConfig = localStorage.getItem('backtest_config')
  if (localConfig) {
    try {
      const parsed = JSON.parse(localConfig)
      if (parsed.initialCapital !== undefined) initialCapital.value = parsed.initialCapital
      if (parsed.defaultLotSize !== undefined) defaultLotSize.value = parsed.defaultLotSize
      if (parsed.defaultSlPips !== undefined) defaultSlPips.value = parsed.defaultSlPips
      if (parsed.defaultTpPips !== undefined) defaultTpPips.value = parsed.defaultTpPips
    } catch {}
  }

  watch([initialCapital, defaultLotSize, defaultSlPips, defaultTpPips], () => {
    localStorage.setItem(
      'backtest_config',
      JSON.stringify({
        initialCapital: initialCapital.value,
        defaultLotSize: defaultLotSize.value,
        defaultSlPips: defaultSlPips.value,
        defaultTpPips: defaultTpPips.value,
      }),
    )
  })

  const totalTrades = computed(() => trades.value.length)
  const profitTrades = computed(() => trades.value.filter((t) => t.status === 'TP').length)
  const lossTrades = computed(() => trades.value.filter((t) => t.status === 'SL').length)
  const openTrades = computed(() => trades.value.filter((t) => t.status === 'OPEN').length)

  const winRate = computed(() => {
    const closed = profitTrades.value + lossTrades.value
    return closed === 0 ? 0 : Math.round((profitTrades.value / closed) * 100)
  })

  const netProfitPips = computed(() => {
    return trades.value.reduce((acc, t) => {
      if (t.status === 'TP') return acc + t.tpPips
      if (t.status === 'SL') return acc - (t.slPips || 0)
      return acc
    }, 0)
  })

  function getTradeProfitUsd(t: Trade) {
    if (t.status === 'TP') return t.tpPips * t.lotSize * 10
    if (t.status === 'SL') return -t.slPips * t.lotSize * 10
    return 0
  }

  const netProfitUsd = computed(() => {
    return trades.value.reduce((acc, t) => acc + getTradeProfitUsd(t), 0)
  })

  const currentBalance = computed(() => initialCapital.value + netProfitUsd.value)

  const marginCall = computed(() => {
    let balance = initialCapital.value
    const closedTrades = trades.value
      .filter((t) => t.status !== 'OPEN' && t.exitIndex !== null)
      .sort((a, b) => a.exitIndex! - b.exitIndex!)

    for (const t of closedTrades) {
      balance += getTradeProfitUsd(t)
      if (balance <= 0) {
        return { isMC: true, date: t.exitDate, index: t.exitIndex }
      }
    }
    return { isMC: false, date: null, index: null }
  })

  function addTrade(payload: {
    action: TradeAction
    entryPrice: number
    entryIndex: number
    entryDate: string
    slPips: number
    tpPips: number
    lotSize: number
  }) {
    const chartStore = useChartStore()
    const slDelta = payload.slPips * PIP_MULTIPLIER
    const tpDelta = payload.tpPips * PIP_MULTIPLIER

    const slPrice =
      payload.action === 'BUY' ? payload.entryPrice - slDelta : payload.entryPrice + slDelta

    const tpPrice =
      payload.action === 'BUY' ? payload.entryPrice + tpDelta : payload.entryPrice - tpDelta

    const trade: Trade = {
      id: Date.now(),
      pair: 'XAUUSD',
      action: payload.action,
      entryPrice: payload.entryPrice,
      entryIndex: payload.entryIndex,
      entryDate: payload.entryDate,
      slPips: payload.slPips,
      tpPips: payload.tpPips,
      slPrice,
      tpPrice,
      exitIndex: null,
      exitDate: null,
      exitPrice: null,
      status: 'OPEN',
      lotSize: payload.lotSize,
    }

    // Immediately scan for TP/SL resolution
    const scanResult = scanTrade(trade, chartStore.historyData)
    Object.assign(trade, scanResult)

    trades.value.push(trade)
    trades.value.sort((a, b) => b.entryIndex - a.entryIndex)
    return trade
  }

  function removeTrade(id: number) {
    trades.value = trades.value.filter((t) => t.id !== id)
  }

  function undoLastTrade() {
    if (trades.value.length > 0) {
      const maxId = Math.max(...trades.value.map(t => t.id))
      trades.value = trades.value.filter(t => t.id !== maxId)
    }
  }

  function rescanAll() {
    const chartStore = useChartStore()
    for (const trade of trades.value) {
      const result = scanTrade(trade, chartStore.historyData)
      Object.assign(trade, result)
    }
  }

  function exportToCsv(): void {
    const headers = [
      'PAIR',
      'Action',
      'Lot',
      'Tanggal Entry',
      'Tanggal Exit',
      'Entry',
      'TP',
      'SL',
      'TP Pips',
      'SL Pips',
      'USD',
      'Keterangan',
    ]
    const rows = trades.value.map((t) => [
      t.pair,
      t.action,
      t.lotSize ?? 0.1,
      t.entryDate,
      t.exitDate ?? '-',
      t.entryPrice.toFixed(2),
      t.tpPrice.toFixed(2),
      t.slPrice.toFixed(2),
      t.tpPips,
      t.slPips,
      getTradeProfitUsd(t).toFixed(2),
      t.status,
    ])

    const csvContent = [headers, ...rows].map((r) => r.join(';')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `XAUUSD_Backtest_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function exportToJson(): void {
    const jsonContent = JSON.stringify(trades.value, null, 2)
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `XAUUSD_Backtest_${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function importFromJson(file: File) {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string)
        if (Array.isArray(data)) {
          trades.value = data
        } else {
          alert('Invalid JSON format: Expected an array of trades.')
        }
      } catch {
        alert('Failed to read JSON file. Data might be corrupted.')
      }
    }
    reader.readAsText(file)
  }

  function clearAll() {
    trades.value = []
  }

  return {
    trades,
    totalTrades,
    profitTrades,
    lossTrades,
    openTrades,
    winRate,
    netProfitPips,
    netProfitUsd,
    currentBalance,
    marginCall,
    initialCapital,
    defaultLotSize,
    defaultSlPips,
    defaultTpPips,
    addTrade,
    removeTrade,
    undoLastTrade,
    rescanAll,
    exportToCsv,
    exportToJson,
    importFromJson,
    clearAll,
  }
})
