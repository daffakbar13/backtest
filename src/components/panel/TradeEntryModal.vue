<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useTradeStore } from '@/stores/tradeStore'
import type { TradeAction } from '@/types'

const props = defineProps<{
  entryPrice: number
  entryIndex: number
  entryDate: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'confirm'): void
}>()

const tradeStore = useTradeStore()

const action = ref<TradeAction>('BUY')
const slPips = ref(tradeStore.defaultSlPips)
const tpPips = ref(tradeStore.defaultTpPips)
const lotSize = ref(tradeStore.defaultLotSize)

// Sync back to store so default persists across modal opens
watch(slPips, (v) => (tradeStore.defaultSlPips = v))
watch(tpPips, (v) => (tradeStore.defaultTpPips = v))
watch(lotSize, (v) => (tradeStore.defaultLotSize = v))

const slPrice = computed(() => {
  const delta = slPips.value * 0.1
  return action.value === 'BUY' ? props.entryPrice - delta : props.entryPrice + delta
})

const tpPrice = computed(() => {
  const delta = tpPips.value * 0.1
  return action.value === 'BUY' ? props.entryPrice + delta : props.entryPrice - delta
})

const rr = computed(() => {
  if (slPips.value <= 0) return '∞'
  return (tpPips.value / slPips.value).toFixed(2)
})

function confirm() {
  tradeStore.addTrade({
    action: action.value,
    entryPrice: props.entryPrice,
    entryIndex: props.entryIndex,
    entryDate: props.entryDate,
    slPips: slPips.value,
    tpPips: tpPips.value,
    lotSize: lotSize.value,
  })
  emit('confirm')
}

function onOverlayClick(e: MouseEvent) {
  if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-overlay" @click="onOverlayClick">
      <div class="modal-box">
        <!-- Header -->
        <div class="modal-header">
          <div>
            <div class="modal-title">New Trade</div>
            <div class="modal-subtitle font-mono text-muted">XAUUSD · H4 · {{ entryDate }}</div>
          </div>
          <button class="btn btn-ghost btn-sm" @click="emit('close')">✕</button>
        </div>

        <!-- Entry price -->
        <div class="entry-display">
          <span class="label">Entry Price</span>
          <span class="entry-price font-mono">{{ entryPrice.toFixed(2) }}</span>
        </div>

        <!-- BUY / SELL toggle -->
        <!-- <div class="action-toggle">
          <button class="btn btn-buy" :class="{ active: action === 'BUY' }" @click="action = 'BUY'">
            ▲ BUY
          </button>
          <button
            class="btn btn-sell"
            :class="{ active: action === 'SELL' }"
            @click="action = 'SELL'"
          >
            ▼ SELL
          </button>
        </div> -->

        <!-- SL / TP inputs -->
        <div class="pip-grid">
          <div class="pip-field">
            <label class="label">SL (Pips)</label>
            <input v-model.number="slPips" type="number" min="1" class="input" />
            <div class="pip-price text-loss font-mono">
              {{ slPrice.toFixed(2) }}
            </div>
          </div>
          <div class="pip-field">
            <label class="label">TP (Pips)</label>
            <input v-model.number="tpPips" type="number" min="1" class="input" />
            <div class="pip-price text-profit font-mono">
              {{ tpPrice.toFixed(2) }}
            </div>
          </div>
          <div class="pip-field" style="grid-column: span 2">
            <label class="label">Lot Size</label>
            <input v-model.number="lotSize" type="number" min="0.01" step="0.01" class="input" />
          </div>
        </div>

        <!-- Risk:Reward -->
        <div class="rr-row">
          <span class="text-muted text-sm">Risk:Reward</span>
          <span class="rr-value font-mono text-accent">1 : {{ rr }}</span>
        </div>

        <!-- Actions -->
        <div class="modal-actions">
          <button
            class="btn btn-sell"
            @click="
              () => {
                action = 'SELL'
                confirm()
              }
            "
          >
            ▼ Open SELL
          </button>
          <button
            class="btn btn-buy"
            @click="
              () => {
                action = 'BUY'
                confirm()
              }
            "
          >
            ▲ Open BUY
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 2px;
}

.modal-subtitle {
  font-size: 11px;
  color: var(--text-muted);
}

.entry-display {
  background: var(--bg-primary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 10px 14px;
  margin-bottom: 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.entry-price {
  font-size: 22px;
  font-weight: 700;
  color: var(--color-open);
}

.action-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 16px;
}

.action-toggle .btn {
  padding: 10px;
  font-size: 13px;
  font-weight: 600;
  justify-content: center;
}

.pip-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}

.pip-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.pip-price {
  font-size: 11px;
  margin-top: 3px;
}

.rr-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: var(--bg-primary);
  border-radius: var(--radius-md);
  margin-bottom: 16px;
}

.rr-value {
  font-size: 15px;
  font-weight: 600;
}

.modal-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.modal-actions .btn {
  flex: 1;
  justify-content: center;
  padding: 10px;
  font-size: 13px;
  font-weight: 600;
}
</style>
