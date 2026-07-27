---
name: saas-redesign
description: Redesign the Vue 3 app UI into a modern SaaS-style interface with a vertical navigation sidebar replacing the top nav bar, consistent spacing, and a polished professional look.
---

# SaaS UI Redesign Skill

Transforms this app's horizontal top-nav into a modern SaaS vertical-sidebar layout. Produces a fixed 240px dark sidebar with nav, user controls, and language toggle; the content area fills the remaining viewport with FilterBar stickied at the top.

## Step 1 — Read current state

Read these files before doing anything:
- `client/src/App.vue`
- `client/src/components/FilterBar.vue`
- `client/src/composables/useI18n.js` (confirm `locale`, `setLocale`, `t` exports)
- `client/src/composables/useAuth.js` (confirm `currentUser` shape: `.name`, `.tasks`)

## Step 2 — Delegate to vue-expert

Per CLAUDE.md mandatory rule, delegate ALL `.vue` file work to vue-expert. Pass it the full spec below.

## Step 3 — Verify

After vue-expert completes, take a Playwright screenshot of `http://localhost:3000`. Confirm:
- Sidebar visible on left, top nav gone
- Active nav item highlighted
- FilterBar sticks at top of content area (below sidebar logo level, not viewport top)
- User row in sidebar footer is visible

---

## Design Spec (pass this to vue-expert)

### Target layout

```
┌──────────────────────────────────────────────────────┐
│ ┌────────────┐ ┌──────────────────────────────────┐  │
│ │ FactoryOS  │ │ FilterBar (sticky top: 0)        │  │
│ │────────────│ │──────────────────────────────────│  │
│ │ Dashboard  │ │                                  │  │
│ │ Inventory  │ │  <router-view />                 │  │
│ │ Orders     │ │  padding: 24px                   │  │
│ │ Finance    │ │  background: #f8fafc             │  │
│ │ Demand     │ │                                  │  │
│ │ Reports    │ │                                  │  │
│ │────────────│ │                                  │  │
│ │ EN / JA    │ └──────────────────────────────────┘  │
│ │ John Doe   │                                        │
│ └────────────┘                                        │
└──────────────────────────────────────────────────────┘
  240px fixed      flex: 1, margin-left: 240px
```

### Sidebar design tokens

| Property | Value |
|----------|-------|
| Width | `240px` |
| Background | `#1e293b` |
| Hover bg | `#334155` |
| Active bg | `rgba(37, 99, 235, 0.15)` |
| Active left border | `3px solid #2563eb` |
| Divider color | `#334155` |
| Text muted | `#94a3b8` |
| Text default | `#cbd5e1` |
| Text active | `#ffffff` |

---

## File 1: CREATE `client/src/components/Sidebar.vue`

Use `export default { name, emits, setup() }` pattern (Options API — NOT `<script setup>`). This matches every other component the project's original author wrote.

```vue
<template>
  <aside class="sidebar">
    <!-- Logo -->
    <div class="sidebar-logo">
      <div class="logo-mark"></div>
      <span class="logo-text">FactoryOS</span>
    </div>

    <!-- Navigation -->
    <nav class="sidebar-nav">
      <button
        v-for="item in navItems"
        :key="item.path"
        class="nav-item"
        :class="{ 'nav-item--active': isActive(item.path) }"
        @click="navigate(item.path)"
      >
        <!-- v-html is safe here: icon strings are developer-authored SVG constants, not user input -->
        <span class="nav-icon" v-html="item.icon"></span>
        <span>{{ item.label }}</span>
      </button>
    </nav>

    <!-- Footer: language toggle + user row -->
    <div class="sidebar-footer">
      <button class="lang-btn" @click="toggleLang">
        {{ locale === 'en' ? '日本語' : 'English' }}
      </button>
      <div class="user-row">
        <button class="user-info-btn" @click="$emit('show-profile-details')">
          <div class="user-avatar">{{ userInitials }}</div>
          <span class="user-name">{{ userName }}</span>
        </button>
        <button class="tasks-btn" @click="$emit('show-tasks')">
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

// Stroke-based inline SVG icons (20×20 viewBox, Heroicons-style)
const ICONS = {
  dashboard: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="7" height="7" rx="1"/><rect x="11" y="2" width="7" height="7" rx="1"/><rect x="2" y="11" width="7" height="7" rx="1"/><rect x="11" y="11" width="7" height="7" rx="1"/></svg>`,
  inventory: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6l8-4 8 4v8l-8 4-8-4V6z"/><path d="M10 2v16"/><path d="M2 6l8 4 8-4"/></svg>`,
  orders: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2h9l3 3v13a1 1 0 01-1 1H4a1 1 0 01-1-1V3a1 1 0 011-1z"/><path d="M13 2v4h3"/><path d="M7 9h6M7 12h6M7 15h4"/></svg>`,
  finance: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="5" width="18" height="12" rx="2"/><path d="M1 9h18"/><circle cx="5" cy="13" r="1" fill="currentColor"/><circle cx="9" cy="13" r="1" fill="currentColor"/></svg>`,
  demand: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 14l4-5 4 3 4-5 3-2"/><path d="M14 4h4v4"/></svg>`,
  reports: `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16V8M7 16V4M12 16v-6M17 16v-9"/><path d="M1 16h18"/></svg>`,
}

