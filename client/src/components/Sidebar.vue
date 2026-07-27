<template>
  <aside class="sidebar" :class="{ 'sidebar--collapsed': isCollapsed }">
    <!-- Logo strip -->
    <div class="sidebar-logo">
      <div class="logo-mark"></div>
      <span class="logo-text" v-show="!isCollapsed">FactoryOS</span>
      <!-- v-html is safe: chevron strings are developer-authored SVG constants, not user input -->
      <button
        class="sidebar-toggle"
        @click="toggleCollapsed"
        :title="isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        v-html="chevronIcon"
      ></button>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.path"
        class="nav-item"
        :class="{ 'nav-item--active': isActive(item.path) }"
        :title="isCollapsed ? item.label : ''"
        @click="navigate(item.path)"
      >
        <!-- v-html is safe: icon strings are developer-authored SVG constants, not user input -->
        <span class="nav-icon" v-html="item.icon"></span>
        <span class="nav-label" v-show="!isCollapsed">{{ item.label }}</span>
      </button>
    </nav>

    <!-- Footer -->
    <div class="sidebar-footer">
      <button class="lang-btn" v-show="!isCollapsed" @click="toggleLang">
        {{ locale === 'en' ? '日本語' : 'English' }}
      </button>
      <div class="user-row">
        <button class="user-info-btn" @click="$emit('show-profile-details')">
          <div class="user-avatar">{{ userInitials }}</div>
          <span class="user-name" v-show="!isCollapsed">{{ userName }}</span>
        </button>
        <button class="tasks-btn" v-show="!isCollapsed" @click="$emit('show-tasks')">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
            <rect x="9" y="3" width="4" height="4" rx="1"/>
            <path d="M7 12l2 2 4-4"/>
          </svg>
          <span v-if="pendingTaskCount > 0" class="task-count">{{ pendingTaskCount }}</span>
        </button>
      </div>
    </div>
  </aside>
</template>

<script>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '../composables/useI18n'
import { useAuth } from '../composables/useAuth'
import { useSidebar } from '../composables/useSidebar'

const ICONS = {
  dashboard: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="7" height="7" rx="1"/><rect x="11" y="2" width="7" height="7" rx="1"/><rect x="2" y="11" width="7" height="7" rx="1"/><rect x="11" y="11" width="7" height="7" rx="1"/></svg>`,
  inventory: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6l8-4 8 4v8l-8 4-8-4V6z"/><path d="M10 2v16"/><path d="M2 6l8 4 8-4"/></svg>`,
  orders: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2h9l3 3v13a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M13 2v4h3"/><path d="M7 9h6M7 12h6M7 15h4"/></svg>`,
  finance: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="5" width="18" height="12" rx="2"/><path d="M1 9h18"/><circle cx="5" cy="13" r="1" fill="currentColor"/><circle cx="9" cy="13" r="1" fill="currentColor"/></svg>`,
  demand: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14l4-5 4 3 4-5 3-2"/><path d="M14 4h4v4"/></svg>`,
  reports: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16V8M7 16V4M12 16v-6M17 16v-9"/><path d="M1 16h18"/></svg>`,
}

// v-html is safe: chevron strings are developer-authored SVG constants, not user input
const CHEVRON_LEFT  = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 12L6 8l4-4"/></svg>`
const CHEVRON_RIGHT = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12l4-4-4-4"/></svg>`

export default {
  name: 'Sidebar',
  emits: ['show-profile-details', 'show-tasks'],
  setup() {
    const route = useRoute()
    const router = useRouter()
    const { t, currentLocale: locale, setLocale } = useI18n()
    const { currentUser } = useAuth()
    const { isCollapsed, toggleCollapsed } = useSidebar()

    const navItems = computed(() => [
      { path: '/',          label: t('nav.overview'),       icon: ICONS.dashboard },
      { path: '/inventory', label: t('nav.inventory'),      icon: ICONS.inventory },
      { path: '/orders',    label: t('nav.orders'),         icon: ICONS.orders    },
      { path: '/spending',  label: t('nav.finance'),        icon: ICONS.finance   },
      { path: '/demand',    label: t('nav.demandForecast'), icon: ICONS.demand    },
      { path: '/reports',   label: 'Reports',               icon: ICONS.reports   },
    ])

    const isActive = (path) => {
      if (path === '/') return route.path === '/'
      return route.path.startsWith(path)
    }

    const navigate = (path) => router.push(path)

    const toggleLang = () => setLocale(locale.value === 'en' ? 'ja' : 'en')

    const userInitials = computed(() => {
      const name = currentUser.value?.name || ''
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    })

    const userName = computed(() => currentUser.value?.name || '')

    const pendingTaskCount = computed(() =>
      (currentUser.value?.tasks || []).filter(t => t.status === 'pending').length
    )

    // Chevron points left (collapse) when expanded, right (expand) when collapsed
    const chevronIcon = computed(() => isCollapsed.value ? CHEVRON_RIGHT : CHEVRON_LEFT)

    return {
      navItems, isActive, navigate, locale, toggleLang,
      userInitials, userName, pendingTaskCount,
      isCollapsed, toggleCollapsed, chevronIcon
    }
  }
}
</script>

