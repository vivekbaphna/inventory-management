# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Factory Inventory Management System — Vue 3 frontend, Python FastAPI backend, in-memory mock data (no database).

## Critical Tool Usage Rules

### Subagents
- **vue-expert**: MANDATORY for any `.vue` file creation or significant modification
- **code-reviewer**: Use after writing significant code
- **Explore**: Use for codebase exploration and pattern searches
- **general-purpose**: Use for complex multi-step tasks

### Skills
- **backend-api-test**: Use when writing or modifying tests in `tests/backend/`
- **saas-redesign**: Use to redesign the app UI into a SaaS-style vertical sidebar layout

### MCP Tools
- **ALWAYS use GitHub MCP tools** (`mcp__github__*`) for ALL GitHub operations
  - Exception: Local branches — use `git checkout -b` instead of `mcp__github__create_branch`
- **ALWAYS use Playwright MCP tools** (`mcp__playwright__*`) for browser testing
  - Frontend: `http://localhost:3000`, API: `http://localhost:8001`

## Commands

```bash
# Backend (port 8001)
cd server && uv run python main.py

# Frontend (port 3000)
cd client && npm run dev

# All backend tests
cd tests && uv run pytest backend/ -v

# Single test file
cd tests && uv run pytest backend/test_inventory.py -v

# Single test by name
cd tests && uv run pytest backend/test_dashboard.py::TestDashboardEndpoints::test_name -v

# Frontend production build
cd client && npm run build
```

No linter is configured in either project. Scripts in `scripts/` only work on macOS/Linux — on Windows run each server manually.

## Architecture

**Data flow:** `server/data/*.json` → loaded at startup into module-level Python lists in `server/mock_data.py` → filtered in `server/main.py` → Pydantic-validated response → Axios in `client/src/api.js` → Vue composables/views.

Data is in-memory only — a server restart reloads from JSON files. There is no persistence, ORM, or migration.

**App shell layout:** `App.vue` renders `.app-shell` (flex row). `Sidebar.vue` is fixed at 240px left; `.content-area` fills the remainder with `margin-left: 240px`. `FilterBar` sits at `top: 0` (sticky) inside `.content-area`, and `<router-view>` renders inside `.content-body` below it.

**Sidebar** (`client/src/components/Sidebar.vue`): handles navigation (6 routes), language toggle (EN ↔ JA via `useI18n`), and the user footer (avatar, name, tasks badge). It emits `show-profile-details` and `show-tasks` up to `App.vue`. `ProfileMenu` and `LanguageSwitcher` are no longer mounted in the app shell.

**Filter state** lives as 4 module-level `ref()`s in `client/src/composables/useFilters.js` (singleton pattern, no Vuex/Pinia). Every component calling `useFilters()` shares the same refs. `getCurrentFilters()` maps internal names to API params (`selectedLocation` → `warehouse`, `selectedPeriod` → `month`). The API client omits params whose value is `"all"` or falsy.

**Vue component style:** All files use `export default { name, components, setup() { return {...} } }` — traditional Composition API, NOT `<script setup>`. Explicit `return {}` is required in every `setup()`. Do not introduce `<script setup>`.

**Global CSS** is defined in the unscoped `<style>` block of `client/src/App.vue`. This is the design system — `.card`, `.badge`, `.stat-card`, `.table-container`, etc. Component `<style scoped>` blocks add overrides only.

**Internationalization:** `client/src/composables/useI18n.js` handles English/Japanese switching (persisted to `localStorage`). Currency auto-switches: USD default, JPY when locale is `ja` (rate hardcoded at 150:1 in `client/src/utils/currency.js`).

**Charts:** Custom SVG — no charting library.

**Mock auth:** `useAuth.js` has `isAuthenticated = ref(true)` always. No real login/logout flow.

## API Endpoints

| Endpoint | Filters supported |
|----------|------------------|
| `GET /api/inventory` | `warehouse`, `category` |
| `GET /api/inventory/{item_id}` | — |
| `GET /api/orders` | `warehouse`, `category`, `status`, `month` |
| `GET /api/orders/{order_id}` | — |
| `GET /api/dashboard/summary` | `warehouse`, `category`, `status`, `month` |
| `GET /api/demand` | none |
| `GET /api/backlog` | none |
| `GET /api/spending/summary` | none |
| `GET /api/spending/monthly` | none |
| `GET /api/spending/categories` | none |
| `GET /api/spending/transactions` | none |
| `GET /api/reports/quarterly` | none |
| `GET /api/reports/monthly-trends` | none |

**Month filter** uses substring match on ISO datetime strings (`2025-01` in `2025-01-08T10:19:00`). Quarter values like `Q1-2025` expand via `QUARTER_MAP` in `main.py`. Inventory accepts only `warehouse` and `category` — no `month` or `status`.

**Unimplemented endpoints** referenced in `api.js` but not in `main.py`: `/api/tasks` (CRUD) and `/api/purchase-orders`. These will 404 at runtime.

## Key Constraints

- Inventory filters don't support `month` (no time dimension on inventory data)
- `server/data/purchase_orders.json` contains only `[]`
- `client/src/views/Backlog.vue` exists but has no router entry — it's unreachable via navigation
- Revenue goals: $800K/month single, $9.6M YTD all months
- No emojis in UI
- Use unique keys in `v-for` (not index) — use `sku`, `month`, etc.
- Validate dates before calling `.getMonth()`
- Update Pydantic models in `server/main.py` when changing JSON data structure

## Design Tokens

**Content area** (from `App.vue` global CSS):

| Token | Value |
|-------|-------|
| Page bg | `#f8fafc` |
| Card bg | `#ffffff` |
| Text primary | `#0f172a` |
| Text secondary | `#64748b` |
| Border | `#e2e8f0` |
| Accent/active | `#2563eb` |
| Success | `#059669` |
| Warning | `#ea580c` |
| Danger | `#dc2626` |

**Sidebar** (from `Sidebar.vue` scoped CSS):

| Token | Value |
|-------|-------|
| Sidebar bg | `#1e293b` |
| Hover bg | `#334155` |
| Active bg | `rgba(37,99,235,0.15)` |
| Active border | `3px solid #2563eb` |
| Text muted | `#94a3b8` |
| Text default | `#cbd5e1` |
| Text active | `#ffffff` |

## Test Structure

55 tests across 3 files in `tests/backend/`, all class-based (`class TestXxx`). `conftest.py` adds `server/` to `sys.path` and provides a `client` fixture (`TestClient(app)`). Config in `tests/pytest.ini`: `testpaths = backend`, `asyncio_mode = auto`.
