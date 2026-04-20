<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useChartStore } from '@/stores/chartStore'
import { useTradeStore } from '@/stores/tradeStore'
import { useCsvParser } from '@/composables/useCsvParser'
import AppHeader from '@/components/ui/AppHeader.vue'
import CandlestickChart from '@/components/chart/CandlestickChart.vue'
import TradeEntryModal from '@/components/panel/TradeEntryModal.vue'
import TradeList from '@/components/panel/TradeList.vue'

const chartStore = useChartStore()
const tradeStore = useTradeStore()
const { parseFromUrl } = useCsvParser()

// Modal state
const showModal = ref(false)
const pendingEntry = ref<{ price: number; index: number; date: string } | null>(null)

// Layout state
const isPanelMinimized = ref(false)

// Load CSV on mount
onMounted(async () => {
  chartStore.isLoading = true
  try {
    const candles = await parseFromUrl('/XAU H4.csv')
    chartStore.setHistoryData(candles)
  } catch (e) {
    chartStore.error = 'Failed to load XAU H4.csv from /public directory.'
    console.error(e)
  } finally {
    chartStore.isLoading = false
  }
})

// Undo support (CMD+Z)
function handleKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    const target = e.target as HTMLElement
    // Ignore if focus is in an input field to preserve text undo
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
      return
    }

    e.preventDefault()
    tradeStore.undoLastTrade()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

function onChartClick(payload: { price: number; index: number; date: string }) {
  pendingEntry.value = payload
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  pendingEntry.value = null
}

function onTradeConfirmed() {
  closeModal()
}
</script>

<template>
  <div class="app-layout">
    <AppHeader />

    <div class="app-body">
      <!-- Chart Area -->
      <div class="chart-area" :class="{ 'is-expanded': isPanelMinimized }">
        <CandlestickChart @chart-click="onChartClick" />
      </div>

      <!-- Trade List Panel -->
      <div class="trade-panel" :class="{ 'is-minimized': isPanelMinimized }">
        <div class="panel-header" @click="isPanelMinimized = !isPanelMinimized" title="Toggle Panel">
          <span class="panel-title">Trade Journal</span>
          <button class="btn btn-ghost btn-sm toggle-btn">
            {{ isPanelMinimized ? '▲ Expand' : '▼ Minimize' }}
          </button>
        </div>
        <TradeList v-show="!isPanelMinimized" />
      </div>
    </div>

    <!-- Trade Entry Modal (Opsi A) -->
    <Transition name="fade">
      <TradeEntryModal
        v-if="showModal && pendingEntry"
        :entry-price="pendingEntry.price"
        :entry-index="pendingEntry.index"
        :entry-date="pendingEntry.date"
        @close="closeModal"
        @confirm="onTradeConfirmed"
      />
    </Transition>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-primary);
}

.app-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

/* Chart takes 60% of vertical space */
.chart-area {
  flex: 0 0 60%;
  overflow: hidden;
  border-bottom: 1px solid var(--border-subtle);
  transition: flex 0.3s ease;
}

.chart-area.is-expanded {
  flex: 1 1 auto;
}

/* Trade list takes remaining 40% */
.trade-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-primary);
  transition: flex 0.3s ease;
}

.trade-panel.is-minimized {
  flex: 0 0 auto;
}

.panel-header {
  padding: 10px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-secondary);
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  user-select: none;
}

.panel-title {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-secondary);
}

.toggle-btn {
  font-size: 10px;
  padding: 2px 8px;
  opacity: 0.7;
}

.panel-header:hover .toggle-btn {
  opacity: 1;
}
</style>