<style scoped>
.sidebar {
  width: 240px;
  position: fixed;
  top: 0; left: 0; bottom: 0;
  background: #1e293b;
  display: flex;
  flex-direction: column;
  z-index: 100;
  overflow-y: auto;
  overflow-x: hidden;
  transition: width 0.2s ease;
}

/* ── Collapsed state ─────────────────────────────────────── */
.sidebar--collapsed {
  width: 64px;
}

/* Logo strip */
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 64px;
  padding: 0 20px;
  border-bottom: 1px solid #334155;
  flex-shrink: 0;
}

.sidebar--collapsed .sidebar-logo {
  padding: 0;
  gap: 4px;
  justify-content: center;
}

.logo-mark {
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, #2563eb, #1e40af);
  border-radius: 6px;
  flex-shrink: 0;
}

.logo-text {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.01em;
  flex: 1;
  white-space: nowrap;
}

/* Toggle button */
.sidebar-toggle {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.15s ease, color 0.15s ease;
  padding: 0;
  font-family: inherit;
}

.sidebar-toggle:hover {
  background: #334155;
  color: #94a3b8;
}

/* Navigation */
.sidebar-nav {
  flex: 1;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
}

.sidebar--collapsed .sidebar-nav {
  padding: 12px 8px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 0 12px;
  height: 40px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
  text-align: left;
  font-family: inherit;
}

.nav-item:hover {
  background: #334155;
  color: #cbd5e1;
}

.nav-item--active {
  background: rgba(37, 99, 235, 0.15);
  color: #ffffff;
  border-left: 3px solid #2563eb;
  padding-left: 9px; /* compensates for 3px border so icon stays aligned */
}

/* Collapsed nav items: center the icon */
.sidebar--collapsed .nav-item {
  justify-content: center;
  padding: 0;
  gap: 0;
}

.sidebar--collapsed .nav-item--active {
  padding: 0;
  /* Keep the left-border indicator; icon remains visually centered */
}

.nav-icon {
  display: flex;
  align-items: center;
  flex-shrink: 0;
}

.nav-label {
  white-space: nowrap;
}

/* Footer */
.sidebar-footer {
  border-top: 1px solid #334155;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}

.sidebar--collapsed .sidebar-footer {
  padding: 12px 8px;
  align-items: center;
}

.lang-btn {
  background: #334155;
  border: none;
  border-radius: 6px;
  color: #94a3b8;
  font-size: 0.75rem;
  font-weight: 500;
  padding: 5px 10px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
  width: fit-content;
  font-family: inherit;
}

.lang-btn:hover {
  background: #475569;
  color: #cbd5e1;
}

.user-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.sidebar--collapsed .user-row {
  justify-content: center;
}

.user-info-btn {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 6px 8px;
  border-radius: 6px;
  transition: background 0.15s ease;
  min-width: 0;
  font-family: inherit;
}

.sidebar--collapsed .user-info-btn {
  flex: none;
  padding: 6px;
}

.user-info-btn:hover { background: #334155; }

.user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2563eb, #1e40af);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.688rem;
  font-weight: 700;
  color: white;
  flex-shrink: 0;
}

.user-name {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #cbd5e1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tasks-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: none;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
  flex-shrink: 0;
}

.tasks-btn:hover { background: #334155; color: #94a3b8; }

.task-count {
  position: absolute;
  top: 2px; right: 2px;
  min-width: 14px;
  height: 14px;
  background: #2563eb;
  border-radius: 99px;
  font-size: 0.625rem;
  font-weight: 700;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 3px;
}
</style>
