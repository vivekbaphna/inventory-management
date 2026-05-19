<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>

      <!-- CARD 1: Budget slider -->
      <div class="card budget-card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.budgetLabel') }}</h3>
        </div>
        <div class="budget-body">
          <div class="slider-row">
            <label class="slider-label">{{ t('restocking.budgetLabel') }}</label>
            <span class="budget-value">{{ currencySymbol }}{{ budget.toLocaleString() }}</span>
          </div>
          <input type="range" min="0" max="50000" step="500" v-model.number="budget" class="budget-slider" />
          <div class="budget-stats">
            <div class="budget-stat">
              <div class="stat-label">{{ t('restocking.totalCost') }}</div>
              <div class="stat-value info">{{ currencySymbol }}{{ totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</div>
            </div>
            <div class="budget-stat">
              <div class="stat-label">{{ t('restocking.budgetUsed') }}</div>
              <div class="stat-value">{{ budgetUtilization.toFixed(1) }}%</div>
            </div>
            <div class="budget-stat">
              <div class="stat-label">{{ t('restocking.remainingBudget') }}</div>
              <div class="stat-value" :class="remainingBudget >= 0 ? 'success' : 'danger'">
                {{ currencySymbol }}{{ remainingBudget.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Success / error banners -->
      <div v-if="orderSuccess" class="success-banner">{{ t('restocking.orderSuccess') }}</div>
      <div v-if="orderError" class="error">{{ orderError }}</div>

      <!-- CARD 2: Recommendations table -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.recommendedItems') }} ({{ recommendedItems.length }})</h3>
          <button @click="placeOrder" :disabled="recommendedItems.length === 0 || placing" class="btn-primary">
            {{ placing ? t('restocking.placing') : t('restocking.placeOrder') }}
          </button>
        </div>
        <div v-if="lowStockItems.length === 0" class="empty-state">{{ t('restocking.noItemsBelow') }}</div>
        <div v-else-if="recommendedItems.length === 0" class="empty-state">{{ t('restocking.noItemsInBudget') }}</div>
        <div v-else>
          <div class="table-container">
            <table class="restock-table">
              <thead>
                <tr>
                  <th class="col-sku">SKU</th>
                  <th class="col-name">{{ t('inventory.table.itemName') }}</th>
                  <th class="col-urgency">{{ t('restocking.urgency') }}</th>
                  <th class="col-warehouse">{{ t('inventory.table.warehouse') }}</th>
                  <th class="col-category">{{ t('inventory.table.category') }}</th>
                  <th class="col-qty">{{ t('restocking.qtyToOrder') }}</th>
                  <th class="col-unit">{{ t('restocking.unitCost') }}</th>
                  <th class="col-cost">{{ t('restocking.orderCost') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in recommendedItems" :key="item.sku">
                  <td class="col-sku"><strong>{{ item.sku }}</strong></td>
                  <td class="col-name">{{ item.name }}</td>
                  <td class="col-urgency">
                    <span :class="['badge', item.urgencyTier]">{{ t(`trends.${item.urgencyTier}`) }}</span>
                  </td>
                  <td class="col-warehouse">{{ item.warehouse }}</td>
                  <td class="col-category">{{ item.category }}</td>
                  <td class="col-qty">{{ item.deficitQty }}</td>
                  <td class="col-unit">{{ currencySymbol }}{{ item.unit_cost.toFixed(2) }}</td>
                  <td class="col-cost"><strong>{{ currencySymbol }}{{ item.orderCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="order-footer">
            <span class="lead-time-note">{{ t('restocking.leadTime') }}</span>
            <span class="expected-delivery-note">{{ t('restocking.expectedDelivery') }}: <strong>{{ expectedDeliveryDate }}</strong></span>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'

const { t, currentLocale, currentCurrency } = useI18n()

const loading = ref(true)
const error = ref(null)
const placing = ref(false)
const orderSuccess = ref(false)
const orderError = ref(null)
const allInventory = ref([])
const budget = ref(15000)

const currencySymbol = computed(() => currentCurrency.value === 'JPY' ? '¥' : '$')

const loadInventory = async () => {
  try {
    loading.value = true
    error.value = null
    allInventory.value = await api.getInventory({})
  } catch (err) {
    error.value = 'Failed to load inventory: ' + err.message
  } finally {
    loading.value = false
  }
}

onMounted(loadInventory)

// Items below reorder point, enriched and sorted by urgency descending
const lowStockItems = computed(() => {
  return allInventory.value
    .filter(item => item.quantity_on_hand < item.reorder_point)
    .map(item => {
      const deficitQty = item.reorder_point - item.quantity_on_hand
      const urgencyScore = deficitQty / item.reorder_point
      return {
        ...item,
        deficitQty,
        urgencyScore,
        // urgencyTier maps to badge class: increasing (high), stable (medium), decreasing (low)
        urgencyTier: urgencyScore > 0.5 ? 'increasing' : urgencyScore >= 0.25 ? 'stable' : 'decreasing',
        orderCost: deficitQty * item.unit_cost
      }
    })
    .sort((a, b) => b.urgencyScore - a.urgencyScore)
})

// Greedy fill: include items in urgency order until budget is exhausted
const recommendedItems = computed(() => {
  let remaining = budget.value
  return lowStockItems.value.filter(item => {
    if (item.orderCost <= remaining) {
      remaining -= item.orderCost
      return true
    }
    return false
  })
})

const totalCost = computed(() => recommendedItems.value.reduce((sum, i) => sum + i.orderCost, 0))
const remainingBudget = computed(() => budget.value - totalCost.value)
const budgetUtilization = computed(() => budget.value > 0 ? (totalCost.value / budget.value) * 100 : 0)

const expectedDeliveryDate = computed(() => {
  const d = new Date()
  d.setDate(d.getDate() + 14)
  const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
})

// Groups recommended items by warehouse and fires one POST per warehouse
const placeOrder = async () => {
  if (recommendedItems.value.length === 0 || placing.value) return
  placing.value = true
  orderError.value = null
  orderSuccess.value = false
  try {
    const byWarehouse = {}
    for (const item of recommendedItems.value) {
      if (!byWarehouse[item.warehouse]) byWarehouse[item.warehouse] = []
      byWarehouse[item.warehouse].push(item)
    }
    const orderPromises = Object.entries(byWarehouse).map(([warehouse, items]) => {
      const orderItems = items.map(item => ({
        sku: item.sku,
        name: item.name,
        quantity: item.deficitQty,
        unit_price: item.unit_cost
      }))
      const warehouseTotal = items.reduce((sum, i) => sum + i.orderCost, 0)
      const category = items[0].category
      return api.createRestockingOrder({
        items: orderItems,
        warehouse,
        category,
        total_value: Math.round(warehouseTotal * 100) / 100
      })
    })
    await Promise.all(orderPromises)
    orderSuccess.value = true
  } catch (err) {
    orderError.value = t('restocking.orderError') + ': ' + err.message
  } finally {
    placing.value = false
  }
}
</script>

<style scoped>
.budget-body {
  padding: 0.5rem 0 0.25rem;
}

.slider-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.875rem;
}

.slider-label {
  font-size: 0.938rem;
  font-weight: 500;
  color: #475569;
}

.budget-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.025em;
}

.budget-slider {
  width: 100%;
  height: 6px;
  accent-color: #2563eb;
  cursor: pointer;
  margin-bottom: 1.25rem;
}

.budget-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  padding-top: 1.25rem;
  border-top: 1px solid #e2e8f0;
}

.budget-stat .stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
  margin-bottom: 0.375rem;
}

.budget-stat .stat-value {
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
}

.budget-stat .stat-value.info    { color: #2563eb; }
.budget-stat .stat-value.success { color: #059669; }
.budget-stat .stat-value.danger  { color: #dc2626; }

.btn-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.625rem 1.5rem;
  border-radius: 6px;
  font-size: 0.938rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.btn-primary:hover:not(:disabled) { background: #1d4ed8; }
.btn-primary:disabled { background: #94a3b8; cursor: not-allowed; }

.empty-state {
  padding: 3rem;
  text-align: center;
  color: #64748b;
  font-size: 0.938rem;
}

.success-banner {
  background: #d1fae5;
  border: 1px solid #6ee7b7;
  color: #065f46;
  padding: 0.875rem 1.25rem;
  border-radius: 8px;
  margin-bottom: 1.25rem;
  font-weight: 500;
  font-size: 0.938rem;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
  border-radius: 0 0 10px 10px;
  /* Pull flush against card edges, overriding card padding */
  margin: 0 -1.25rem -1.25rem;
  font-size: 0.875rem;
}

.lead-time-note { color: #64748b; }
.expected-delivery-note { color: #0f172a; }

.restock-table { table-layout: fixed; width: 100%; }
.col-sku      { width: 110px; }
.col-name     { width: auto; }
.col-urgency  { width: 110px; }
.col-warehouse{ width: 130px; }
.col-category { width: 140px; }
.col-qty      { width: 100px; }
.col-unit     { width: 100px; }
.col-cost     { width: 120px; }
</style>
