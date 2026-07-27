<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && backlogItem" class="modal-overlay" @click="close">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">{{ mode === 'create' ? 'Create Purchase Order' : 'Purchase Order' }}</h3>
            <button class="close-button" @click="close" aria-label="Close">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div class="item-details">
              <div class="item-meta">
                <div class="item-sku">{{ backlogItem.item_sku }}</div>
                <h4 class="item-name">{{ backlogItem.item_name }}</h4>
              </div>
              <span :class="['badge', backlogItem.priority]">{{ backlogItem.priority }}</span>
            </div>

            <div class="shortage-info">
              <div class="shortage-stat">
                <span class="stat-label">Quantity Needed</span>
                <span class="stat-value">{{ backlogItem.quantity_needed }}</span>
              </div>
              <div class="shortage-stat">
                <span class="stat-label">Quantity Available</span>
                <span class="stat-value">{{ backlogItem.quantity_available }}</span>
              </div>
              <div class="shortage-stat danger">
                <span class="stat-label">Shortage</span>
                <span class="stat-value">{{ shortage }}</span>
              </div>
            </div>

            <form class="po-form" @submit.prevent="submitForm">
              <div class="form-group">
                <label class="form-label" for="po-quantity">Quantity to Order</label>
                <input
                  id="po-quantity"
                  v-model.number="formQuantity"
                  type="number"
                  class="form-input"
                  min="1"
                  required
                />
              </div>
              <div class="form-group">
                <label class="form-label" for="po-notes">Notes (optional)</label>
                <textarea
                  id="po-notes"
                  v-model="formNotes"
                  class="form-textarea"
                  rows="3"
                  placeholder="Add any notes about this purchase order..."
                ></textarea>
              </div>
            </form>
          </div>

          <div class="modal-footer">
            <button class="btn-secondary" type="button" @click="close">Cancel</button>
            <button class="btn-primary" type="button" @click="submitForm">Create PO</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script>
import { ref, computed, watch } from 'vue'

export default {
  name: 'PurchaseOrderModal',
  props: {
    isOpen: {
      type: Boolean,
      default: false
    },
    backlogItem: {
      type: Object,
      default: null
    },
    mode: {
      type: String,
      default: 'create'
    }
  },
  emits: ['close', 'po-created'],
  setup(props, { emit }) {
    const formQuantity = ref(0)
    const formNotes = ref('')

    const shortage = computed(() => {
      if (!props.backlogItem) return 0
      return Math.max(0, props.backlogItem.quantity_needed - props.backlogItem.quantity_available)
    })

    // Reset form and default quantity to shortage amount when modal opens or item changes
    watch(
      () => props.backlogItem,
      (item) => {
        if (item) {
          formQuantity.value = Math.max(0, item.quantity_needed - item.quantity_available)
          formNotes.value = ''
        }
      },
      { immediate: true }
    )

    const close = () => {
      emit('close')
    }

    const submitForm = () => {
      if (!formQuantity.value || formQuantity.value < 1) return
      emit('po-created', {
        order_id: props.backlogItem.order_id,
        sku: props.backlogItem.item_sku,
        quantity: formQuantity.value,
        notes: formNotes.value
      })
      close()
    }

    return {
      formQuantity,
      formNotes,
      shortage,
      close,
      submitForm
    }
  }
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-container {
  background: #ffffff;
  border-radius: 10px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
  max-width: 480px;
  width: 100%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.modal-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
  letter-spacing: -0.02em;
}

.close-button {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 0.375rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: background 0.15s ease, color 0.15s ease;
}

.close-button:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.item-details {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid #e2e8f0;
}

.item-meta {
  min-width: 0;
}

.item-sku {
  font-size: 0.8rem;
  font-family: 'Monaco', 'Courier New', monospace;
  color: #64748b;
  margin-bottom: 0.25rem;
}

.item-name {
  font-size: 1rem;
  font-weight: 600;
  color: #0f172a;
  margin: 0;
}

.shortage-info {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.75rem;
}

.shortage-stat {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.shortage-stat.danger {
  background: #fef2f2;
  border-color: #fecaca;
}

.stat-label {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.shortage-stat.danger .stat-label {
  color: #991b1b;
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.shortage-stat.danger .stat-value {
  color: #dc2626;
}

.po-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.form-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #0f172a;
}

.form-input,
.form-textarea {
  padding: 0.625rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.875rem;
  color: #0f172a;
  background: #ffffff;
  font-family: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  outline: none;
}

.form-input:focus,
.form-textarea:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 80px;
}

.modal-footer {
  padding: 1.25rem 1.5rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.btn-secondary {
  padding: 0.625rem 1.25rem;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-weight: 500;
  font-size: 0.875rem;
  color: #334155;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
  font-family: inherit;
}

.btn-secondary:hover {
  background: #e2e8f0;
  border-color: #cbd5e1;
}

.btn-primary {
  padding: 0.625rem 1.25rem;
  background: #2563eb;
  border: 1px solid #2563eb;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.875rem;
  color: #ffffff;
  cursor: pointer;
  transition: background 0.15s ease;
  font-family: inherit;
}

.btn-primary:hover {
  background: #1d4ed8;
}

/* Modal transition */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.2s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.95);
}
</style>
