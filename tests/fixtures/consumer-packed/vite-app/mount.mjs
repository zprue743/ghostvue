/**
 * Mounts a production bundle in jsdom, drives each component once, and prints
 * what it observed as JSON for the smoke script to judge. Runs inside the
 * scratch consumer, so it only sees the installed tarballs.
 *
 *   node mount.mjs                              # all-in page in dist/
 *   node mount.mjs dist-opt-in opt-in.html      # opt-in theme CSS page
 *   node mount.mjs dist-skill skill.html        # app from the packed skill
 *
 * Components a page does not render are reported as null and judged only for
 * the page that renders them.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

import { JSDOM, VirtualConsole } from 'jsdom'

// jsdom neither runs scripts nor loads subresources by default. Scripts and
// stylesheet links are still removed from the parsed document: the bundle is
// imported directly below, and jsdom does not apply CSS layout anyway.
const [outDir = 'dist', page = 'index.html'] = process.argv.slice(2)

/*
 * Runtime errors the smoke fails on. An exception in an event handler never
 * stops the run, so it is recorded wherever it surfaces:
 *
 * - Vue catches exceptions from template handlers (`@click`, `@keydown`,
 *   `@submit`) and, in a production build without `app.config.errorHandler`,
 *   only passes them to `console.error`. The bundle's `console` is Node's
 *   (the copy loop below keeps it), so that is the one wrapped.
 * - jsdom reports an exception from a listener or timer it invokes directly
 *   (an `addEventListener` handler) as a `jsdomError` on its virtual console,
 *   after an uncanceled `window` `error` event. Only the `jsdomError` is
 *   recorded, so one exception is not counted twice. jsdom's
 *   `not-implemented` and parse reports arrive there as well and also fail
 *   the smoke: packed code should not depend on what jsdom lacks unnoticed.
 *
 * Everything still prints on stderr, so a failing run shows the stack.
 */
const errors = []
const logError = console.error.bind(console)
console.error = (...args) => {
  errors.push(args.map(String).join(' '))
  logError(...args)
}
const virtualConsole = new VirtualConsole()
virtualConsole.forwardTo(console, { jsdomErrors: 'none' })
virtualConsole.on('jsdomError', (error) => {
  // An uncaught exception arrives wrapped as "Uncaught [...]"; report the
  // thrown value itself, as an `error` event's `error` would carry it.
  const thrown = error.type === 'unhandled-exception' ? error.cause : error
  errors.push(String(thrown))
  logError(thrown)
})

const { window } = new JSDOM(readFileSync(`${outDir}/${page}`, 'utf8'), {
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole,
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

// Node has its own global Event and FormData, so the loop above kept them.
// Packed code that tests `event instanceof Event` (DataTable's multi-sort
// check) would then reject every jsdom event, and `new FormData(form)` in a
// submit handler would throw because Node's FormData cannot read a jsdom
// form. No browser does either.
for (const key of ['Event', 'FormData']) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    get: () => window[key],
  })
}

/*
 * jsdom has no layout, so two kinds of scroll container get a small scroll
 * model; every other element keeps jsdom's zero layout. `scrollTop` clamps
 * like a browser and fires `scroll` when it changes.
 *
 * - The chat log (ComponentRecipes.vue): each message is 100px tall in a
 *   250px viewport.
 * - DataTable viewports (VirtualRecipes.vue): 40px rows in a 400px viewport.
 *   The spacer rows carry the unmounted rows' height in a browser, so the
 *   content height is the table's `aria-rowcount` (header included) times
 *   40px. The rows themselves still measure 0, which the viewport treats as
 *   "no layout" and keeps its 40px estimate.
 */
const scrollModels = [
  {
    matches: (el) => el.matches?.('[data-smoke="chat-log"]') === true,
    viewport: 250,
    height: (el) => el.querySelectorAll('li').length * 100,
  },
  {
    matches: (el) =>
      el.matches?.('[data-smoke^="virtual-"] [data-part="viewport"]') === true,
    viewport: 400,
    height: (el) =>
      Number(el.querySelector('table')?.getAttribute('aria-rowcount') ?? 0) *
      40,
  },
]
const modelTops = new WeakMap()
const modelOf = (el) => scrollModels.find((model) => model.matches(el))
const maxTop = (el, model) => Math.max(0, model.height(el) - model.viewport)
const proto = window.Element.prototype
const jsdomScrollTop = Object.getOwnPropertyDescriptor(proto, 'scrollTop')
const jsdomScrollHeight = Object.getOwnPropertyDescriptor(proto, 'scrollHeight')
const jsdomClientHeight = Object.getOwnPropertyDescriptor(proto, 'clientHeight')
const writeTop = (el, model, top) => {
  const next = Math.min(Math.max(0, top), maxTop(el, model))
  if (next === (modelTops.get(el) ?? 0)) return
  modelTops.set(el, next)
  el.dispatchEvent(new window.Event('scroll'))
}
Object.defineProperties(proto, {
  scrollHeight: {
    configurable: true,
    get() {
      const model = modelOf(this)
      return model ? model.height(this) : jsdomScrollHeight.get.call(this)
    },
  },
  clientHeight: {
    configurable: true,
    get() {
      const model = modelOf(this)
      return model ? model.viewport : jsdomClientHeight.get.call(this)
    },
  },
  scrollTop: {
    configurable: true,
    get() {
      const model = modelOf(this)
      return model
        ? Math.min(modelTops.get(this) ?? 0, maxTop(this, model))
        : jsdomScrollTop.get.call(this)
    },
    set(value) {
      const model = modelOf(this)
      if (model) writeTop(this, model, value)
      else jsdomScrollTop.set.call(this, value)
    },
  },
})
const jsdomScrollTo = proto.scrollTo
proto.scrollTo = function scrollTo(options) {
  const model = modelOf(this)
  if (model && typeof options === 'object') {
    writeTop(this, model, options.top ?? this.scrollTop)
  } else {
    jsdomScrollTo?.apply(this, arguments)
  }
}

