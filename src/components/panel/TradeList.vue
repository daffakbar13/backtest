<script setup lang="ts">
import { useTradeStore } from '@/stores/tradeStore'

const tradeStore = useTradeStore()

function statusClass(status: string) {
  return {
    'badge-profit': status === 'TP',
    'badge-loss': status === 'SL',
    'badge-open': status === 'OPEN',
  }
}

function actionClass(action: string) {
  return action === 'BUY' ? 'text-buy' : 'text-sell'
}
</script>

<template>
  <div class="trade-list-wrap">
    <!-- Trade Settings -->
    <div class="trade-settings-bar">
      <div class="setting-field" title="Initial Capital Balance">
        <label class="setting-label">Capital</label>
        <div class="setting-input-wrap">
          <span class="setting-unit" style="margin-right: 4px;">$</span>
          <input v-model.number="tradeStore.initialCapital" type="number" min="1" class="setting-input" style="width: 70px" />
        </div>
      </div>
      <div class="setting-sep">·</div>
      <div class="setting-field" title="Default Lot Size">
        <label class="setting-label">Lot</label>
        <div class="setting-input-wrap">
          <input v-model.number="tradeStore.defaultLotSize" type="number" min="0.01" step="0.01" class="setting-input" style="width: 50px" />
        </div>
      </div>
      <div class="setting-sep">·</div>
      <div class="setting-field">
        <label class="setting-label">Default SL</label>
        <div class="setting-input-wrap">
          <input v-model.number="tradeStore.defaultSlPips" type="number" min="1" class="setting-input" title="Default SL pips" />
          <span class="setting-unit">pips</span>
        </div>
      </div>
      <div class="setting-sep">·</div>
      <div class="setting-field">
        <label class="setting-label">Default TP</label>
        <div class="setting-input-wrap">
          <input v-model.number="tradeStore.defaultTpPips" type="number" min="1" class="setting-input" title="Default TP pips" />
          <span class="setting-unit">pips</span>
        </div>
      </div>
      <div class="setting-rr">
        R:R
        <span class="rr-badge">1 : {{ (tradeStore.defaultTpPips / tradeStore.defaultSlPips).toFixed(1) }}</span>
      </div>
    </div>
    <!-- Stats bar -->
    <div class="stats-bar">
      <div class="stat-item">
        <span class="stat-label">Total</span>
        <span class="stat-value">{{ tradeStore.totalTrades }}</span>
      </div>
      <div class="stat-divider" />
      <div class="stat-item">
        <span class="stat-label">Win</span>
        <span class="stat-value text-profit">{{ tradeStore.profitTrades }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Loss</span>
        <span class="stat-value text-loss">{{ tradeStore.lossTrades }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">Open</span>
        <span class="stat-value text-open">{{ tradeStore.openTrades }}</span>
      </div>
      <div class="stat-divider" />
      <div class="stat-item">
        <span class="stat-label">Win Rate</span>
        <span class="stat-value text-accent">{{ tradeStore.winRate }}%</span>
      </div>
      <div class="stat-divider" />
      <div class="stat-item">
        <span class="stat-label">Net Pips</span>
        <span class="stat-value" :class="tradeStore.netProfitPips >= 0 ? 'text-profit' : 'text-loss'">
          {{ tradeStore.netProfitPips > 0 ? '+' : '' }}{{ tradeStore.netProfitPips }}
        </span>
      </div>
      <div class="stat-divider" />
      <div class="stat-item" title="Current Balance">
        <span class="stat-label">Balance</span>
        <span class="stat-value" :class="tradeStore.currentBalance >= tradeStore.initialCapital ? 'text-profit' : 'text-loss'">
          ${{ tradeStore.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
        </span>
      </div>
    </div>

    <!-- Margin Call Alert -->
    <div v-if="tradeStore.marginCall.isMC" class="margin-call-banner">
      <span class="mc-icon">⚠️</span>
      <strong>MARGIN CALL TRIGGERED</strong>
      <span class="mc-detail">
        on {{ tradeStore.marginCall.date }} (Candle Index #{{ tradeStore.marginCall.index }})
      </span>
    </div>

    <!-- Empty state -->
    <div v-if="!tradeStore.trades.length" class="empty-list">
      <div class="empty-icon">📊</div>
      <div class="empty-text">Click on the chart to place a trade</div>
    </div>

    <!-- Trade table -->
    <div v-else class="table-container">
      <table class="trade-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Action</th>
            <th>Entry Date</th>
            <th>Entry</th>
            <th>TP</th>
            <th>SL</th>
            <th>Exit Date</th>
            <th>Pips</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(trade, i) in tradeStore.trades" :key="trade.id">
            <td class="text-muted">{{ tradeStore.trades.length - i }}</td>
            <td>
              <span class="font-mono font-semibold" :class="actionClass(trade.action)">
                {{ trade.action }}
              </span>
            </td>
            <td class="font-mono text-secondary">{{ trade.entryDate }}</td>
            <td class="font-mono">{{ trade.entryPrice.toFixed(2) }}</td>
            <td class="font-mono text-profit">{{ trade.tpPrice.toFixed(2) }}</td>
            <td class="font-mono text-loss">{{ trade.slPrice.toFixed(2) }}</td>
            <td class="font-mono text-secondary">{{ trade.exitDate ?? '—' }}</td>
            <td class="font-mono text-secondary">
              TP: {{ trade.tpPips }} / SL: {{ trade.slPips }}
            </td>
            <td>
              <span class="badge" :class="statusClass(trade.status)">{{ trade.status }}</span>
            </td>
            <td>
              <button
                class="btn btn-danger btn-sm"
                title="Delete trade"
                @click="tradeStore.removeTrade(trade.id)"
              >✕</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.trade-list-wrap {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* Trade Settings Bar */
.trade-settings-bar {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  gap: 12px;
  background: var(--bg-primary);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
  overflow-x: auto;
}

.setting-field {
  display: flex;
  align-items: center;
  gap: 6px;
}

.setting-label {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.setting-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.setting-input {
  width: 50px;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 12px;
  padding: 2px 4px;
  text-align: right;
  outline: none;
  transition: border-color var(--transition-fast);
}

.setting-input:focus {
  border-color: var(--text-accent);
}

.setting-input::-webkit-outer-spin-button,
.setting-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.setting-input[type='number'] {
  -moz-appearance: textfield;
}

.setting-unit {
  font-size: 10px;
  color: var(--text-muted);
  margin-left: 4px;
}

.setting-sep {
  color: var(--border-strong);
  font-size: 14px;
}

.setting-rr {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 500;
  text-transform: uppercase;
}

.rr-badge {
  background: rgba(77, 158, 255, 0.1);
  color: var(--text-accent);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
}

/* Stats Bar */
.stats-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 16px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 10px;
  gap: 1px;
}

.stat-label {
  font-size: 10px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-value {
  font-size: 15px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--text-primary);
}

.stat-divider {
  width: 1px;
  height: 32px;
  background: var(--border-subtle);
  margin: 0 4px;
}

/* Empty state */
.empty-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-muted);
}

.empty-icon { font-size: 36px; opacity: 0.4; }
.empty-text { font-size: 13px; }

/* Table */
.table-container {
  flex: 1;
  overflow-y: auto;
  overflow-x: auto;
}

.trade-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.trade-table th {
  position: sticky;
  top: 0;
  background: var(--bg-secondary);
  color: var(--text-muted);
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid var(--border-subtle);
  z-index: 1;
}

.trade-table td {
  padding: 7px 12px;
  border-bottom: 1px solid var(--border-subtle);
  white-space: nowrap;
  color: var(--text-primary);
}

.trade-table tbody tr:hover {
  background: var(--bg-hover);
}

.trade-table tbody tr:last-child td {
  border-bottom: none;
}

/* Margin Call Banner */
.margin-call-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(255, 77, 77, 0.15);
  color: var(--color-loss, #ff4d4d);
  padding: 10px 16px;
  font-size: 13px;
  border-bottom: 1px solid rgba(255, 77, 77, 0.3);
}

.mc-icon {
  font-size: 16px;
}

.mc-detail {
  opacity: 0.9;
  font-family: var(--font-mono);
}
</style>
