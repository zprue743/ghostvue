/**
 * Mounts a production bundle in jsdom, drives each component once, and prints
 * what it observed as JSON for the smoke script to judge. Runs inside the
 * scratch consumer, so it only sees the installed tarballs.
 *
 *   node mount.mjs                              # all-in page in dist/
 *   node mount.mjs dist-opt-in opt-in.html      # opt-in theme CSS page
 *
 * Components a page does not render are reported as null and judged only for
 * the page that renders them.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { JSDOM } from 'jsdom'

// jsdom neither runs scripts nor loads subresources by default. Scripts and
// stylesheet links are still removed from the parsed document: the bundle is
// imported directly below, and jsdom does not apply CSS layout anyway.
const [outDir = 'dist', page = 'index.html'] = process.argv.slice(2)
const { window } = new JSDOM(readFileSync(`${outDir}/${page}`, 'utf8'), {
  url: 'http://localhost/',
  pretendToBeVisual: true,
})
for (const node of window.document.querySelectorAll('script, link')) {
  node.remove()
}
for (const key of Object.getOwnPropertyNames(window)) {
  if (key in globalThis) continue
  Object.defineProperty(globalThis, key, {
    configurable: true,
    get: () => window[key],
  })
}

// Node has its own global Event, so the loop above kept it. Packed code that
// tests `event instanceof Event` (DataTable's multi-sort check) would then
// reject every jsdom event, which no browser does.
Object.defineProperty(globalThis, 'Event', {
  configurable: true,
  get: () => window.Event,
})

const errors = []
window.addEventListener('error', (event) => {
  errors.push(String(event.error ?? event.message))
})
process.on('unhandledRejection', (reason) => errors.push(String(reason)))

const entry = readdirSync(`${outDir}/assets`).find((file) =>
  file.endsWith('.js'),
)
await import(pathToFileURL(`${outDir}/assets/${entry}`).href)

// Vue flushes on microtasks; transitions and focus moves may use timers.
const settle = () => new Promise((resolve) => setTimeout(resolve, 50))
const smoke = (name) => document.querySelector(`[data-smoke="${name}"]`)
const dialogs = () =>
  [...document.querySelectorAll('[role="dialog"]')].map((dialog) =>
    dialog.textContent.replace(/\s+/g, ' ').trim(),
  )
await settle()

const input = smoke('input')
const selectTrigger = smoke('select-trigger')
const save = smoke('save')
const result = {
  mounted: Boolean(document.querySelector('#app main')),
  input: {
    tag: input?.tagName ?? null,
    value: input?.value ?? null,
    label:
      document.querySelector(`label[for="${input?.id}"]`)?.textContent.trim() ??
      null,
  },
  button: save ? { tag: save.tagName, text: save.textContent.trim() } : null,
  select: {
    role: selectTrigger?.getAttribute('role') ?? null,
    value: selectTrigger?.textContent.trim() ?? null,
  },
}

selectTrigger?.click()
await settle()
// Closed listboxes stay mounted (hidden), so read only the one this trigger
// controls.
const regionListbox = document.getElementById(
  selectTrigger?.getAttribute('aria-controls') ?? '',
)
result.select.options = [
  ...(regionListbox?.querySelectorAll('[role="option"]') ?? []),
].map((option) => option.textContent.trim())

/**
 * Where a teleported part landed and which palette host it inherits tokens
 * from. Portaled parts leave #app, so the host must be an ancestor of the
 * portal target (<html> in both pages) or the recipe has no tokens.
 *
 * @param {string} selector
 */
const portalPlacement = (selector) => {
  const node = document.querySelector(selector)
  return node
    ? {
        teleported: !node.closest('#app'),
        theme:
          node
            .closest('[data-ghost-theme]')
            ?.getAttribute('data-ghost-theme') ?? null,
        themed: node.hasAttribute('data-themed'),
      }
    : null
}

/**
 * Entries a form would submit now, as `name=value` strings in tree order.
 * Uses jsdom's FormData: Node's global one, kept by the copy loop above,
 * cannot read a form element.
 *
 * @param {string} name `data-smoke` name of the form.
 */
const entries = (name) => {
  const form = smoke(name)
  return form
    ? [...new window.FormData(form)].map(
        ([key, value]) => `${key}=${String(value)}`,
      )
    : null
}