/*
 * GhostGantt (GanttRecipes.vue) snaps a drag to days by reading the width of
 * the bar's lane at activation, and scrolls itself when the pointer nears the
 * edges of its visible timeline. Its lanes get 20px per day over the 30-day
 * range, and its view an 800px-wide box that fits them, so a drag in the
 * middle never auto-scrolls. Everything else keeps jsdom's zero rectangles.
 */
const GANTT_DAY = 20
const GANTT_WIDTH = 800
const isGanttLane = (el) =>
  el.matches?.('[data-smoke="gantt-host"] [data-part="lane"]') === true
const isGanttView = (el) =>
  el.matches?.('[data-smoke="gantt-host"] [data-part="view"]') === true
const box = (width, height) => ({
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  width,
  height,
  right: width,
  bottom: height,
})
const jsdomRect = proto.getBoundingClientRect
proto.getBoundingClientRect = function getBoundingClientRect() {
  if (isGanttLane(this)) return box(30 * GANTT_DAY, 40)
  if (isGanttView(this)) return box(GANTT_WIDTH, 400)
  return jsdomRect.call(this)
}
const jsdomClientWidth = Object.getOwnPropertyDescriptor(proto, 'clientWidth')
Object.defineProperty(proto, 'clientWidth', {
  configurable: true,
  get() {
    return isGanttView(this) ? GANTT_WIDTH : jsdomClientWidth.get.call(this)
  },
})

/*
 * GhostBoard (BoardRecipes.vue) finds the drop target from the boxes of its
 * region, columns and cards, and only inside the region's visible box. The
 * board's parts get boxes from their rendered order: the region is
 * 1000 × 700 at the origin, column i spans x 50 + 200i to 230 + 200i, and
 * its cards stack from y 100 at 50px each (40px tall). Pointers in the
 * middle of a column stay out of the auto-scroll edges.
 */
const BOARD_REGION = { width: 1000, height: 700 }
const boxAt = (left, top, right, bottom) => ({
  x: left,
  y: top,
  left,
  top,
  right,
  bottom,
  width: right - left,
  height: bottom - top,
})
const boardPart = (el, part) =>
  el.matches?.(`[data-smoke="board-host"] [data-part="${part}"]`) === true
const boardRect = (el) => {
  if (boardPart(el, 'region')) {
    return boxAt(0, 0, BOARD_REGION.width, BOARD_REGION.height)
  }
  if (!boardPart(el, 'column') && !boardPart(el, 'card')) return null
  const column = el.closest('[data-part="column"]')
  const i = [...column.parentElement.children].indexOf(column)
  if (el === column) return boxAt(50 + 200 * i, 50, 230 + 200 * i, 650)
  const j = [...el.parentElement.children].indexOf(el)
  return boxAt(50 + 200 * i, 100 + 50 * j, 230 + 200 * i, 140 + 50 * j)
}
const ganttRect = proto.getBoundingClientRect
proto.getBoundingClientRect = function getBoundingClientRect() {
  return boardRect(this) ?? ganttRect.call(this)
}
for (const [name, size] of [
  ['clientWidth', BOARD_REGION.width],
  ['clientHeight', BOARD_REGION.height],
]) {
  const inner = Object.getOwnPropertyDescriptor(proto, name)
  Object.defineProperty(proto, name, {
    configurable: true,
    get() {
      return boardPart(this, 'region') ? size : inner.get.call(this)
    },
  })
}

/*
 * GhostNavigationShell (ShellRecipes.vue) picks its layout with `matchMedia`,
 * which jsdom lacks. Only pixel `min-width` queries are modeled, against a
 * window width that `resizeTo` changes; every other query (reduced motion,
 * print, pointer) does not match.
 */
let windowWidth = 1280
const mediaQueries = new Set()
window.matchMedia = (media) => {
  const minWidth = /^\(min-width: (\d+)px\)$/.exec(media)?.[1]
  const query = new window.EventTarget()
  Object.defineProperties(query, {
    media: { value: media },
    matches: {
      get: () => minWidth !== undefined && windowWidth >= Number(minWidth),
    },
  })
  mediaQueries.add(query)
  return query
}
const resizeTo = (width) => {
  const before = new Map(
    [...mediaQueries].map((query) => [query, query.matches]),
  )
  windowWidth = width
  for (const [query, matched] of before) {
    if (query.matches !== matched)
      query.dispatchEvent(new window.Event('change'))
  }
}

