import { ref } from 'vue'

// Singleton collapsed state — shared across all callers (same pattern as useFilters.js)
const isCollapsed = ref(false)

export function useSidebar() {
  const toggleCollapsed = () => {
    isCollapsed.value = !isCollapsed.value
  }

  return { isCollapsed, toggleCollapsed }
}
