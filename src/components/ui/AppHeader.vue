<script setup lang="ts">
import { ref } from 'vue'
import { useTradeStore } from '@/stores/tradeStore'
import { useChartStore } from '@/stores/chartStore'

const tradeStore = useTradeStore()
const chartStore = useChartStore()

const gotoDate = ref('')

function onGoToDate() {
  if (gotoDate.value) {
    chartStore.goToDate(gotoDate.value)
  }
}

function onImportJson(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files && input.files.length > 0 && input.files[0]) {
    tradeStore.importFromJson(input.files[0])
    input.value = ''
  }
}
</script>

<template>
  <header class="app-header">
    <!-- Left: Logo + Pair info -->
    <div class="header-left">
      <div class="header-logo">
        <span class="logo-icon">◆</span>
        <span class="logo-text">Backtest</span>
      </div>
      <div class="header-divider" />
      <div class="header-pair">
        <span class="pair-name">XAUUSD</span>
        <span class="pair-tf">H4</span>
      </div>
      <div v-if="chartStore.historyData.length" class="header-info">
        <span class="info-chip">{{ chartStore.historyData.length.toLocaleString() }} candles</span>
      </div>
      <div v-if="chartStore.historyData.length" class="header-divider" />
      <div v-if="chartStore.historyData.length" class="header-goto">
        <input
          type="date"
          v-model="gotoDate"
          @change="onGoToDate"
          class="goto-input"
          title="Go to specific date"
        />
      </div>
    </div>

    <div class="header-right">
      <label class="btn btn-ghost btn-sm" title="Import JSON Data">
        ↑ Import
        <input type="file" accept=".json" style="display: none" @change="onImportJson" />
      </label>

      <button
        v-if="tradeStore.trades.length > 0"
        class="btn btn-ghost btn-sm"
        title="Export JSON Data"
        @click="tradeStore.exportToJson()"
      >
        ↓ Export JSON
      </button>

      <button
        v-if="tradeStore.trades.length > 0"
        class="btn btn-ghost btn-sm"
        title="Clear all trades"
        @click="tradeStore.clearAll()"
      >
        Clear All
      </button>

      <button
        class="btn btn-primary btn-sm"
        :disabled="tradeStore.trades.length === 0"
        @click="tradeStore.exportToCsv()"
      >
        ↓ Export CSV
      </button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
  z-index: 50;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.header-logo {
  display: flex;
  align-items: center;
  gap: 6px;
}

.logo-icon {
  color: var(--text-accent);
  font-size: 16px;
}

.logo-text {
  font-size: 14px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.header-divider {
  width: 1px;
  height: 20px;
  background: var(--border-default);
}

.header-pair {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.pair-name {
  font-size: 14px;
  font-weight: 700;
  font-family: var(--font-mono);
  color: var(--text-primary);
}

.pair-tf {
  font-size: 11px;
  color: var(--text-muted);
  font-family: var(--font-mono);
  background: var(--bg-tertiary);
  padding: 1px 6px;
  border-radius: 4px;
  border: 1px solid var(--border-subtle);
}

.header-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.info-chip {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg-tertiary);
  border: 1px solid var(--border-subtle);
  padding: 2px 8px;
  border-radius: 20px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Go To Date Input */
.goto-input {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 11px;
  padding: 4px 6px;
  outline: none;
  transition: border-color var(--transition-fast);
}

.goto-input:focus {
  border-color: var(--text-accent);
}

.goto-input::-webkit-calendar-picker-indicator {
  filter: invert(0.8);
  cursor: pointer;
}
</style>
