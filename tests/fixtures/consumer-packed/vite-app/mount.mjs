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