// 0.2.0 form additions (FormRecipes.vue), absent on the opt-in page. They
// run before the modal Dialog and Drawer, whose focus traps would otherwise
// keep focus from returning to the search input.
if (smoke('checkbox-form')) {
  const group = smoke('checkbox-group')
  result.checkboxGroup = {
    tag: group?.tagName ?? null,
    legend: group?.querySelector('legend')?.textContent.trim() ?? null,
    initial: entries('checkbox-form'),
  }
  smoke('checkbox-customer')?.click()
  await settle()
  result.checkboxGroup.afterCheck = entries('checkbox-form')
  smoke('checkbox-form')?.reset()
  await settle()
  result.checkboxGroup.afterReset = entries('checkbox-form')

  const multiTrigger = smoke('select-multiple-trigger')
  result.selectMultiple = {
    role: multiTrigger?.getAttribute('role') ?? null,
    initial: entries('select-multiple-form'),
  }
  multiTrigger?.click()
  await settle()
  const listbox = document.querySelector(
    '[data-smoke="select-multiple-content"][role="listbox"], [data-smoke="select-multiple-content"] [role="listbox"]',
  )
  result.selectMultiple.multiselectable =
    listbox?.getAttribute('aria-multiselectable') ?? null
  smoke('select-multiple-pager')?.click()
  await settle()
  result.selectMultiple.afterToggle = entries('select-multiple-form')
  // Multiple mode keeps the listbox open while the user toggles options.
  result.selectMultiple.openAfterToggle = Boolean(
    listbox?.isConnected &&
    multiTrigger?.getAttribute('aria-expanded') === 'true',
  )
  result.selectMultiple.pagerSelected =
    smoke('select-multiple-pager')?.getAttribute('aria-selected') ?? null

  const fieldset = smoke('fieldset')
  const street = smoke('fieldset-street')
  result.fieldset = {
    tag: fieldset?.tagName ?? null,
    legend: fieldset?.querySelector('legend')?.textContent.trim() ?? null,
    describedBy: fieldset?.getAttribute('aria-describedby') ?? null,
    streetLabel:
      document
        .querySelector(`label[for="${street?.id}"]`)
        ?.textContent.trim() ?? null,
    initial: entries('fieldset-form'),
  }
  if (fieldset) fieldset.disabled = true
  await settle()
  result.fieldset.whenDisabled = entries('fieldset-form')
  result.fieldset.streetDisabled = street?.matches(':disabled') ?? null

  const unitInput = smoke('unit-input')
  const unitIds =
    unitInput?.getAttribute('aria-describedby')?.split(/\s+/) ?? []
  result.unitSuffix = {
    firstDescription: unitIds[0]
      ? (document.getElementById(unitIds[0])?.textContent.trim() ?? null)
      : null,
    entries: entries('unit-form'),
  }

  const searchInput = smoke('search-input')
  const clear = smoke('search-clear')
  result.clearableSearch = {
    clearType: clear?.getAttribute('type') ?? null,
    clearLabel: clear?.getAttribute('aria-label') ?? null,
  }
  clear?.focus()
  clear?.click()
  await settle()
  result.clearableSearch.valueAfterClear = searchInput?.value ?? null
  result.clearableSearch.focusReturned = document.activeElement === searchInput
  result.clearableSearch.clearRemoved = !smoke('search-clear')
  result.clearableSearch.submits = smoke('search-submits')?.textContent.trim()
}

