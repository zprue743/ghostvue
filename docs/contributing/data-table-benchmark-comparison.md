# Data table benchmark comparison

This page records a browser comparison of the themed `GhostDataTable` and the
PrimeVue `DataTable` on the same 10,000 `Invoice` rows. It measures
input-to-paint for a sort, a global filter keystroke, and a single-row
selection, as proposed in the DataTable spec's
[Performance](/specs/data-table#performance) section.

The results are informational. They come from one run on one machine, are not
a CI gate, and say nothing about features, accessibility, or bundle size.
Rerun the [setup below](#reproduce) on your own hardware before drawing
conclusions. For Node timings of the GhostVue processing stages, run
`pnpm bench:data-table` (`tests/bench/data-table-processing.bench.ts`).

## Method

- **Libraries.** `@ghostvue/themes` and `@ghostvue/vue` 0.6.0 with
  `@ghostvue/themes/default.css`; `primevue` 4.5.5 with the Aura preset from
  `@primeuix/themes` 2.0.3. Both on `vue` 3.5.48. PrimeVue 4 is the MIT
  `v4-stable` line; PrimeVue 5 needs a license key and shows a banner without
  one, which would add DOM work to every measurement.
- **Builds.** Production builds from `vite build` (Vite 8.4.4,
  `@vitejs/plugin-vue` 6.1.2), served by `vite preview`. One page per library.
  Neither library is installed in this repository; the project lives outside
  it.
- **Rows.** `createInvoices()` below generates 10,000 rows from a seeded
  PRNG (mulberry32, seed `20261218`). Both pages import the same module, so
  the data is identical. Fields: `id`, `customer`, `amount` (number), and
  `issuedAt` (`Date`). The array is `markRaw` in both pages.
- **Table.** Three columns (Customer, Amount, Issued) plus a row selection
  checkbox column, paginated at 25 rows per page. Both tables render only the
  current page (25 `<tr>`). The search field is the same native
  `<input type="search">` outside the table, bound to each library's global
  filter, so only table work differs. PrimeVue uses `removable-sort` so both
  tables cycle ascending, descending, and unsorted.
- **Scenarios.** Each runs in a fresh browser context and page load.
  - _Sort:_ click the Amount header's sort control. Every click changes the
    order.
  - _Filter:_ fill the search field with `Customer 12` (201 matches),
    `Customer 45` (222 matches), then an empty value (10,000 rows), in turn.
  - _Selection:_ click the checkbox of one row on the current page, moving to
    the next row on each run.
  - _Baseline:_ click a heading that does nothing. This is the floor of the
    measurement.
- **Input-to-paint.** Playwright performs the real click or fill. A one-shot
  capture listener on `window` takes `performance.now()` before any library
  handler runs. A `requestAnimationFrame` loop then checks once per frame for
  the new state in the DOM (the first row's text changed, or the clicked row
  carries the library's selected attribute). The end time is taken in the next
  `requestAnimationFrame` callback, after the frame that showed the new state.
  Times are therefore quantized to frames; the baseline row shows the floor.
- **Runs and statistic.** 5 warm-up runs, then 50 measured runs per scenario
  and library. The table reports the median and the 95th percentile (linear
  interpolation), in milliseconds.
- **Browser and machine.** Chromium 158.0.8127.88 (Playwright 1.63.0
  `chromium.launch()` defaults: headless shell, no GPU, no CPU throttling),
  1280 x 900 viewport. A cloud container with 4 vCPUs of an Intel Xeon
  processor, 16 GB RAM, Ubuntu 24.04.5, Node.js 22.23.5. Recorded on
  December 18, 2026.

## Results

10,000 rows, 25 rows per page, times in ms.

| Scenario                 | GhostVue median | GhostVue p95 | PrimeVue median | PrimeVue p95 |
| ------------------------ | --------------: | -----------: | --------------: | -----------: |
| Baseline (no-op click)   |            29.4 |         29.8 |            29.6 |         30.4 |
| Sort (Amount header)     |            29.5 |         30.3 |            75.1 |         90.0 |
| Filter (one input event) |            28.1 |         28.7 |            60.0 |         70.5 |
| Single-row selection     |            28.8 |         29.2 |            29.8 |         30.3 |

A result at the baseline means the new state was painted in the first frame
after the input. On this machine, GhostVue reached that frame in all three
scenarios. PrimeVue did for selection; its sort and filter medians were about
46 ms and 32 ms above the baseline. A `GhostDataTableViewport` (virtualized)
row was not measured.

## Reproduce

Requires Node.js 22 or later. Create an empty directory outside the GhostVue
checkout, add the files below, then run:

```bash
npm install
npx playwright install chromium
npx vite build
npx vite preview --port 4173 --strictPort &
node bench.cjs
```

`bench.cjs` prints the browser version and a table with the median, p95,
minimum, and maximum per scenario and library, and the number of rendered body
rows (25) as a check that both tables stay paginated.

`package.json`:

```json
{
  "name": "dt-bench",
  "private": true,
  "type": "module",
  "dependencies": {
    "@ghostvue/themes": "0.6.0",
    "@ghostvue/vue": "0.6.0",
    "@primeuix/themes": "2.0.3",
    "primevue": "4.5.5",
    "vue": "3.5.48"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "6.1.2",
    "playwright": "1.63.0",
    "vite": "8.4.4"
  }
}
```

`vite.config.js`:

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    rollupOptions: { input: ['ghostvue.html', 'primevue.html'] },
  },
})
```

`ghostvue.html` (for `primevue.html`, drop `class="ghost-theme"` and load
`/src/primevue.js`):

```html
<!doctype html>
<html lang="en" class="ghost-theme">
  <head>
    <meta charset="utf-8" />
    <title>ghostvue 10k</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/ghostvue.js"></script>
  </body>
