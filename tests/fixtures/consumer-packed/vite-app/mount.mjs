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

/*
 * jsdom has no layout, so the chat log (ComponentRecipes.vue) gets a small
 * scroll model: each message is 100px tall in a 250px viewport, and
 * `scrollTop` clamps like a browser and fires `scroll` when it changes.
 * Every other element keeps jsdom's zero layout.
 */
const CHAT_VIEWPORT = 250
const chatTops = new WeakMap()
const isChatLog = (el) => el.matches?.('[data-smoke="chat-log"]') === true
const chatHeight = (el) => el.querySelectorAll('li').length * 100
const chatMaxTop = (el) => Math.max(0, chatHeight(el) - CHAT_VIEWPORT)
const proto = window.Element.prototype
const jsdomScrollTop = Object.getOwnPropertyDescriptor(proto, 'scrollTop')
const jsdomScrollHeight = Object.getOwnPropertyDescriptor(proto, 'scrollHeight')
const jsdomClientHeight = Object.getOwnPropertyDescriptor(proto, 'clientHeight')
const writeChatTop = (el, top) => {
  const next = Math.min(Math.max(0, top), chatMaxTop(el))
  if (next === (chatTops.get(el) ?? 0)) return
  chatTops.set(el, next)
  el.dispatchEvent(new window.Event('scroll'))
}
Object.defineProperties(proto, {
  scrollHeight: {
    configurable: true,
    get() {
      return isChatLog(this)
        ? chatHeight(this)
        : jsdomScrollHeight.get.call(this)
    },
  },
  clientHeight: {
    configurable: true,
    get() {
      return isChatLog(this) ? CHAT_VIEWPORT : jsdomClientHeight.get.call(this)
    },
  },
  scrollTop: {
    configurable: true,
    get() {
      return isChatLog(this)
        ? Math.min(chatTops.get(this) ?? 0, chatMaxTop(this))
        : jsdomScrollTop.get.call(this)
    },
    set(value) {
      if (isChatLog(this)) writeChatTop(this, value)
      else jsdomScrollTop.set.call(this, value)
    },
  },
})
const jsdomScrollTo = proto.scrollTo
proto.scrollTo = function scrollTo(options) {
  if (isChatLog(this) && typeof options === 'object') {
    writeChatTop(this, options.top ?? this.scrollTop)
  } else {
    jsdomScrollTo?.apply(this, arguments)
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