// The code block's Copy writes through the async Clipboard API, which jsdom
// lacks. Node's own `navigator` is the global the bundle sees, so the stub
// goes there and records what was written.
const clipboardWrites = []
Object.defineProperty(globalThis.navigator, 'clipboard', {
  configurable: true,
  value: {
    writeText: async (text) => {
      clipboardWrites.push(text)
    },
  },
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
 *
 * @param {string} name `data-smoke` name of the form.
 */
const entries = (name) => {
  const form = smoke(name)
  return form
    ? [...new FormData(form)].map(([key, value]) => `${key}=${String(value)}`)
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

// 0.4.0 component additions (ComponentRecipes.vue), absent on the opt-in
// page. Like the sections above, they run before the modal Dialog and Drawer.
if (smoke('listbox-host')) {
  /** Keydown on whatever has focus, as a keyboard user would send it. */
  const press = async (key, init = {}) => {
    document.activeElement?.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    )
    await settle()
  }
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null

  // Listbox: one tab stop on the selected option; arrows move focus without
  // selecting, and Space selects.
  const listbox = smoke('listbox-host').querySelector('[role="listbox"]')
  const options = () => [
    ...(listbox?.querySelectorAll('[role="option"]') ?? []),
  ]
  const selectedOptions = () =>
    options()
      .filter((option) => option.getAttribute('aria-selected') === 'true')
      .map(text)
  result.listbox = {
    label: listbox?.getAttribute('aria-label') ?? null,
    tabStops: options()
      .filter((option) => option.getAttribute('tabindex') === '0')
      .map(text),
    initial: selectedOptions(),
  }
  options()
    .find((option) => option.getAttribute('tabindex') === '0')
    ?.focus()
  await settle()
  await press('ArrowDown')
  await press('ArrowDown')
  result.listbox.focused = text(document.activeElement)
  result.listbox.afterArrows = selectedOptions()
  await press(' ')
  result.listbox.afterSpace = selectedOptions()
  result.listbox.model = text(smoke('listbox-value'))
  document.activeElement?.blur()

  // Stepper: a named nav around a list of native buttons, linear navigation.
  const stepper = smoke('stepper-host')
  const triggers = () => [...(stepper?.querySelectorAll('li button') ?? [])]
  const current = () =>
    triggers().findIndex(
      (trigger) => trigger.getAttribute('aria-current') === 'step',
    )
  result.stepper = {
    nav: stepper?.querySelector('nav')?.getAttribute('aria-label') ?? null,
    states: triggers().map((trigger) => trigger.getAttribute('data-state')),
    disabled: triggers().map((trigger) => trigger.disabled),
    current: current(),
  }
  triggers()[0]?.click()
  await settle()
  result.stepper.model = text(smoke('stepper-value'))
  result.stepper.currentAfterBack = current()

  // Choice cards: each card is a native <label> around its input (where the
  // `data-smoke` attribute lands), so a click on the card's text toggles it.
  const cardPart = (name, part) =>
    smoke(name)?.closest('label')?.querySelector(`[data-part="${part}"]`)
  const garden = smoke('room-garden')
  result.choiceCards = {
    initial: entries('choice-form'),
    gardenName: text(
      document.getElementById(garden?.getAttribute('aria-labelledby') ?? ''),
    ),
    gardenDescription: text(
      document.getElementById(garden?.getAttribute('aria-describedby') ?? ''),
    ),
  }
  cardPart('room-garden', 'description')?.click()
  cardPart('room-loft', 'label')?.click()
  cardPart('extra-parking', 'label')?.click()
  await settle()
  result.choiceCards.afterClicks = entries('choice-form')
  result.choiceCards.gardenState =
    garden?.closest('label')?.getAttribute('data-state') ?? null
  result.choiceCards.loftDisabled = smoke('room-loft')?.disabled ?? null

  // Chat log: follows new messages while stuck, lets the reader scroll up,
  // and jumps back when the app sets the stuck model again.
  const log = smoke('chat-log')
  const following = () => text(smoke('chat-following'))
  result.chat = {
    stuckAttribute: log?.getAttribute('data-stuck') ?? null,
    initialTop: log?.scrollTop ?? null,
  }
  smoke('chat-add')?.click()
  await settle()
  result.chat.topAfterAppend = log?.scrollTop ?? null
  if (log) log.scrollTop = 0
  await settle()
  result.chat.followingAfterScrollUp = following()
  smoke('chat-add')?.click()
  await settle()
  result.chat.topWhileReading = log?.scrollTop ?? null
  smoke('chat-jump')?.click()
  await settle()
  result.chat.followingAfterJump = following()
  result.chat.topAfterJump = log?.scrollTop ?? null
  result.chat.messages = log?.querySelectorAll('li').length ?? null

  // Code block: Copy writes copyText (no prompts) and announces the result.
  const codeBlock = smoke('code-block')
  const copyButton = [...(codeBlock?.querySelectorAll('button') ?? [])].at(-1)
  result.codeBlock = {
    code: codeBlock?.querySelector('pre')?.textContent ?? null,
    copyName: copyButton?.getAttribute('aria-label') ?? null,
  }
  copyButton?.click()
  await settle()
  result.codeBlock.clipboard = clipboardWrites
  result.codeBlock.copyState = copyButton?.getAttribute('data-state') ?? null
  result.codeBlock.announced = text(
    codeBlock?.querySelector('[aria-live]') ?? null,
  )

  result.prose = {
    className: smoke('prose')?.className ?? null,
  }

  result.sizes = Object.fromEntries(
    [
      'size-segmented',
      'size-toggle-group',
      'size-tabs-list',
      'size-select-trigger',
    ].map((name) => [name, smoke(name)?.getAttribute('data-size') ?? null]),
  )

  const tone = (name) => smoke(name)?.getAttribute('data-tone') ?? null
  result.tones = {
    alertSuccess: tone('alert-success'),
    alertWarning: tone('alert-warning'),
    progressSuccess: tone('progress-success'),
    progressWarning: tone('progress-warning'),
    progressValueText: [
      smoke('progress-success'),
      smoke('progress-warning'),
    ].map(
      (bar) =>
        (bar?.getAttribute('role') === 'progressbar'
          ? bar
          : bar?.querySelector('[role="progressbar"]')
        )?.getAttribute('aria-valuetext') ?? null,
    ),
  }

  // DatePicker in GhostForm: type a 33-night stay, commit it, and submit.
  const start = smoke('stay-start')
  const end = smoke('stay-end')
  const typeDate = async (input, value) => {
    if (!input) return
    input.focus()
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    await press('Enter')
  }
  await typeDate(start, '2026-11-18')
  await typeDate(end, '2026-12-21')
  const describedBy = (input) =>
    (input?.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent.trim())
      .filter(Boolean)
  result.datePicker = {
    startError: text(smoke('stay-start-error')),
    endError: text(smoke('stay-end-error')),
    startInvalid: start?.getAttribute('aria-invalid') ?? null,
    startDescription: describedBy(start),
  }
  document.activeElement?.blur()
  smoke('stay-submit')?.click()
  await settle()
  result.datePicker.committed = text(smoke('stay-committed'))
  result.datePicker.booked = text(smoke('stay-booked'))
  result.datePicker.focusAfterSubmit = document.activeElement === start
  // Escape in the edited end input restores the committed text and drops the
  // picker's error, so the same submit now goes through.
  end?.focus()
  await press('Escape')
  result.datePicker.errorAfterEscape = text(smoke('stay-start-error'))
  document.activeElement?.blur()
  smoke('stay-submit')?.click()
  await settle()
  result.datePicker.bookedAfterEscape = text(smoke('stay-booked'))
  document.activeElement?.blur()
}

// 0.5.0 query builder (QueryRecipes.vue), absent on the opt-in page. Like the
// sections above, it runs before the modal Dialog and Drawer.
if (smoke('qb-host')) {
  const host = smoke('qb-host')
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const read = (name) => JSON.parse(smoke(name)?.textContent || 'null')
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
  const click = async (node) => {
    node?.click()
    await settle()
  }
  const groups = () => [...host.querySelectorAll('[data-part="group"]')]
  /** Direct action button of a group, not one of a nested group's. */
  const groupButton = (group, part) =>
    group?.querySelector(`:scope > [data-part="${part}"]`) ?? null
  const rules = () => [...host.querySelectorAll('[data-part="rule"]')]
  const lastRule = () => rules().at(-1)
  /** A rule's own Field, Operator or Value part (selects have inner parts too). */
  const rulePart = (rule, part) =>
    rule?.querySelector(`:scope > [data-part="${part}"]`) ?? null
  /** Open a rule's Field, Operator or choice Value select and click an option. */
  const choose = async (rule, part, label) => {
    const trigger = rulePart(rule, part)?.querySelector('[role="combobox"]')
    await click(trigger)
    const listbox = document.getElementById(
      trigger?.getAttribute('aria-controls') ?? '',
    )
    await click(
      [...(listbox?.querySelectorAll('[role="option"]') ?? [])].find(
        (option) => text(option) === label,
      ),
    )
  }
  /** Click the radio whose label reads `label` inside `scope`. */
  const radio = async (scope, label) => {
    await click(
      [...(scope?.querySelectorAll('label') ?? [])]
        .find((node) => text(node) === label)
        ?.querySelector('input[type="radio"]'),
    )
  }
  const typeInto = async (input, value, commitKey) => {
    if (!input) return
    input.focus()
    input.value = value
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    if (commitKey) await press(commitKey)
    input.dispatchEvent(new window.Event('change', { bubbles: true }))
    input.blur()
    await settle()
  }
  const valueInput = (rule) => rulePart(rule, 'value')?.querySelector('input')
  const apply = () => click(smoke('qb-apply'))
  /** Applied conditions as `field operator value` lines, groups in brackets. */
  const describe = (node) =>
    node === null || node === undefined
      ? null
      : node.kind === 'group'
        ? `${node.not ? 'NOT ' : ''}(${node.children
            .map(describe)
            .join(` ${node.combinator.toUpperCase()} `)})`
        : [node.field, node.operator, JSON.stringify(node.value)]
            .filter((part) => part !== undefined)
            .join(' ')
  const applied = () => describe(read('qb-applied')?.root)

  // Build Status is Open AND NOT (Overdue is Yes OR Estimate > 4) with the
  // UI: choice, yes/no and number editors, a nested group, OR and NOT.
  const root = groups()[0]
  await click(groupButton(root, 'add-rule'))
  await choose(lastRule(), 'field', 'Status')
  await choose(lastRule(), 'value', 'Open')
  await click(groupButton(root, 'add-group'))
  const nested = groups()[1]
  await radio(
    nested?.querySelector('[data-part="group-header"]'),
    'Any condition (OR)',
  )
  await click(
    nested
      ?.querySelector('[data-part="group-header"] [data-part="not"]')
      ?.querySelector('input[type="checkbox"], [role="checkbox"]'),
  )
  await choose(lastRule(), 'field', 'Overdue')
  await radio(rulePart(lastRule(), 'value'), 'Yes')
  await click(groupButton(nested, 'add-rule'))
  await choose(lastRule(), 'field', 'Estimate')
  await choose(lastRule(), 'operator', 'is greater than')
  await typeInto(valueInput(lastRule()), '4', 'Enter')
  result.queryBuilder = {
    nestedRole: nested?.getAttribute('role') ?? null,
    nestedNegated: nested?.hasAttribute('data-negated') ?? null,
    stateBeforeApply: read('qb-state'),
  }
  await apply()
  result.queryBuilder.built = {
    applied: applied(),
    state: read('qb-state'),
    results: read('qb-results'),
  }

  // Editing the draft leaves the applied filter and its results alone.
  await click(groupButton(root, 'add-rule'))
  await choose(lastRule(), 'field', 'Title')
  await typeInto(valueInput(lastRule()), 'export drops rows')
  result.queryBuilder.whileEditing = {
    applied: applied(),
    state: read('qb-state'),
    results: read('qb-results'),
  }

  // Date and custom editors. Unknown text in the person picker is pending,
  // so Apply fails and keeps the previous filter until a person is picked.
  await click(groupButton(root, 'add-rule'))
  await choose(lastRule(), 'field', 'Due date')
  await choose(lastRule(), 'operator', 'is before')
  await typeInto(valueInput(lastRule()), '2027-01-01', 'Enter')
  await click(groupButton(root, 'add-rule'))
  await choose(lastRule(), 'field', 'Assignee')
  const person = smoke('qb-person')
  await typeInto(person, 'zed')
  await apply()
  result.queryBuilder.pending = {
    state: read('qb-state'),
    results: read('qb-results'),
    personInvalid: smoke('qb-person')?.getAttribute('aria-invalid') ?? null,
    issues: [...host.querySelectorAll('[data-part="issue"]')].map(text),
  }
  await typeInto(smoke('qb-person'), 'Ana')
  await apply()
  result.queryBuilder.editors = {
    applied: applied(),
    state: read('qb-state'),
    results: read('qb-results'),
  }

  // Save stores the applied JSON. Clearing and applying the empty filter
  // matches every issue; reopening the saved JSON applies the same filter
  // again and matches the same issues as before the save.
  const beforeSave = read('qb-results')
  await click(smoke('qb-save'))
  await click(smoke('qb-clear'))
  await apply()
  result.queryBuilder.cleared = {
    rules: rules().length,
    state: read('qb-state'),
    results: read('qb-results'),
  }
  await click(smoke('qb-open-saved'))
  const reopened = read('qb-results')
  result.queryBuilder.restored = {
    message: text(smoke('qb-message')),
    rules: rules().length,
    applied: applied(),
    state: read('qb-state'),
    sameIds: JSON.stringify(reopened?.ids) === JSON.stringify(beforeSave?.ids),
    results: reopened,
  }

  // A saved filter that uses a retired field restores but does not apply;
  // Apply stays blocked until the condition is removed.
  await click(smoke('qb-open-legacy'))
  const retired = rules().find((rule) => rule.hasAttribute('data-retired'))
  result.queryBuilder.retired = {
    message: text(smoke('qb-message')),
    marked: Boolean(retired),
    issue: text(retired?.querySelector('[data-part="issue"]')),
    state: read('qb-state'),
    results: read('qb-results'),
  }
  await apply()
  result.queryBuilder.retired.afterApply = {
    state: read('qb-state'),
    results: read('qb-results'),
  }
  await click(retired?.querySelector('[data-part="remove"]'))
  await apply()
  result.queryBuilder.repaired = {
    applied: applied(),
    state: read('qb-state'),
    results: read('qb-results'),
  }
  document.activeElement?.blur()
}

if (smoke('virtual-local')) {
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  // A scroll event recomputes the window on the next animation frame.
  const scrollTo = async (element, top) => {
    if (element) element.scrollTop = top
    await settle()
    await settle()
  }
  /** Display indexes of the mounted data rows, in DOM order. */
  const mounted = (viewport) =>
    [...(viewport?.querySelectorAll('tr[data-virtual-index]') ?? [])]
      .filter((row) => !row.hasAttribute('data-detail-row'))
      .map((row) => Number(row.getAttribute('data-virtual-index')))
  const rowAt = (viewport, index) =>
    viewport?.querySelector(`tr[data-virtual-index="${String(index)}"]`)
  const describeWindow = (viewport, indexes) => ({
    count: indexes.length,
    first: indexes[0] ?? null,
    last: indexes.length > 0 ? Math.max(...indexes) : null,
    firstRowIndex:
      rowAt(viewport, indexes[0])?.getAttribute('aria-rowindex') ?? null,
    lastRowIndex:
      rowAt(viewport, Math.max(...indexes))?.getAttribute('aria-rowindex') ??
      null,
    offset: viewport?.scrollTop ?? null,
  })

  // Local list: focus a row's button, then scroll to the end like a user.
  // The focused row stays mounted outside the window, so focus is kept.
  const local = smoke('virtual-local').querySelector('[data-part="viewport"]')
  const top = describeWindow(local, mounted(local))
  const invoice = local?.querySelector('[data-invoice="INV-00003"]')
  invoice?.focus()
  await settle()
  await scrollTo(local, local?.scrollHeight ?? 0)
  const bottom = mounted(local)
  result.virtualTable = {
    role: local?.getAttribute('role') ?? null,
    tabindex: local?.getAttribute('tabindex') ?? null,
    label: local?.getAttribute('aria-label') ?? null,
    consumerClass: local?.classList.contains('smoke-invoice-viewport') ?? false,
    rowCount:
      local?.querySelector('table')?.getAttribute('aria-rowcount') ?? null,
    top,
    // Without the focused row, which stays mounted above the window.
    bottom: describeWindow(
      local,
      bottom.filter((index) => index !== 2),
    ),
    focusKept: document.activeElement === invoice && invoice?.isConnected,
    focusedRow: {
      index:
        document.activeElement
          ?.closest('tr')
          ?.getAttribute('data-virtual-index') ?? null,
      rowIndex:
        document.activeElement?.closest('tr')?.getAttribute('aria-rowindex') ??
        null,
    },
  }
  invoice?.blur()

  // Server page: the preset ref's scrollToRow reaches the last loaded row;
  // the next page starts at its first row.
  const server = smoke('virtual-server').querySelector('[data-part="viewport"]')
  smoke('virtual-server-jump')?.click()
  await settle()
  await settle()
  const jumpedTo = mounted(server)
  const atEnd = {
    returned: text(smoke('virtual-server-jumped')),
    rowCount:
      server?.querySelector('table')?.getAttribute('aria-rowcount') ?? null,
    ...describeWindow(server, jumpedTo),
  }
  smoke('virtual-server-next')?.click()
  await settle()
  await settle()
  const nextPage = mounted(server)
  result.virtualServer = {
    atEnd,
    nextPage: {
      ...describeWindow(server, nextPage),
      firstId: text(rowAt(server, nextPage[0])?.querySelector('td')),
    },
  }
}

if (smoke('gantt-host')) {
  const host = smoke('gantt-host')
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const ganttRow = (title) =>
    [...host.querySelectorAll('[data-part="row"]')].find((row) =>
      text(row.querySelector('[data-part="title"]'))?.includes(title),
    )
  // The bar of a row is in the lane at the same place.
  const ganttLane = (title) =>
    host.querySelectorAll('[data-part="lane"]')[
      [...host.querySelectorAll('[data-part="row"]')].indexOf(ganttRow(title))
    ]
  const part = (title, name) =>
    [ganttRow(title), ganttLane(title)]
      .map((element) => element?.querySelector(`[data-part="${name}"]`))
      .find(Boolean) ?? null
  const requests = () =>
    [...smoke('gantt-requests').querySelectorAll('li')].map(text)
  // A mouse with its primary button held from the press until the release.
  const pointer = (type, target, clientX) =>
    target?.dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons: type === 'pointerup' ? 0 : 1,
        clientX,
        clientY: 10,
      }),
    )
  /** Press `target` at x = 100 and move `days` columns; returns the release x. */
  const dragBy = async (target, days) => {
    pointer('pointerdown', target, 100)
    // 4px starts the drag; then the pointer travels to the target day.
    pointer('pointermove', window, 104)
    pointer('pointermove', window, 100 + days * GANTT_DAY)
    await settle()
    return 100 + days * GANTT_DAY
  }

  // Finish edge from June 3 to June 6.
  const releaseAt = await dragBy(part('Design', 'finish-edge'), 3)
  const duringDrag = {
    state: part('Design', 'bar')?.getAttribute('data-state') ?? null,
    rowFocused: document.activeElement === ganttRow('Design'),
  }
  pointer('pointerup', window, releaseAt)
  await settle()
  const afterDrag = requests()

  // Edit dates with the same Finish date.
  part('Design', 'edit-button')?.click()
  await settle()
  const editor = [...document.querySelectorAll('[role="dialog"]')].find(
    (dialog) => text(dialog).includes('Edit dates'),
  )
  const field = [
    ...(editor?.querySelectorAll('[data-part="field"]') ?? []),
  ].find((candidate) => text(candidate.querySelector('label')) === 'Finish')
  const finish = field?.querySelector('input')
  if (finish) {
    finish.focus()
    finish.value = '2027-06-06'
    finish.dispatchEvent(new window.Event('input', { bubbles: true }))
    await settle()
    finish.dispatchEvent(new window.Event('change', { bubbles: true }))
    // The picker commits typed text on blur, as pressing Save does.
    finish.blur()
    await settle()
  }
  ;[...(editor?.querySelectorAll('button') ?? [])]
    .find((button) => text(button) === 'Save')
    ?.click()
  await settle()
  const afterEdit = requests()

  // Escape during a body drag cancels it; the release then emits nothing.
  const escapeAt = await dragBy(part('Design', 'bar'), 2)
  const previewBeforeEscape =
    part('Design', 'bar')?.getAttribute('data-state') ?? null
  ;(document.activeElement ?? document.body).dispatchEvent(
    new window.KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  )
  await settle()
  const previewAfterEscape =
    part('Design', 'bar')?.getAttribute('data-state') ?? null
  pointer('pointerup', window, escapeAt)
  await settle()
  result.gantt = {
    duringDrag,
    afterDrag,
    editorFound: Boolean(editor && finish),
    afterEdit,
    escape: {
      before: previewBeforeEscape,
      after: previewAfterEscape,
      requests: requests(),
    },
  }
  document.activeElement?.blur()
}

