import type { Trade, Candle } from '@/types'
import { PIP_MULTIPLIER } from '@/composables/useChartMapper'

/**
 * Scans candle data after entryIndex to determine
 * whether TP or SL is hit first for a given trade.
 */
export function useTradeScanner() {
  function scanTrade(trade: Trade, candles: Candle[]): Partial<Trade> {
    const { entryPrice, entryIndex, action, slPips, tpPips } = trade

    const slDelta = slPips * PIP_MULTIPLIER
    const tpDelta = tpPips * PIP_MULTIPLIER

    let tpPrice: number
    let slPrice: number

    if (action === 'BUY') {
      tpPrice = entryPrice + tpDelta
      slPrice = entryPrice - slDelta
    } else {
      tpPrice = entryPrice - tpDelta
      slPrice = entryPrice + slDelta
    }

    for (let i = entryIndex + 1; i < candles.length; i++) {
      const candle = candles[i]!

      if (action === 'BUY') {
        // Check TP first (price went up to high first, then low)
        if (candle.high >= tpPrice) {
          return {
            status: 'TP',
            exitIndex: i,
            exitDate: candle.date,
            exitPrice: tpPrice,
            tpPrice,
            slPrice,
          }
        }
        if (candle.low <= slPrice) {
          return {
            status: 'SL',
            exitIndex: i,
            exitDate: candle.date,
            exitPrice: slPrice,
            tpPrice,
            slPrice,
          }
        }
      } else {
        // SELL: TP is below, SL is above
        if (candle.low <= tpPrice) {
          return {
            status: 'TP',
            exitIndex: i,
            exitDate: candle.date,
            exitPrice: tpPrice,
            tpPrice,
            slPrice,
          }
        }
        if (candle.high >= slPrice) {
          return {
            status: 'SL',
            exitIndex: i,
            exitDate: candle.date,
            exitPrice: slPrice,
            tpPrice,
            slPrice,
          }
        }
      }
    }

    // No hit found yet — still OPEN
    return { status: 'OPEN', exitIndex: null, exitDate: null, exitPrice: null, tpPrice, slPrice }
  }

  return { scanTrade }
}
