export interface Candle {
  date: string // "2010.01.04 00:00"
  open: number
  high: number
  low: number
  close: number
  volume: number
  index: number
}

export type TradeAction = 'BUY' | 'SELL'
export type TradeStatus = 'OPEN' | 'TP' | 'SL'

export interface Trade {
  id: number
  pair: string
  action: TradeAction
  entryPrice: number
  entryIndex: number
  entryDate: string
  slPips: number
  tpPips: number
  slPrice: number
  tpPrice: number
  exitIndex: number | null
  exitDate: string | null
  exitPrice: number | null
  status: TradeStatus
  lotSize: number
}