if (smoke('board-host')) {
  const host = smoke('board-host')
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const card = (id) => host.querySelector(`[data-card-id="${id}"]`)
  const column = (id) => host.querySelector(`[data-column-id="${id}"]`)
  const titlesIn = (id) =>
    [
      ...(column(id)?.querySelectorAll(
        '[data-part="card"] [data-part="card-content"]',
      ) ?? []),
    ].map(text)
  const requests = () =>
    [...smoke('board-requests').querySelectorAll('li')].map(text)
  const flagged = (selector) =>
    [...host.querySelectorAll(selector)].map(
      (el) =>
        el.getAttribute('data-card-id') ?? el.getAttribute('data-column-id'),
    )
  // Which hooks the board renders right now, by card or column ID.
  const hooks = () => ({
    rootDragging: host
      .querySelector('[data-ghost-board]')
      ?.hasAttribute('data-dragging'),
    dragging: flagged('[data-part="card"][data-dragging]'),
    dropTarget: flagged('[data-drop-target]'),
    dropEnd: flagged('[data-drop-end]'),
  })
  let pointerId = 0
  const pointer = (type, target, clientX, clientY) =>
    target?.dispatchEvent(
      new window.PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId,
        pointerType: 'mouse',
        isPrimary: true,
        button: 0,
        buttons: type === 'pointerup' ? 0 : 1,
        clientX,
        clientY,
      }),
    )
  /** Presses the first card of its column, passes 4px, and moves to (x, y). */
  const dragTo = async (id, x, y) => {
    pointerId += 1
    pointer('pointerdown', card(id), 140, 120)
    pointer('pointermove', window, 146, 120)
    await settle()
    pointer('pointermove', window, x, y)
    await settle()
  }

  // No `pointer-drag` attribute: movable cards carry the drag's inline
  // touch-action only when dragging is on by default.
  const touchAction = card('login')?.style.getPropertyValue('touch-action')

  // Fix login, first in To do, to the end of In progress.
  await dragTo('login', 340, 400)
  const duringDrag = hooks()
  pointer('pointerup', window, 340, 400)
  await settle()
  await settle()
  const afterDrop = {
    requests: requests(),
    doing: titlesIn('doing'),
    hooks: hooks(),
  }

  // Escape during a drag of Update docs toward Done cancels it, and the
  // release then proposes nothing.
  await dragTo('docs', 540, 400)
  const beforeEscape = hooks()
  const escape = new window.KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  })
  window.dispatchEvent(escape)
  await settle()
  const afterEscape = hooks()
  pointer('pointerup', window, 540, 400)
  await settle()
  await settle()
  result.board = {
    touchAction: touchAction || null,
    duringDrag,
    afterDrop,
    escape: {
      prevented: escape.defaultPrevented,
      before: beforeEscape,
      after: afterEscape,
      requests: requests(),
      done: titlesIn('done'),
    },
  }
  document.activeElement?.blur()
}

