/**
 * Chart coordinate mapping: converts price/index to SVG pixel coordinates
 * XAUUSD uses 0.1 pip multiplier (1 pip = 0.1 price points)
 */

export const PIP_MULTIPLIER = 0.1 // 1 pip Gold = 0.1 price points

export interface ChartViewport {
  canvasWidth: number
  canvasHeight: number
  paddingLeft: number
  paddingRight: number
  paddingTop: number
  paddingBottom: number
  viewStart: number // first candle index visible
  viewEnd: number // last candle index visible
  priceMin: number
  priceMax: number
}

export function useChartMapper(viewport: () => ChartViewport) {
  function getX(candleIndex: number): number {
    const vp = viewport()
    const { canvasWidth, paddingLeft, paddingRight, viewStart, viewEnd } = vp
    const drawWidth = canvasWidth - paddingLeft - paddingRight
    const totalCandles = viewEnd - viewStart
    if (totalCandles <= 0) return paddingLeft
    const ratio = (candleIndex - viewStart) / totalCandles
    return paddingLeft + ratio * drawWidth
  }

  function getCandleWidth(
    totalVisible: number,
    canvasWidth: number,
    paddingLeft: number,
    paddingRight: number,
  ): number {
    const drawWidth = canvasWidth - paddingLeft - paddingRight
    const raw = drawWidth / totalVisible
    return Math.max(2, raw - 4) // 8px gap between candles
  }

  function getY(price: number): number {
    const vp = viewport()
    const { canvasHeight, paddingTop, paddingBottom, priceMin, priceMax } = vp
    const drawHeight = canvasHeight - paddingTop - paddingBottom
    const priceRange = priceMax - priceMin
    if (priceRange === 0) return paddingTop + drawHeight / 2
    const ratio = (priceMax - price) / priceRange
    return paddingTop + ratio * drawHeight
  }

  function priceFromY(pixelY: number): number {
    const vp = viewport()
    const { canvasHeight, paddingTop, paddingBottom, priceMin, priceMax } = vp
    const drawHeight = canvasHeight - paddingTop - paddingBottom
    const ratio = (pixelY - paddingTop) / drawHeight
    return priceMax - ratio * (priceMax - priceMin)
  }

  function indexFromX(pixelX: number): number {
    const vp = viewport()
    const { canvasWidth, paddingLeft, paddingRight, viewStart, viewEnd } = vp
    const drawWidth = canvasWidth - paddingLeft - paddingRight
    const ratio = (pixelX - paddingLeft) / drawWidth
    return Math.round(viewStart + ratio * (viewEnd - viewStart))
  }

  function pipsToPrice(pips: number): number {
    return pips * PIP_MULTIPLIER
  }

  return { getX, getY, priceFromY, indexFromX, getCandleWidth, pipsToPrice }
}
