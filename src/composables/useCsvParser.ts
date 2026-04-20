import type { Candle } from '@/types'

/**
 * Parse XAUUSD H4 CSV file (comma-separated)
 * Format: Date,Time,O,H,L,C,V
 * Example: 2010.01.04,00:00,1094.61,1099.15,1093.08,1097.87,9623
 */
export function useCsvParser() {
  async function parseFromUrl(url: string): Promise<Candle[]> {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Failed to fetch CSV: ${response.status}`)
    const text = await response.text()
    return parseCsvText(text)
  }

  function parseCsvText(text: string): Candle[] {
    const lines = text
      .split('\n')
      .map((l) => l.trim().replace(/\r/g, ''))
      .filter((l) => l.length > 0)

    const candles: Candle[] = []

    for (let i = 0; i < lines.length; i++) {
      const parts = lines[i]!.split(',')
      if (parts.length < 6) continue

      const [datePart, timePart, open, high, low, close, volume] = parts

      // Skip header row if present
      if (isNaN(parseFloat(open!))) continue

      candles.push({
        date: `${datePart} ${timePart}`,
        open: parseFloat(open!),
        high: parseFloat(high!),
        low: parseFloat(low!),
        close: parseFloat(close!),
        volume: parseInt(volume ?? '0'),
        index: i,
      })
    }

    // Re-assign index correctly (after filtering)
    candles.forEach((c, i) => (c.index = i))

    return candles
  }

  return { parseFromUrl, parseCsvText }
}