if (smoke('focus-host')) {
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const key = (target, init) =>
    target?.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    )

  // Vertical ToggleGroup: orientation as data, and ArrowDown moves focus.
  const group = smoke('toggle-vertical')
  const top = [...(group?.querySelectorAll('button') ?? [])].find(
    (button) => text(button) === 'Top',
  )
  top?.focus()
  key(top, { key: 'ArrowDown' })
  await settle()
  result.toggleVertical = {
    dataOrientation: group?.getAttribute('data-orientation') ?? null,
    ariaOrientation: group?.getAttribute('aria-orientation') ?? null,
    role: group?.getAttribute('role') ?? null,
    focusAfterArrowDown: text(document.activeElement),
  }
  document.activeElement?.blur()

  // Required multiple Combobox in a required Field: blocked while empty,
  // submits once two labels are chosen.
  const form = smoke('labels-form')
  const comboInput = smoke('labels-input')
  const submitButton = smoke('labels-submit')
  const submits = () => Number(text(smoke('labels-submits')))
  form?.requestSubmit(submitButton)
  await settle()
  const whenEmpty = { submits: submits(), entries: entries('labels-form') }
  comboInput?.focus()
  key(comboInput, { key: 'ArrowDown' })
  await settle()
  for (const label of ['Bug', 'Docs']) {
    ;[...form.querySelectorAll('[role="option"]')]
      .find((option) => text(option) === label)
      ?.click()
    await settle()
  }
  key(comboInput, { key: 'Escape' })
  await settle()
  form?.requestSubmit(submitButton)
  await settle()
  result.comboboxField = {
    nativeRequired: comboInput?.hasAttribute('required') ?? null,
    ariaRequired: comboInput?.getAttribute('aria-required') ?? null,
    whenEmpty,
    afterChoosing: { submits: submits(), entries: entries('labels-form') },
  }
  document.activeElement?.blur()

  // Portaled Popover: Tab from the last stop goes to the control after the
  // trigger, Shift+Tab from the first stop to the trigger, and it stays open.
  const trigger = smoke('popover-trigger')
  trigger?.click()
  await settle()
  const last = smoke('popover-last')
  const first = smoke('popover-first')
  const content = last?.closest('[role="dialog"]') ?? last?.parentElement
  const portaled = Boolean(content && !content.closest('#app'))
  last?.focus()
  key(last, { key: 'Tab' })
  await settle()
  const afterTab = {
    focused: document.activeElement?.getAttribute('data-smoke') ?? null,
    expanded: trigger?.getAttribute('aria-expanded') ?? null,
  }
  first?.focus()
  key(first, { key: 'Tab', shiftKey: true })
  await settle()
  const afterShiftTab = {
    focused: document.activeElement?.getAttribute('data-smoke') ?? null,
    expanded: trigger?.getAttribute('aria-expanded') ?? null,
  }
  result.popoverTab = { portaled, afterTab, afterShiftTab }
  // Close it, so later checks start with no open layer.
  key(document.activeElement ?? document.body, { key: 'Escape' })
  await settle()
  document.activeElement?.blur()
}