</html>
```

`src/rows.js`, shared by both pages:

```js
// Shared verbatim by both apps: 10,000 seeded Invoice rows.
const SEED = 20261218
const ROW_COUNT = 10_000

// mulberry32: a small deterministic PRNG, so every run gets identical rows.
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const PAGE_SIZE = 25

export function createInvoices(count = ROW_COUNT, seed = SEED) {
  const random = mulberry32(seed)
  const start = Date.UTC(2026, 0, 1)
  return Array.from({ length: count }, (_, index) => ({
    id: `inv-${String(index + 1).padStart(5, '0')}`,
    customer: `Customer ${String(Math.floor(random() * 5000)).padStart(4, '0')}`,
    amount: Math.round(random() * 10_000_000) / 100,
    issuedAt: new Date(start + Math.floor(random() * 365) * 86_400_000),
  }))
}
```

`src/ghostvue.js`:

```js
import { createApp } from 'vue'
import '@ghostvue/themes/default.css'
import App from './GhostVueApp.vue'

createApp(App).mount('#app')
```

`src/GhostVueApp.vue`:

```vue
<script setup>
import { markRaw, ref } from 'vue'
import {
  GhostDataTable,
  GhostDataTablePreset,
  GhostPagination,
  defineDataTableColumns,
} from '@ghostvue/themes'
import { PAGE_SIZE, createInvoices } from './rows.js'

// markRaw: neither table needs deep reactivity on the rows.
const rows = markRaw(createInvoices())
const helper = defineDataTableColumns()
const columns = [
  helper.accessorKey('customer', { header: 'Customer' }),
  helper.accessorKey('amount', { header: 'Amount' }),
  helper.accessorKey('issuedAt', { header: 'Issued' }),
]
const filter = ref('')
const selected = ref([])
const pagination = ref({ pageIndex: 1, pageSize: PAGE_SIZE })
</script>

<template>
  <h1>Invoices</h1>
  <label>Search <input id="search" v-model="filter" type="search" /></label>
  <GhostDataTable
    v-model:global-filter="filter"
    v-model:selected-row-ids="selected"
    v-model:pagination="pagination"
    :data="rows"
    :columns="columns"
    :get-row-id="(row) => row.id"
    enable-row-selection
    aria-label="Invoices"
  >
    <GhostDataTablePreset
      :columns="columns"
      :show-global-filter="false"
      :layout-slots="['footer']"
      empty-title="No invoices"
    >
      <template #footer="{ pagination: page, pageCount, setPageIndex }">
        <GhostPagination
          :model-value="page.pageIndex"
          :page-count="pageCount"
          aria-label="Invoice pages"
          @update:model-value="setPageIndex"
        />
      </template>
    </GhostDataTablePreset>
  </GhostDataTable>
</template>
```

`src/primevue.js`:

```js
import { createApp } from 'vue'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import App from './PrimeVueApp.vue'

createApp(App)
  .use(PrimeVue, { theme: { preset: Aura } })
  .mount('#app')
```

`src/PrimeVueApp.vue`:

```vue
<script setup>
import { markRaw, ref } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import { FilterMatchMode } from '@primevue/core/api'
import { PAGE_SIZE, createInvoices } from './rows.js'

// markRaw: neither table needs deep reactivity on the rows.
const rows = markRaw(createInvoices())
const filters = ref({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
})
const selected = ref([])
</script>