export default {
  name: 'Sidebar',
  emits: ['show-profile-details', 'show-tasks'],
  setup() {
    const route = useRoute()
    const router = useRouter()
    const { t, locale, setLocale } = useI18n()
    const { currentUser } = useAuth()

    const navItems = computed(() => [
      { path: '/',          label: t('nav.overview'),        icon: ICONS.dashboard },
      { path: '/inventory', label: t('nav.inventory'),       icon: ICONS.inventory },
      { path: '/orders',    label: t('nav.orders'),          icon: ICONS.orders    },
      { path: '/spending',  label: t('nav.finance'),         icon: ICONS.finance   },
      { path: '/demand',    label: t('nav.demandForecast'),  icon: ICONS.demand    },
      { path: '/reports',   label: 'Reports',                icon: ICONS.reports   },
    ])

    const isActive = (path) => {
      if (path === '/') return route.path === '/'
      return route.path.startsWith(path)
    }

    const navigate = (path) => router.push(path)

    // Simple two-option toggle — no dropdown needed
    const toggleLang = () => setLocale(locale.value === 'en' ? 'ja' : 'en')

    const userInitials = computed(() => {
      const name = currentUser.value?.name || ''
      return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    })

    const userName = computed(() => currentUser.value?.name || '')

    const pendingTaskCount = computed(() =>
      (currentUser.value?.tasks || []).filter(t => t.status === 'pending').length
    )

    return { navItems, isActive, navigate, locale, toggleLang, userInitials, userName, pendingTaskCount }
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
}

/* Nav items */
.sidebar-nav {
  flex: 1;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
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
}

.nav-item:hover {
  background: #334155;
  color: #cbd5e1;
}

.nav-item--active {
  background: rgba(37, 99, 235, 0.15);
  color: #ffffff;
  /* 3px left border indicator; compensate with -3px padding so label stays aligned */
  border-left: 3px solid #2563eb;
  padding-left: 9px;
}

.nav-icon {
  display: flex;
  align-items: center;
  flex-shrink: 0;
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
```

**Note:** If `useI18n()` does not expose `setLocale`, check the composable and use whatever function it exports to change locale (e.g., `toggleLocale`, `switchLocale`, `locale.value = 'ja'`).

---

## File 2: MODIFY `client/src/App.vue`

### Template — replace the entire `<template>` block

```vue
<template>
  <div class="app-shell">
    <Sidebar
      @show-profile-details="showProfileDetails = true"
      @show-tasks="showTasks = true"
    />
    <div class="content-area">
      <FilterBar />
      <main class="content-body">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      :tasks="tasks"
      @close="showTasks = false"
      @add-task="addTask"
      @delete-task="deleteTask"
      @toggle-task="toggleTask"
    />
  </div>
</template>
```

### Script — update imports and components object

Remove `ProfileMenu` and `LanguageSwitcher` from imports and the `components: {}` object.
Add `Sidebar`:

```js
import Sidebar from './components/Sidebar.vue'
// ... keep FilterBar, ProfileDetailsModal, TasksModal

export default {
  name: 'App',
  components: {
    Sidebar,
    FilterBar,
    ProfileDetailsModal,
    TasksModal
  },
  // setup() stays exactly the same — no changes needed
}
```

### CSS — replace nav-related rules, keep everything else

**Remove these rule blocks entirely:**
- `.top-nav { … }`
- `.nav-container { … }`
- `.nav-container > .nav-tabs { … }`
- `.nav-container > .language-switcher { … }`
- `.logo { … }`
- `.logo h1 { … }`
- `.subtitle { … }`
- `.nav-tabs { … }`
- `.nav-tabs a { … }`
- `.nav-tabs a:hover { … }`
- `.nav-tabs a.active { … }`
- `.nav-tabs a.active::after { … }`

**Replace `.app { … }` with:**
```css
.app-shell {
  display: flex;
  min-height: 100vh;
}
```

**Replace `.main-content { … }` with:**
```css
.content-area {
  flex: 1;
  margin-left: 240px;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.content-body {
  flex: 1;
  max-width: 1600px;
  width: 100%;
  margin: 0 auto;
  padding: 1.5rem 2rem;
}
```

**Keep all other CSS unchanged:** `.page-header`, `.stats-grid`, `.stat-card`, `.card`, `.card-header`, `.card-title`, `.table-container`, `table`, `thead`, `th`, `td`, `tbody tr`, `.badge`, `.loading`, `.error`.

---

## File 3: MODIFY `client/src/components/FilterBar.vue`

Single CSS change in the `.filters-bar` rule:

```css
/* Before */
.filters-bar {
  position: sticky;
  top: 70px;   /* ← was offset for the old top nav height */
  z-index: 90;
  /* ... */
}

/* After */
.filters-bar {
  position: sticky;
  top: 0;   /* sidebar is fixed, not in flow — FilterBar sticks to top of content-area */
  z-index: 90;
  /* ... */
}
```

Also remove `max-width: 1600px` and `margin: 0 auto` from `.filters-container` if present — the sidebar already constrains available width.

---

## Verification checklist

- [ ] Sidebar visible at left, 240px wide, dark background
- [ ] Top nav completely gone — no horizontal nav bar
- [ ] Active route highlighted with blue left border + tinted background
- [ ] Clicking nav items navigates correctly
- [ ] FilterBar sticks to top of content area when scrolling
- [ ] Language toggle in footer switches EN ↔ JA
- [ ] Clicking user name/avatar opens ProfileDetailsModal
- [ ] Clicking tasks icon opens TasksModal
- [ ] No horizontal overflow or layout breaks