if (smoke('shell-host')) {
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const texts = (nodes) => [...(nodes ?? [])].map(text)
  const key = (target, name) =>
    target?.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: name,
      }),
    )

  // Navigation shell: a rail on the wide window, then a drawer that following
  // a link closes, then the rail again.
  const shellState = () => {
    const nav = document.querySelector('nav[aria-label="Docs"]')
    return {
      menuButton: Boolean(smoke('shell-trigger')),
      links: texts(nav?.querySelectorAll('a')),
      inDialog: Boolean(nav?.closest('[role="dialog"]')),
    }
  }
  const wide = shellState()
  resizeTo(600)
  await settle()
  const narrow = shellState()
  smoke('shell-trigger')?.click()
  await settle()
  const opened = shellState()
  const portal = portalPlacement('.ghost-navigation-shell-drawer')
  document.querySelector('nav[aria-label="Docs"] a[href="#guides"]')?.click()
  await settle()
  const afterLink = { ...shellState(), hash: window.location.hash }
  resizeTo(1280)
  await settle()
  result.navigationShell = {
    wide,
    narrow,
    opened,
    portal,
    afterLink,
    wideAgain: shellState(),
  }

  // Diff: `+` and `-` rows with their line numbers, and the skipped lines.
  const diff = smoke('diff')
  const part = (host, name) => host?.querySelector(`[data-part="${name}"]`)
  result.diff = {
    themed: Boolean(diff?.closest('.ghost-themed-scope')),
    label: diff?.querySelector('table')?.getAttribute('aria-label') ?? null,
    changes: [
      ...(diff?.querySelectorAll(
        '[data-part="line"]:not([data-change="unchanged"])',
      ) ?? []),
    ].map((row) =>
      [
        row.getAttribute('data-change'),
        text(part(row, 'before-line')),
        text(part(row, 'after-line')),
        text(part(row, 'text')),
      ].join('|'),
    ),
    gaps: diff?.querySelectorAll('[data-part="gap"]').length ?? null,
    action: text(diff?.querySelector('button')),
  }

  // Icons: path data drawn as a decorative svg, and a named slot.
  const pathIcon = smoke('icon-path')
  const slotIcon = smoke('icon-slot')
  result.icons = {
    path: {
      themed: Boolean(pathIcon?.closest('.ghost-themed-scope')),
      tag: pathIcon?.tagName ?? null,
      paths: pathIcon?.querySelectorAll('path').length ?? null,
      strokeWidth: pathIcon?.getAttribute('stroke-width') ?? null,
      hidden: pathIcon?.getAttribute('aria-hidden') ?? null,
    },
    slot: {
      tag: slotIcon?.tagName ?? null,
      role: slotIcon?.getAttribute('role') ?? null,
      hidden: slotIcon?.getAttribute('aria-hidden') ?? null,
    },
  }

  // Bar chart: one tab stop, arrow keys to the missing value, Enter on a
  // value, and the values table with totals.
  const chart = smoke('bar-chart')
  const cells = [...(chart?.querySelectorAll('[role="gridcell"]') ?? [])]
  const tabStops = cells.filter((cell) => cell.tabIndex === 0)
  tabStops[0]?.focus()
  key(tabStops[0], 'Enter')
  await settle()
  key(document.activeElement, 'ArrowRight')
  await settle()
  const focusAfterArrow = document.activeElement?.getAttribute('aria-label')
  document.activeElement?.blur()
  part(chart, 'table-toggle')?.click()
  await settle()
  result.barChart = {
    cells: cells.map((cell) => cell.getAttribute('aria-label')),
    tabStops: tabStops.length,
    bars: chart?.querySelectorAll('[data-part="bar"]').length ?? null,
    focusAfterArrow: focusAfterArrow ?? null,
    activations: texts(smoke('bar-activations')?.querySelectorAll('li')),
    table: [...(chart?.querySelectorAll('table tr') ?? [])].map((row) =>
      texts(row.children).join('|'),
    ),
  }

  // Link triggers keep the native role and tab stop.
  const link = (name) => {
    const node = smoke(name)
    return node
      ? {
          tag: node.tagName,
          href: node.getAttribute('href'),
          role: node.getAttribute('role'),
          tabindex: node.getAttribute('tabindex'),
        }
      : null
  }
  result.linkTriggers = {
    hoverCard: link('hover-card-link'),
    tooltip: link('tooltip-link'),
  }

  // Dropzones: a click on the text opens the picker only while
  // `clickToOpen` is on.
  const pickerOpens = async (name) => {
    const host = smoke(name)
    let opens = 0
    const picker = host?.querySelector('input[type="file"]')
    picker?.addEventListener('click', () => {
      opens += 1
    })
    host?.querySelector('p')?.click()
    await settle()
    return picker ? opens : null
  }
  result.dropzoneClicks = {
    byDefault: await pickerOpens('upload-default'),
    dropOnly: await pickerOpens('upload-drop-only'),
  }
}