// 0.3.0 data additions (DataRecipes.vue), absent on the opt-in page. Like the
// forms above, they run before the modal Dialog and Drawer trap focus.
if (smoke('data-grid-host')) {
  const grid = smoke('data-grid-host').querySelector('[role="grid"]')
  /** Keydown on whatever has focus, as a keyboard user would send it. */
  const press = async (key) => {
    document.activeElement?.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      }),
    )
    await settle()
  }
  const bodyRows = () =>
    [...(grid?.querySelectorAll('tbody tr') ?? [])].map((row) =>
      [...row.querySelectorAll('[data-part="cell"]')].map((cell) =>
        cell.textContent.replace(/\s+/g, ' ').trim(),
      ),
    )
  /** The Estimate cell in the row whose row header names `task`. */
  const estimateCell = (task) =>
    [...(grid?.querySelectorAll('tbody tr') ?? [])]
      .find(
        (row) =>
          row.querySelector('[role="rowheader"]')?.textContent.trim() === task,
      )
      ?.querySelectorAll('[data-part="cell"]')[1] ?? null
  const type = async (text) => {
    const editor = grid?.querySelector('[data-part="editor"]')
    if (!editor) return null
    editor.value = text
    editor.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    return editor
  }

  result.dataGrid = {
    role: grid?.getAttribute('role') ?? null,
    label: grid?.getAttribute('aria-label') ?? null,
    initialRows: bodyRows(),
  }
  // Tab stop -> first data cell (Design, Task); down to Build, right to its
  // Estimate. Rows start sorted Design 2, Build 3, Test 5.
  grid?.querySelector('[tabindex="0"]')?.focus()
  await settle()
  await press('ArrowDown')
  await press('ArrowRight')
  result.dataGrid.startedOnBuildEstimate =
    document.activeElement === estimateCell('Build')
  await press('Enter')
  const editor = await type('8')
  result.dataGrid.editorLabel = editor?.getAttribute('aria-label') ?? null
  await press('Enter')
  // The parent accepted 8, so Build re-sorts below Test.
  result.dataGrid.acceptedRows = bodyRows()
  result.dataGrid.focusFollowedRow =
    document.activeElement === estimateCell('Build') &&
    estimateCell('Build')?.closest('tr') ===
      grid?.querySelector('tbody tr:last-child')
  result.dataGrid.editorClosed = !grid?.querySelector('[data-part="editor"]')

  // A rejection leaves data alone and describes the cell with the message.
  await press('Enter')
  await type('30')
  await press('Enter')
  const rejected = estimateCell('Build')
  const describedBy =
    rejected?.getAttribute('aria-describedby')?.split(/\s+/) ?? []
  result.dataGrid.rejection = {
    rows: bodyRows().map((row) => row[0]),
    invalid: rejected?.getAttribute('data-invalid') ?? null,
    description: describedBy
      .map((id) => document.getElementById(id)?.textContent.trim())
      .filter(Boolean)
      .join(' '),
    focusStayed: document.activeElement === rejected,
  }
  // Leave the grid so the remaining checks start from a neutral focus.
  document.activeElement?.blur()

  const host = smoke('multi-sort-host')
  const sortButton = (label) =>
    [...(host?.querySelectorAll('[data-part="sort-button"]') ?? [])].find(
      (button) => button.textContent.trim().startsWith(label),
    )
  const sortClick = async (label, shiftKey) => {
    sortButton(label)?.dispatchEvent(
      new window.MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        shiftKey,
      }),
    )
    await settle()
  }
  // Status ascending, then Shift+click Amount twice: add it, then flip it to
  // descending in place.
  await sortClick('Status', false)
  await sortClick('Amount', true)
  await sortClick('Amount', true)
  const description = (label) =>
    (sortButton(label)?.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent.trim())
      .filter(Boolean)
      .join(' ')
  result.multiSort = {
    order: [...(host?.querySelectorAll('tbody tr') ?? [])].map((row) =>
      row.firstElementChild?.textContent.trim(),
    ),
    ariaSort: Object.fromEntries(
      ['Status', 'Amount'].map((label) => [
        label,
        sortButton(label)?.closest('th')?.getAttribute('aria-sort') ?? null,
      ]),
    ),
    descriptions: {
      Status: description('Status'),
      Amount: description('Amount'),
    },
    announcement:
      host
        ?.querySelector('[data-part="sort-status"]')
        ?.textContent.replace(/\s+/g, ' ')
        .trim() ?? null,
  }
}

smoke('dialog-trigger')?.click()
await settle()
result.dialog = {
  open: dialogs(),
  portals: {
    content: portalPlacement('.ghost-dialog-content'),
    overlay: portalPlacement('.ghost-dialog-overlay'),
  },
}
smoke('dialog-close')?.click()
await settle()
result.dialog.afterClose = dialogs()

smoke('drawer-trigger')?.click()
await settle()
result.drawer = { open: dialogs() }

smoke('toast-trigger')?.click()
await settle()
result.toast = {
  shown: document.body.textContent.includes('Draft saved'),
}

result.errors = errors
console.log(JSON.stringify(result))
// jsdom timers (focus traps, toast lifetimes) would otherwise keep Node alive.
process.exit(0)