<template>
  <h1>Invoices</h1>
  <label>
    Search <input id="search" v-model="filters.global.value" type="search" />
  </label>
  <DataTable
    v-model:filters="filters"
    v-model:selection="selected"
    :value="rows"
    data-key="id"
    :global-filter-fields="['customer', 'amount', 'issuedAt']"
    paginator
    removable-sort
    :rows="PAGE_SIZE"
    aria-label="Invoices"
  >
    <Column selection-mode="multiple" />
    <Column field="customer" header="Customer" sortable />
    <Column field="amount" header="Amount" sortable />
    <Column field="issuedAt" header="Issued" sortable />
  </DataTable>
</template>
```

`bench.cjs`:

```js
// Drives both production builds with Playwright and prints input-to-paint
// timings. Usage: node bench.cjs [baseUrl]
const { chromium } = require('playwright')

const BASE = process.argv[2] ?? 'http://localhost:4173'
const WARMUP = 5
const RUNS = 50

// Library-specific selectors. Everything else is shared.
const LIBS = {
  ghostvue: {
    sortTarget: 'thead button:has-text("Amount")',
    rowCheckbox: (i) => `tbody tr:nth-child(${i + 1}) td:first-child input`,
    rowSelected: 'tr[data-selected="true"]',
  },
  primevue: {
    sortTarget: 'thead th:has-text("Amount")',
    rowCheckbox: (i) => `tbody tr:nth-child(${i + 1}) td:first-child input`,
    rowSelected: 'tr[data-p-selected="true"]',
  },
}

const NEEDLES = ['Customer 12', 'Customer 45', '']

// Runs in the page. Arms a one-shot capture listener on window, so it fires
// before any library handler. t0 is taken there; the done() check runs once
// per frame, and t1 is taken in the frame after the one where the DOM first
// shows the new state (double requestAnimationFrame), i.e. after that paint.
function arm({ type, check, selector, index }) {
  const firstRowText = () => document.querySelector('tbody tr')?.textContent
  const rowSelected = () =>
    document.querySelector(`tbody tr:nth-child(${index + 1})`).matches(selector)
  const before =
    check === 'firstRow'
      ? firstRowText()
      : check === 'selected' && rowSelected()
  const done = () => {
    if (check === 'none') return true
    return check === 'firstRow'
      ? firstRowText() !== before
      : rowSelected() !== before
  }
  window.__result = undefined
  window.addEventListener(
    type,
    () => {
      const t0 = performance.now()
      const poll = () => {
        if (!done()) return requestAnimationFrame(poll)
        requestAnimationFrame(() => {
          window.__result = performance.now() - t0
        })
      }
      requestAnimationFrame(poll)
    },
    { capture: true, once: true },
  )
}

async function measure(page, lib, scenario, step) {
  const cfg = LIBS[lib]
  if (scenario === 'baseline') {
    // A click that changes nothing: the floor of this measurement.
    await page.evaluate(arm, { type: 'click', check: 'none' })
    await page.click('h1')
  } else if (scenario === 'sort') {
    await page.evaluate(arm, { type: 'click', check: 'firstRow' })
    await page.click(cfg.sortTarget)
  } else if (scenario === 'filter') {
    await page.evaluate(arm, { type: 'input', check: 'firstRow' })
    await page.fill('#search', NEEDLES[step % NEEDLES.length])
  } else {
    const index = step % 25
    await page.evaluate(arm, {
      type: 'click',
      check: 'selected',
      selector: cfg.rowSelected,
      index,
    })
    await page.click(cfg.rowCheckbox(index))
  }
  await page.waitForFunction(() => window.__result !== undefined)
  return page.evaluate(() => window.__result)
}

const quantile = (sorted, q) => {
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

;(async () => {
  const browser = await chromium.launch()
  console.log(`Browser: ${browser.browserType().name()} ${browser.version()}`)
  const results = []
  for (const scenario of ['baseline', 'sort', 'filter', 'select']) {
    for (const lib of Object.keys(LIBS)) {
      // A fresh context and page load per library and scenario.
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
      })
      const page = await context.newPage()
      await page.goto(`${BASE}/${lib}.html`)
      await page.waitForSelector('tbody tr:nth-child(25)')
      const samples = []
      for (let step = 0; step < WARMUP + RUNS; step += 1) {
        const ms = await measure(page, lib, scenario, step)
        if (step >= WARMUP) samples.push(ms)
      }
      const rendered = await page.locator('tbody tr').count()
      await context.close()
      samples.sort((a, b) => a - b)
      results.push({
        scenario,
        lib,
        runs: samples.length,
        median: quantile(samples, 0.5).toFixed(1),
        p95: quantile(samples, 0.95).toFixed(1),
        min: samples[0].toFixed(1),
        max: samples.at(-1).toFixed(1),
        renderedRows: rendered,
      })
    }
  }
  await browser.close()
  console.table(results)
})()
```