if (smoke('assistant-host')) {
  const text = (node) => node?.textContent.replace(/\s+/g, ' ').trim() ?? null
  const texts = (nodes) => [...(nodes ?? [])].map(text)
  const themed = (node) => Boolean(node?.closest('.ghost-themed-scope'))
  const type = async (field, value) => {
    if (!field) return
    field.focus()
    field.value = value
    field.dispatchEvent(
      new window.InputEvent('input', {
        bubbles: true,
        inputType: 'insertText',
        data: value,
      }),
    )
    await settle()
  }

  // PIN input: a partial code waits, the last digit sends the form.
  const pin = document.querySelector('input[name="code"]')
  const cells = () =>
    texts(pin?.parentElement?.querySelectorAll('[data-part="cell"]'))
  await type(pin, '123')
  const partial = {
    cells: cells(),
    submits: texts(smoke('pin-submits')?.querySelectorAll('li')),
  }
  await type(pin, '123456')
  result.pinInput = {
    themed: themed(pin),
    label: text(pin?.labels?.[0]),
    partial,
    full: {
      cells: cells(),
      submits: texts(smoke('pin-submits')?.querySelectorAll('li')),
    },
  }

  // Prompt composer: Enter sends and clears the draft, Stop ends the reply.
  const message = document.querySelector('textarea[aria-label="Message"]')
  const buttons = () => ({ stop: Boolean(smoke('composer-stop')) })
  await type(message, 'When is low tide?')
  message?.dispatchEvent(
    new window.KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Enter',
    }),
  )
  await settle()
  const busy = buttons()
  const draft = message?.value ?? null
  smoke('composer-stop')?.click()
  await settle()
  result.promptComposer = {
    themed: themed(message),
    sent: texts(smoke('composer-sent')?.querySelectorAll('li')),
    draft,
    busy,
    idle: buttons(),
  }
  document.activeElement?.blur()

  // Pie chart: one shape for each slice, and a table with shares and a total.
  const pie = smoke('pie-chart')
  result.pieChart = {
    slices: pie?.querySelectorAll('[data-part="slice"]').length ?? null,
    table: [...(pie?.querySelectorAll('table tr') ?? [])].map((row) =>
      texts(row.children).join('|'),
    ),
  }

  result.coreQuery = text(smoke('core-query'))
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

// The form of the packed skill (skill.html), used as a reader of it would.
if (page === 'skill.html') {
  const form = document.querySelector('form')
  const email = form?.querySelector('input[type="email"]')
  const send = async (address) => {
    if (email && address !== undefined) {
      email.value = address
      email.dispatchEvent(new window.Event('input', { bubbles: true }))
      await settle()
    }
    form?.querySelector('button[type="submit"]')?.click()
    await settle()
    return {
      status: form?.querySelector('[role="status"]')?.textContent ?? null,
      invalid: email?.getAttribute('aria-invalid') ?? null,
      error:
        (email?.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent.trim())
          .filter(Boolean)
          .join(' ') || null,
    }
  }
  result.skill = {
    label: email?.labels?.[0]?.textContent.trim() ?? null,
    themed: Boolean(form?.querySelector('button.ghost-button')),
    empty: await send(),
    taken: await send('taken@example.com'),
    corrected: await send('ada@example.com'),
  }
}

result.errors = errors
console.log(JSON.stringify(result))
// jsdom timers (focus traps, toast lifetimes) would otherwise keep Node alive.
process.exit(0)
