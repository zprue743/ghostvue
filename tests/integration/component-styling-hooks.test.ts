import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'

import { CalendarDate, parseZonedDateTime } from '@internationalized/date'
import { flushPromises, mount } from '@vue/test-utils'
import { afterAll, describe, expect, it, vi } from 'vitest'
import {
  type Component,
  type ComponentInternalInstance,
  type VNode,
  defineComponent,
  h,
  isVNode,
  onUnmounted,
  shallowRef,
} from 'vue'

import * as themed from '../../packages/themes/src/index'
import { DataTableHeaderContent } from '../../packages/vue/src/data-table-render'
import { TimeMarks } from '../../packages/vue/src/scheduler-rows-state'
import {
  DiffBelowRow,
  DiffBelowSides,
} from '../../packages/vue/src/diff-below-row'
import * as headless from '../../packages/vue/src/index'

import { exampleIdsFromModules, exampleLoader } from '../../examples/load'
import { giveLongListALayout } from '../support/long-list-layout'
import { stubObjectUrls } from '../support/object-urls'

/*
 * Styling hooks are public API (docs/architecture/styling.md): the
 * `data-part` and `data-state` values a part renders must be the ones its
 * manifest's `styling` block lists, and every part the manifest lists must be
 * rendered somewhere. The generated styling hooks table on each component page
 * comes from those blocks, so drift here is drift in the docs.
 *
 * Rendered hooks are read from mounted components, not parsed from templates:
 * many values are computed (`data-state` from open, checked or active state)
 * and many parts render only after interaction. Every registered example is
 * mounted, and every fixture below for what no example shows. Each collapsed
 * `aria-expanded="false"` control is clicked once to reach open overlays,
 * panels and menus, each form is then validated once to reach error parts, and
 * the live vnode tree is walked after each step. A component that nothing
 * mounts fails.
 *
 * Attribution follows who created each element, not where it sits in the DOM:
 * - Slot content belongs to the consumer that wrote it, so an example's own
 *   `data-part` attributes inside a Ghost component are never charged to it.
 * - A hook is charged to the Ghost component that set it. When one Ghost
 *   component renders another (AccordionTrigger renders CollapsibleTrigger),
 *   a value the inner one computes is charged to the inner one, and a value
 *   the outer one passes down as attributes is charged to the outer one. A
 *   part counts as hosted for the setter and every Ghost component that
 *   renders it.
 * - Attributes a consumer passes through to a component root (a trigger's
 *   slot props bound onto a GhostButton) are the consumer's and are not
 *   charged to any component.
 * Themed wrappers end the chain: their hooks belong to themed manifests,
 * which this check does not cover.
 */

/*
 * Parts that no component renders: they are hooks for the consumer's own
 * markup in the default slot (docs/components/button-spec.md and
 * badge-spec.md, "Styling hooks"). An example has to show each one.
 */
const slottedParts: Readonly<Record<string, readonly string[]>> = {
  GhostBadge: ['icon'],
  GhostButton: ['icon', 'loading-indicator'],
}

/*
 * Parts that a component renders and its spec keeps out of the styling hooks
 * (docs/components/file-upload-spec.md, "Anatomy"). Listing one in the
 * manifest, or no longer rendering it, fails.
 */
const internalParts: Readonly<Record<string, readonly string[]>> = {
  GhostFileUpload: ['picker', 'form-input', 'announcer'],
}

interface Observation {
  /** Hook value to the examples that rendered it. */
  parts: Map<string, Set<string>>
  states: Map<string, Set<string>>
  /** Parts rendered by this component or by a Ghost component it renders. */
  hosted: Set<string>
}

interface StylingBlock {
  parts: string[]
  states: string[]
}

const headlessNames = new Map<unknown, string>()
for (const [name, value] of Object.entries(headless) as [string, unknown][]) {
  if (/^Ghost[A-Z]/.test(name) && typeof value === 'object' && value) {
    headlessNames.set(value, name)
  }
}

const exportedNames = new Set(headlessNames.values())

const themedTypes = new Set<unknown>()
for (const [name, value] of Object.entries(themed) as [string, unknown][]) {
  if (
    /^Ghost[A-Z]/.test(name) &&
    typeof value === 'object' &&
    value &&
    !headlessNames.has(value)
  ) {
    themedTypes.add(value)
  }
}

/*
 * Internal SFCs (shared menu bases, overlay shells) and the function components
 * of the diff, of the data table headers and of the Scheduler's rows render parts
 * on behalf of the exported component that uses them, so the creator chain walks
 * through them. Any other non-exported component is consumer code and ends the chain.
 */
const libraryTypes = new Set<unknown>([
  DiffBelowRow,
  DiffBelowSides,
  DataTableHeaderContent,
  TimeMarks,
  ...Object.values(
    import.meta.glob<{ default: Component }>('../../packages/vue/src/*.vue', {
      eager: true,
    }),
  ).map((module) => module.default),
])

function namesOf(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item: unknown) =>
    typeof item === 'object' &&
    item !== null &&
    'name' in item &&
    typeof item.name === 'string'
      ? [item.name]
      : [],
  )
}

function readStylingBlocks(): Map<string, StylingBlock> {
  const directory = resolve(process.cwd(), 'packages/vue/manifests')
  const blocks = new Map<string, StylingBlock>()
  for (const file of readdirSync(directory)) {
    if (!file.endsWith('.manifest.json')) continue
    const manifest: unknown = JSON.parse(
      readFileSync(resolve(directory, file), 'utf8'),
    )
    if (
      typeof manifest !== 'object' ||
      manifest === null ||
      !('name' in manifest) ||
      typeof manifest.name !== 'string'
    ) {
      throw new Error(`${file} must declare a component name`)
    }
    const styling =
      'styling' in manifest &&
      typeof manifest.styling === 'object' &&
      manifest.styling !== null
        ? manifest.styling
        : {}
    blocks.set(manifest.name, {
      parts: namesOf('parts' in styling ? styling.parts : []),
      states: namesOf('states' in styling ? styling.states : []),
    })
  }
  return blocks
}

function isInstance(value: unknown): value is ComponentInternalInstance {
  return (
    typeof value === 'object' &&
    value !== null &&
    'uid' in value &&
    'subTree' in value &&
    'vnode' in value
  )
}

/*
 * `ctx` is the instance whose render (or slot function) created a vnode. Vue
 * keeps it on every vnode but leaves it out of the public type, so it is read
 * reflectively and checked before use.
 */
function creatorOf(vnode: VNode): ComponentInternalInstance | undefined {
  const creator: unknown = Reflect.get(vnode, 'ctx')
  return isInstance(creator) ? creator : undefined
}

/** Exported headless components that created the element, innermost first. */
function ownerChain(element: VNode): ComponentInternalInstance[] {
  const chain: ComponentInternalInstance[] = []
  for (
    let instance = creatorOf(element);
    instance && !themedTypes.has(instance.type);
    instance = creatorOf(instance.vnode)
  ) {
    if (headlessNames.has(instance.type)) chain.push(instance)
    else if (!libraryTypes.has(instance.type)) break
  }
  return chain
}

/*
 * The component that set this attribute value: the innermost owner, unless
 * it only forwarded the value from its creator onto its root element (an
 * attribute fallthrough or `v-bind` of received attrs), in which case the
 * creator set it. Undefined when the value came from consumer code.
 */
function setterOf(
  chain: readonly ComponentInternalInstance[],
  element: Element,
  name: string,
  value: string,
): ComponentInternalInstance | undefined {
  return chain.find(
    (instance) =>
      !(instance.vnode.el === element && instance.attrs[name] === value),
  )
}

const observations = new Map<string, Observation>()
const mounted = new Set<string>()

function observationFor(name: string): Observation {
  let observation = observations.get(name)
  if (!observation) {
    observation = { parts: new Map(), states: new Map(), hosted: new Set() }
    observations.set(name, observation)
  }
  return observation
}

function record(
  hooks: Map<string, Set<string>>,
  value: string,
  example: string,
): void {
  const examples = hooks.get(value) ?? new Set<string>()
  examples.add(example)
  hooks.set(value, examples)
}

function observeElement(vnode: VNode, element: Element, example: string): void {
  const chain = ownerChain(vnode)
  if (chain.length === 0) return
  const part = element.getAttribute('data-part')
  if (part !== null) {
    const setter = setterOf(chain, element, 'data-part', part)
    const name = setter && headlessNames.get(setter.type)
    if (setter && name) {
      record(observationFor(name).parts, part, example)
      // A part a component renders through another Ghost component (the
      // trigger AccordionTrigger renders via CollapsibleTrigger) is hosted
      // for both.
      for (const instance of chain.slice(chain.indexOf(setter))) {
        const owner = headlessNames.get(instance.type)
        if (owner) observationFor(owner).hosted.add(part)
      }
    }
  }
  const state = element.getAttribute('data-state')
  if (state !== null) {
    const setter = setterOf(chain, element, 'data-state', state)
    const name = setter && headlessNames.get(setter.type)
    if (name) record(observationFor(name).states, state, example)
  }
}

function walk(vnode: VNode | null | undefined, example: string): void {
  if (!vnode) return
  if (vnode.component) {
    const name = headlessNames.get(vnode.component.type)
    if (name) mounted.add(name)
    walk(vnode.component.subTree, example)
    return
  }
  if (vnode.suspense) {
    walk(vnode.suspense.activeBranch, example)
    return
  }
  if (typeof vnode.type === 'string' && vnode.el instanceof Element) {
    observeElement(vnode, vnode.el, example)
  }
  // Element, fragment and teleport children; text children are strings.
  if (Array.isArray(vnode.children)) {
    for (const child of vnode.children.flat()) {
      if (isVNode(child)) walk(child, example)
    }
  }
}

/*
 * jsdom has no matchMedia; spotlight surfaces and motion-aware parts read it
 * on mount.
 */
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
}))
stubObjectUrls()

/*
 * jsdom never loads images, so GhostAvatar's off-DOM probe would stay
 * `loading` and its `image` part would never render. Inline `data:` sources
 * load and every other source fails, so the image examples reach `loaded`
 * and the missing-image example still reaches `error` and the fallback.
 */
class ProbeImageStub {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  complete = false
  naturalWidth = 0

  set src(value: string) {
    queueMicrotask(() => {
      this.complete = true
      if (value.startsWith('data:')) {
        this.naturalWidth = 1
        this.onload?.()
      } else {
        this.onerror?.()
      }
    })
  }
}
vi.stubGlobal('Image', ProbeImageStub)

/*
 * Bounds the interaction pass: enough to open every disclosure in the largest
 * examples without letting a control that re-renders itself loop forever.
 */
const maxExpandClicks = 24

async function expandCollapsedControls(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  const clicked = new Set<Element>()
  for (let step = 0; step < maxExpandClicks; step += 1) {
    const control = [
      ...document.body.querySelectorAll<HTMLElement>(
        '[aria-expanded="false"]:not([disabled]):not([aria-disabled="true"])',
      ),
    ].find((element) => !clicked.has(element))
    if (!control) return
    clicked.add(control)
    control.click()
    await flushPromises()
    walk(root.subTree, example)
  }
}

/*
 * Context menus, tooltips and hover cards do not open on click, so the expand
 * pass never reaches their content. Each context menu trigger then receives
 * one `contextmenu` event, and each tooltip and hover card trigger is focused
 * once (the keyboard path to the same surface a hover opens). Their open delay
 * runs on fake timers so the pass does not wait in real time; timers still
 * pending when it ends, such as the previous surface's close delay, are
 * dropped, which only leaves that surface open while the tree is walked.
 */
const contextMenuTriggers = new Set<unknown>([headless.GhostContextMenuTrigger])
const focusOpenedTriggers = new Set<unknown>([
  headless.GhostHoverCardTrigger,
  headless.GhostTooltipTrigger,
])

/** Root elements of every mounted instance of the given components. */
function rootElementsOf(
  vnode: VNode | null | undefined,
  types: ReadonlySet<unknown>,
  found: HTMLElement[] = [],
): HTMLElement[] {
  if (!vnode) return found
  if (vnode.component) {
    const { type, vnode: own } = vnode.component
    if (types.has(type) && own.el instanceof HTMLElement) found.push(own.el)
    return rootElementsOf(vnode.component.subTree, types, found)
  }
  if (vnode.suspense) {
    return rootElementsOf(vnode.suspense.activeBranch, types, found)
  }
  if (Array.isArray(vnode.children)) {
    for (const child of vnode.children.flat()) {
      if (isVNode(child)) rootElementsOf(child, types, found)
    }
  }
  return found
}

async function openContextAndFocusOverlays(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  for (const trigger of rootElementsOf(root.subTree, contextMenuTriggers)) {
    trigger.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: 12,
        clientY: 34,
      }),
    )
    await flushPromises()
    walk(root.subTree, example)
  }
  for (const trigger of rootElementsOf(root.subTree, focusOpenedTriggers)) {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      trigger.focus()
      vi.runOnlyPendingTimers()
    } finally {
      vi.useRealTimers()
    }
    await flushPromises()
    walk(root.subTree, example)
  }
}

/*
 * A chart's readout and the guide behind the inspected value render only while
 * a value is inspected, by hover or by focus. Each bar and line chart's Tab
 * stop cell is focused once, the keyboard path to the same readout a pointer
 * shows, and the tree is walked while it is open.
 */
const charts = new Set<unknown>([
  headless.GhostBarChart,
  headless.GhostLineChart,
])

async function inspectChartValues(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  for (const chart of rootElementsOf(root.subTree, charts)) {
    const cell = chart.querySelector<HTMLElement>(
      '[role="gridcell"][tabindex="0"]',
    )
    if (!cell) continue
    cell.focus()
    await flushPromises()
    walk(root.subTree, example)
    cell.blur()
    await flushPromises()
  }
}

/*
 * Some parts render only after a native `invalid` event, such as
 * GhostDatePickerContent's error summary, which appears when a required input
 * fails validation while the dialog is open. After the expand pass, each form
 * is checked once so those parts render; checkValidity fires `invalid` on
 * every invalid control without submitting.
 */
async function requestFormValidation(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  const forms = [...document.body.querySelectorAll('form')]
  if (forms.length === 0) return
  for (const form of forms) form.checkValidity()
  await flushPromises()
  walk(root.subTree, example)
}

/*
 * Toasts appear only when consumer code calls `toast()`, usually from a
 * button the example renders, so no generic pass reaches them. After the
 * other passes, the buttons named here are clicked once each, in order, so
 * the default and slotted toast parts render. `toast/persist-error` publishes
 * from inside its dialog, which the expand pass has opened by then, and is the
 * only headless example whose toast has an action.
 */
const toastPublishers: Readonly<Record<string, readonly string[]>> = {
  'toast/basic': ['Save draft'],
  'toast/persist-error': ['Publish'],
  'toast/queue-overflow': ['Finish five builds'],
  'toast-provider/export-queue': ['Export report'],
  'toast-viewport/inline-section': ['Invite member'],
}

async function publishExampleToasts(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  for (const label of toastPublishers[example] ?? []) {
    const button = [
      ...document.body.querySelectorAll<HTMLButtonElement>('button'),
    ].find((element) => element.textContent.trim() === label)
    if (!button) throw new Error(`${example} has no "${label}" button`)
    button.click()
    await flushPromises()
    walk(root.subTree, example)
  }
}

/*
 * Some parts render only partway through a task the example offers, such as
 * a board card's move status while its move request is outstanding, so no
 * generic pass reaches them. After the other passes, the steps named here run
 * once each, in order, and the tree is walked after every step. Each step
 * acts through the rendered DOM, the way a user would.
 */
type ExampleStep = () => void | Promise<void>

function find(selector: string): HTMLElement {
  const element = document.body.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`No element matches ${selector}`)
  return element
}

function click(selector: string): ExampleStep {
  return () => {
    find(selector).click()
  }
}

/** Types into a text field. */
function type(selector: string, text: string): ExampleStep {
  return () => {
    const field = find(selector)
    if (!(field instanceof HTMLTextAreaElement)) {
      throw new Error(`${selector} is not a textarea`)
    }
    field.value = text
    field.dispatchEvent(new Event('input', { bubbles: true }))
  }
}

/** Opens a GhostSelect from its trigger and clicks the option with `value`. */
function choose(triggerSelector: string, value: string): ExampleStep {
  return async () => {
    const trigger = find(triggerSelector)
    trigger.click()
    await flushPromises()
    const listbox = document.getElementById(
      trigger.getAttribute('aria-controls') ?? '',
    )
    const option = listbox?.querySelector<HTMLElement>(
      `[role="option"][data-value="${value}"]`,
    )
    if (!option) throw new Error(`${triggerSelector} has no option ${value}`)
    option.click()
  }
}

/** Picks the option with `value` in the example's native select. */
function pick(value: string): ExampleStep {
  return () => {
    const select = document.body.querySelector('select')
    if (!select) throw new Error('No native select')
    select.value = value
    select.dispatchEvent(new Event('change'))
  }
}

/** Clicks the first match until none is left, as removing items does. */
function clickUntilGone(selector: string): ExampleStep {
  return async () => {
    for (let step = 0; step < maxExpandClicks; step += 1) {
      const element = document.body.querySelector<HTMLElement>(selector)
      if (!element) return
      element.click()
      await flushPromises()
    }
    throw new Error(`${selector} is still rendered`)
  }
}

/** Types `value` into the first match and presses Enter in it. */
function enter(selector: string, value: string): ExampleStep {
  return async () => {
    await write(selector, value)()
    find(selector).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
  }
}

/** Replaces the text of the field at `selector`. */
function write(selector: string, value: string): ExampleStep {
  return async () => {
    const input = find(selector) as HTMLInputElement
    input.focus()
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
  }
}

/** Clicks the checkbox inside the label whose text starts with `text`. */
function toggle(text: string): ExampleStep {
  return () => {
    const label = [...document.body.querySelectorAll('label')].find((element) =>
      element.textContent.trim().startsWith(text),
    )
    const input = label?.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    )
    if (!input) throw new Error(`No checkbox labeled ${text}`)
    input.click()
  }
}

/** Focuses the first match and presses `key` in it. */
function press(selector: string, key: string): ExampleStep {
  return () => {
    const element = find(selector)
    element.focus()
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    )
  }
}

/** Types `value` into the first match and leaves it, which commits it. */
function commit(selector: string, value: string): ExampleStep {
  return async () => {
    await write(selector, value)()
    find(selector).blur()
  }
}

/*
 * jsdom has no layout. A bar chart writes value labels only when it knows the
 * plot's size and each label's, so both are given to it, and changing the
 * orientation makes it measure again.
 */
const giveTheChartASize: readonly ExampleStep[] = [
  () => {
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(640)
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(320)
    Object.defineProperty(SVGElement.prototype, 'getBBox', {
      configurable: true,
      value: () => new DOMRect(0, 0, 16, 12),
    })
  },
  pick('horizontal'),
  () => {
    vi.restoreAllMocks()
    Reflect.deleteProperty(SVGElement.prototype, 'getBBox')
  },
]

/** Presses an element and moves the pointer, mostly down, without a release. */
async function pressAndMove(
  selector: string,
  from: number,
  to: number,
  toX = 100,
): Promise<void> {
  const pointer = (
    type: string,
    clientX: number,
    clientY: number,
    target: EventTarget,
  ) => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        button: 0,
        buttons: 1,
        pointerType: 'mouse',
        pointerId: 1,
        clientX,
        clientY,
      }),
    )
  }
  pointer('pointerdown', 100, from, find(selector))
  pointer('pointermove', toX, to, window)
  await new Promise((resolve) => {
    requestAnimationFrame(resolve)
  })
}

/*
 * Draws a span on an empty timeline, or drags an event, and leaves the pointer
 * down, when the draft or the new place shows. jsdom has no layout, so an hour
 * is given a height and a day column a width.
 */
const dragDown = (selector: string): readonly ExampleStep[] => [
  async () => {
    Object.defineProperty(find('[data-part="timeline"]'), 'clientHeight', {
      value: 4000,
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const probe = this.style.cssText.includes('--ghost-scheduler-hour-size')
        return new DOMRect(0, 100, 640, probe ? 48 : 0)
      },
    )
    await pressAndMove(selector, 196, 292)
  },
  () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    vi.restoreAllMocks()
  },
]
const drawASpan = dragDown('[data-part="axis"]')

/* Drags an event in rows, or draws a span from `from`, and cancels it. */
const dragInRows = (from: string, toY: number): readonly ExampleStep[] => [
  async () => {
    Object.defineProperties(find('[data-part="timeline"]'), {
      clientHeight: { value: 4000, configurable: true },
      clientWidth: { value: 4000, configurable: true },
    })
    await pressAndMove(from, toY - 20, toY, 200)
  },
  () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  },
]

/* Draws a link from the first task to the last one, and cancels it. */
const drawALink: readonly ExampleStep[] = [
  async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 900, 40),
    )
    Object.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: () => [find('[data-part="row"][data-kind="milestone"]')],
    })
    await pressAndMove('[data-part="link-finish"]', 20, 60)
  },
  () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    vi.restoreAllMocks()
    Reflect.deleteProperty(document, 'elementsFromPoint')
  },
]

/*
 * Hooks no registered example can reach: an empty chart, a Gantt whose dates
 * change while its editor is open, every view of a Scheduler with
 * all that it can show. Each fixture is consumer code, mounted and walked
 * like an example, so adding one changes no docs page or screenshot.
 */
const day = (time: string) => parseZonedDateTime(`2027-06-${time}[UTC]`)

const ganttRange = {
  start: new CalendarDate(2027, 6, 1),
  finish: new CalendarDate(2027, 6, 30),
}

/** Groups that no example uses, and what only a theme adds to a tree. */
const groups = () => [
  h(headless.GhostContextMenu, null, () => [
    h(headless.GhostContextMenuTrigger, null, () => 'Row'),
    h(headless.GhostContextMenuContent, { 'aria-label': 'Row' }, () =>
      h(headless.GhostContextMenuGroup, null, () => 'Actions'),
    ),
  ]),
  h(headless.GhostMenubar, { 'aria-label': 'App' }, () =>
    h(headless.GhostMenubarMenu, null, () => [
      h(headless.GhostMenubarTrigger, null, () => 'File'),
      h(headless.GhostMenubarContent, null, () =>
        h(headless.GhostMenubarGroup, null, () => 'Actions'),
      ),
    ]),
  ),
  h(headless.GhostSelect, null, () => [
    h(headless.GhostSelectTrigger, { 'aria-label': 'Fruit' }, () => 'Fruit'),
    h(headless.GhostSelectContent, null, () =>
      h(headless.GhostSelectGroup, null, () => [
        h(headless.GhostSelectLabel, null, () => 'Citrus'),
        h(headless.GhostSelectOption, { value: 'lemon' }, () => 'Lemon'),
      ]),
    ),
  ]),
  // A themed group with a height to animate has one more element.
  h(
    headless.GhostTree,
    { 'aria-label': 'Files', defaultExpanded: ['docs'] },
    () =>
      h(headless.GhostTreeItem, { value: 'docs' }, () => [
        'Docs',
        h(headless.GhostTreeGroup, { as: 'div', 'data-themed': '' }, () =>
          h(headless.GhostTreeItem, { value: 'readme' }, () => 'Readme'),
        ),
      ]),
  ),
]

const columns = headless.defineDataTableColumns<{
  id: string
  amount: number
}>()
const tableColumns = [
  columns.accessorKey('id', { header: 'Invoice' }),
  columns.accessorKey('amount', { header: 'Amount' }),
]

/** Two sorted columns, and a selection of all rows on the server. */
const sortedTables = () =>
  [
    () =>
      h(
        headless.GhostDataTableTable,
        { columns: tableColumns, headerControls: ['id'] },
        { headerControl: () => 'Filter' },
      ),
    () =>
      h(
        headless.GhostDataTablePreset,
        { columns: tableColumns, layoutSlots: ['toolbarStart'] },
        { toolbarStart: () => 'Invoices' },
      ),
  ].map((table) =>
    h(
      // Generic components do not fit the types of `h`.
      headless.GhostDataTable as Component,
      {
        'aria-label': 'Invoices',
        data: [{ id: 'INV-1', amount: 1 }],
        columns: tableColumns,
        getRowId: (row: { id: string }) => row.id,
        enableMultiSort: true,
        sorting: [
          { id: 'amount', desc: true },
          { id: 'id', desc: false },
        ],
        enableRowSelection: true,
        enableQuerySelection: true,
        manualPagination: true,
        manualFiltering: true,
        rowCount: 1,
      },
      table,
    ),
  )

/*
 * Two rooms and two days, the second without events. Everything that a view
 * can show is there, and a reschedule never answers.
 */
const scheduleWithEverything = (view: headless.SchedulerView) => () =>
  h(headless.GhostScheduler, {
    'aria-label': 'Week',
    view,
    timeZone: 'UTC',
    range: { start: day('07T00:00'), end: day('09T00:00') },
    now: day('07T08:00'),
    defaultSelectedEvents: [],
    resources: [
      { id: 'a', title: 'Room A' },
      { id: 'b', title: 'Room B' },
    ],
    eventResource: () => 'a',
    events: ['Review', 'Demo'].map((title) => ({
      id: title,
      title,
      start: day('07T09:00'),
      end: day('07T10:00'),
      editable: true,
    })),
    resizable: true,
    allDayEvents: [
      {
        id: 'fair',
        title: 'Fair',
        start: new CalendarDate(2027, 6, 7),
        end: new CalendarDate(2027, 6, 7),
      },
    ],
    shadedIntervals: [
      { label: 'Closed', start: day('07T18:00'), end: day('07T20:00') },
    ],
    selectedInterval: { start: day('07T12:00'), end: day('07T13:00') },
    requestReschedule: () => new Promise<never>(() => undefined),
    checkReschedule: (_, { title }) =>
      title === 'Demo' ? 'The demo stays.' : undefined,
  })

/* One group is closed, and the clocks go forward on Sunday, March 14. */
const scheduleWithRows = defineComponent(() => {
  const timeZone = 'America/Chicago'
  const at = (time: string) =>
    headless.parseZonedDateTime(`2027-03-${time}[${timeZone}]`)
  const resources = [
    { id: 'rooms', title: 'Rooms' },
    { id: 'a', title: 'Room A', parentId: 'rooms' },
    { id: 'people', title: 'People' },
    { id: 'mei', title: 'Mei', parentId: 'people' },
  ]
  const rows = headless.useGhostSchedulerRows({ defaultExpanded: ['people'] })
  // Rows of 44 pixels, so that there is a place to drag to.
  const spy = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const lanes = this.style.getPropertyValue('--ghost-scheduler-lanes')
      const isProbe = this.hasAttribute('data-virtual-spacer')
      return new DOMRect(0, 0, 1920, isProbe ? 4 + Number(lanes) * 40 : 0)
    })
  onUnmounted(() => {
    spy.mockRestore()
  })
  const events = ['a', 'people', 'people', 'mei'].map((who, index) => ({
    id: String(index),
    title: who,
    start: at('13T09:00'),
    // Beyond the range.
    end: at(index === 3 ? '16T10:00' : '13T10:00'),
    editable: index > 0,
  }))
  return () =>
    h(headless.GhostScheduler, {
      'aria-label': 'Rooms and people',
      view: 'rows',
      features: [rows],
      timeZone,
      range: { start: at('13T00:00'), end: at('15T00:00') },
      now: at('13T08:00'),
      defaultSelectedEvents: ['1'],
      resources,
      eventResource: ({ title }: headless.SchedulerEvent) => title,
      events,
      allDayEvents: [
        {
          id: 'fair',
          title: 'Fair',
          start: new CalendarDate(2027, 3, 13),
          end: new CalendarDate(2027, 3, 13),
        },
      ],
      shadedIntervals: [
        { label: 'Closed', start: at('13T18:00'), end: at('13T20:00') },
      ],
      selectedInterval: { start: at('13T12:00'), end: at('13T13:00') },
      reassignable: true,
      startCreate: () => undefined,
      requestReschedule: () => new Promise<never>(() => undefined),
      checkReschedule: (_, { id }) =>
        id === '2' ? 'This one stays.' : undefined,
    })
})

const scheduleWithoutRows = defineComponent(() => {
  const rows = headless.useGhostSchedulerRows()
  return () =>
    h(headless.GhostScheduler, {
      'aria-label': 'Nobody',
      view: 'rows',
      features: [rows],
      timeZone: 'UTC',
      range: { start: day('07T00:00'), end: day('08T00:00') },
      resources: [],
      eventResource: () => '',
      events: [],
    })
})

const emptySchedule =
  (view: headless.SchedulerView, days = 1) =>
  () =>
    h(headless.GhostScheduler, {
      'aria-label': 'Nothing booked',
      view,
      timeZone: 'UTC',
      range: {
        start: day('07T00:00'),
        end: day('07T00:00').add({ days }),
      },
      now: day('07T08:00'),
      events: [],
      startCreate: () => undefined,
    })

const moveTheFirstEvent: readonly ExampleStep[] = [
  click('[data-part="reschedule-button"]'),
  commit('[data-scheduler-part="time-field"] input', '11:00 AM'),
  click('[data-scheduler-part="save"]'),
]

const fixtures: Readonly<Record<string, Component>> = {
  'fixture/groups': groups,
  // Skipped lines, and lines that differ only in their ending.
  'fixture/diff-side-by-side': () =>
    h(headless.GhostDiffSideBySide, {
      before: 'a\r\nb\r\nc\r\n',
      after: 'a\nb\nd\n',
      contextLines: 0,
    }),
  'fixture/sorted-tables': sortedTables,
  'fixture/bar-chart-empty': () =>
    h(headless.GhostBarChart, { label: 'Nothing', points: [], series: [] }),
  'fixture/gantt-empty': () =>
    h(headless.GhostGantt, {
      'aria-label': 'Nothing planned',
      tasks: [],
      range: ganttRange,
    }),
  'fixture/gantt-changed-while-editing': defineComponent(() => {
    const finish = shallowRef(10)
    return () => [
      h(
        'button',
        { id: 'move-outside', type: 'button', onClick: () => finish.value++ },
        'Move',
      ),
      h(headless.GhostGantt, {
        'aria-label': 'Plan',
        range: ganttRange,
        tasks: [
          {
            id: 'build',
            title: 'Build',
            editable: true,
            schedule: {
              kind: 'span',
              start: new CalendarDate(2027, 6, 7),
              finish: new CalendarDate(2027, 6, finish.value),
            },
          },
        ],
        taskErrors: [{ taskId: 'build', message: 'Not saved.' }],
      }),
    ]
  }),
  // A link that the application never answers.
  'fixture/gantt-saving': defineComponent(() => {
    const chart = shallowRef<headless.GanttExposed | null>(null)
    const onClick = () => {
      void chart.value?.request('link', [
        {
          kind: 'add-dependency',
          beforeId: null,
          dependency: {
            id: 'design-build',
            type: 'finish-to-start',
            predecessorId: 'design',
            successorId: 'build',
          },
        },
      ])
    }
    const taskOn = (id: string, date: number): headless.GanttTask => ({
      id,
      title: id,
      schedule: {
        kind: 'span',
        start: new CalendarDate(2027, 6, date),
        finish: new CalendarDate(2027, 6, date),
      },
    })
    const tasks = [taskOn('design', 7), taskOn('build', 8)]
    return () => [
      h('button', { id: 'add-link', type: 'button', onClick }, 'Link'),
      h(headless.GhostGantt, {
        ref: (instance) => {
          chart.value = instance as headless.GanttExposed | null
        },
        'aria-label': 'Plan that is being saved',
        range: ganttRange,
        tasks,
        requestChange: () => new Promise<never>(() => undefined),
      }),
    ]
  }),
  'fixture/scheduler-timeline': scheduleWithEverything('timeline'),
  'fixture/scheduler-days': scheduleWithEverything('days'),
  'fixture/scheduler-agenda': scheduleWithEverything('agenda'),
  'fixture/scheduler-rows': scheduleWithRows,
  'fixture/scheduler-empty-days': emptySchedule('days'),
  // An agenda has its empty state only without a valid range.
  'fixture/scheduler-empty-agenda': emptySchedule('agenda', 0),
  'fixture/scheduler-empty-rows': scheduleWithoutRows,
  'fixture/scheduler-empty': emptySchedule('timeline'),
  // jsdom has no layout, so the header says that it is wider than the table.
  'fixture/gantt-wide-table': defineComponent(() => {
    const spies = [
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(400),
      vi
        .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
        .mockImplementation(function (this: HTMLElement) {
          return this.dataset['part'] === 'header' ? 900 : 100
        }),
    ]
    onUnmounted(() => {
      for (const spy of spies) spy.mockRestore()
    })
    return () =>
      h(headless.GhostGantt, {
        'aria-label': 'Plan with many columns',
        tasks: [],
        range: ganttRange,
      })
  }),
}

const exampleSteps: Readonly<Record<string, readonly ExampleStep[]>> = {
  'fixture/gantt-changed-while-editing': [
    click('[data-part="edit-button"]'),
    click('#move-outside'),
  ],
  'fixture/gantt-saving': [click('#add-link')],
  'fixture/scheduler-timeline': [
    ...moveTheFirstEvent,
    ...dragDown('[data-event-id="Demo"]'),
  ],
  'fixture/scheduler-days': [
    ...moveTheFirstEvent,
    ...dragDown('[data-event-id="Demo"]'),
  ],
  'fixture/scheduler-agenda': moveTheFirstEvent,
  'fixture/scheduler-rows': [
    ...moveTheFirstEvent,
    ...dragInRows('[data-event-id="2"]', 160),
    ...dragInRows('[data-part="resource-row"]', 64),
  ],
  'fixture/scheduler-empty-days': drawASpan,
  // Its own loading indicator shows only during a save.
  'button/marked-parts': [click('.sync')],
  // Value labels, then every series hidden.
  'bar-chart/targets': giveTheChartASize,
  'bar-chart/show-and-hide': [
    clickUntilGone('[data-part="legend-item"]:not([data-hidden])'),
  ],
  'data-grid/estimate-editor': [
    press('[data-part="cell"]:not([data-readonly])', 'F2'),
  ],
  // Deleting every task leaves the empty grid.
  'data-grid/cell-controls': [clickUntilGone('[aria-label^="Delete "]')],
  /* The editor opens from a row; saving a cleared date shows its error. */
  'gantt/edit-dates': [
    click('[data-part="edit-button"]'),
    commit('[data-gantt-field] input:not([type="hidden"])', ''),
    click('[data-part="save"]'),
  ],
  'gantt/draw-links': drawALink,
  /* A typed time that happens twice asks which one is meant. */
  'scheduler/clock-change-week': [
    press('[data-part="row"][data-event-id="backup"]', 'Enter'),
    commit('[data-scheduler-part="time-field"] input', '1:15 AM'),
  ],
  'scheduler/new-appointment': drawASpan,
  /* Only the week has the Sunday on which the clocks skip an hour. */
  'scheduler/work-week': [
    click('[aria-label="Days shown"] > button:last-of-type'),
  ],
  /* Sending a prompt starts a reply, which shows Stop. */
  'prompt-composer/headless': [
    type('.composer-plain textarea', 'Hello'),
    click('.composer-plain [data-part="submit"]'),
  ],
  /*
   * Ask to move Crash on save to Done, then close the dialog while the request
   * is outstanding: the card shows its pending move status.
   */
  'board/move-to': [
    click('[data-part="move-button"]'),
    choose('[data-board-part="column-field"] [role="combobox"]', 'done'),
    click('[data-board-part="move-confirm"]'),
    click('[data-board-part="move-cancel"]'),
  ],
  // A week that nobody counted, then no series, then no count at all.
  'combo-chart/gaps': [
    click('[data-part="cell"][aria-label^="Closed, Week 4"]'),
    clickUntilGone('[data-part="legend-item"]:not([data-hidden])'),
    toggle('Before the first count'),
  ],
  // The readout with the total of the columns.
  'combo-chart/sales-and-plan': [
    click('[data-part="cell"][aria-label^="Plan, Mar"]'),
  ],
  // A dialog's cell, the numbers off, a readout, then no service.
  'heatmap/own-levels': [
    click('[data-part="cell"][aria-label^="Checkout, Wed"]'),
    toggle('Show the numbers'),
    toggle('Before the first service'),
  ],
  'heatmap/year-of-days': [
    click('[data-part="cell"][aria-label^="Monday, January 22"]'),
  ],
  // The readout of a place with several answers, then no group, then no answers.
  'scatter-chart/crowded': [
    click('[data-part="cell"][aria-label$="Ease of use 2, Usefulness 3"]'),
    clickUntilGone('[data-part="legend-item"]:not([data-hidden])'),
    toggle('Before the first answer'),
  ],
  // No teams leaves the empty slot in place of the drawing and the table.
  'pie-chart/missing-parts': [pick('empty')],
  // An empty bucket has no segments, so the chart shows its empty slot.
  'bullet-chart/storage': [toggle('Show an empty bucket')],
  /*
   * An editable text shows its field only during an edit, its buttons only
   * when an edit waits for them, and its message only for a refused draft.
   */
  'editable/form-field': [click('[data-part="trigger"]')],
  'editable/page-title': [
    click('[data-part="trigger"]'),
    enter('.ghost-editable [data-part="input"]', ''),
  ],
  /* The parts of a mention list exist only after its trigger is typed. */
  'mention/headless': [write('.ghost-mention-input', '#')],
  'mention/comment-box': [write('.ghost-mention-input', '@')],
  'mention/chat-composer': [write('.ghost-mention-input', '@x')],
  /* Taking the only report out leaves an empty list with its text. */
  'transfer/form': [
    click('[data-part="target"] [role="option"]'),
    click('[data-part="remove"]'),
  ],
  /* The tree, its search results and its texts exist only in the open field. */
  'tree-select/headless': [
    click('.ghost-tree-select-trigger'),
    write('.ghost-tree-select-content [data-part="search"]', 'poe'),
    write('.ghost-tree-select-content [data-part="search"]', 'zzz'),
  ],
  'tree-select/category-field': [
    click('.ghost-tree-select-trigger'),
    write('.ghost-tree-select-content [data-part="search"]', 'light'),
    write('.ghost-tree-select-content [data-part="search"]', 'zzz'),
  ],
  /* The controls exist only in the open field. */
  'color-picker/headless': [click('.ghost-color-picker-trigger')],
  'color-picker/brand-color': [click('.ghost-color-picker-trigger')],
  'color-picker/opacity': [click('.ghost-color-picker-trigger')],
  'tree-select/server-search': [
    click('.ghost-tree-select-trigger'),
    write('.ghost-tree-select-content [data-part="search"]', 'lon'),
  ],
  /*
   * Charting an empty response stands in for a source that returned nothing,
   * so the line chart shows its empty state.
   */
  'line-chart/weekly-closures': [toggle('Chart an empty response')],
  // Hiding every series leaves a sentence in place of the plot.
  'line-chart/show-and-hide': [
    clickUntilGone('[data-part="legend-item"]:not([data-hidden])'),
  ],
  /*
   * Changing Plan from "is" to "is any of" keeps the single choice, which the
   * list editor cannot show, so it is printed as value text. This example
   * uses the built-in editors; a value editor rendered from a consumer's
   * `#value` slot belongs to that consumer.
   */
  'query-builder/themed-saved-filters': [
    choose(
      '[data-part="rule"] [data-part="operator"] [role="combobox"]',
      'isAnyOf',
    ),
  ],
  /*
   * Removing every condition leaves the root empty. A new condition with no
   * field then fails Apply, which shows its issue.
   */
  'query-builder/text-filter': [
    clickUntilGone('[data-part="remove"]'),
    click('[data-part="add-rule"]'),
    click('button[type="submit"]'),
  ],
  /*
   * Asking starts a reply that has no summary yet, so the reasoning shows its
   * plain label in place of the button.
   */
  'reasoning/streaming': [click('.reasoning-demo button')],
  /*
   * The second step of the tour has a target. Nothing has a size here, and
   * without one a target is not highlighted.
   */
  'tour/headless': [
    click('.notes__button'),
    () => {
      const target = find('#headless-tour-add')
      target.getBoundingClientRect = () => new DOMRect(0, 0, 80, 44)
      target.scrollIntoView = () => undefined
    },
    click('[data-part="next"]'),
  ],
}

/*
 * Vue ignores an event in a listener that was attached in the same millisecond,
 * once another listener has stamped it. A button has two click listeners, so a
 * click right after mounting could reach only the first.
 */
async function passListenerMillisecond(): Promise<void> {
  const start = Date.now()
  while (Date.now() === start) await flushPromises()
}

async function runExampleSteps(
  root: ComponentInternalInstance,
  example: string,
): Promise<void> {
  for (const step of exampleSteps[example] ?? []) {
    await passListenerMillisecond()
    await step()
    await flushPromises()
    walk(root.subTree, example)
  }
}

/** Records the parts that an example marks in the slot of a component. */
function observeSlottedParts(
  root: ComponentInternalInstance,
  example: string,
): void {
  for (const [name, parts] of Object.entries(slottedParts)) {
    const types = new Set(
      [...headlessNames]
        .filter(([, own]) => own === name)
        .map(([type]) => type),
    )
    for (const element of rootElementsOf(root.subTree, types)) {
      for (const part of parts) {
        if (element.querySelector(`[data-part="${part}"]`))
          record(slotted, `${name} ${part}`, example)
      }
    }
  }
}
const slotted = new Map<string, Set<string>>()

const stylingBlocks = readStylingBlocks()

function drift(name: string): string[] {
  const block = stylingBlocks.get(name)
  if (!block) return [`${name} has no manifest`]
  // An internal component is not exported. Its hooks count for its root.
  if (exportedNames.has(name) && !mounted.has(name)) {
    return ['no example or fixture mounts it, so its hooks are not checked']
  }
  const observation = observationFor(name)
  const problems: string[] = []
  const internal = internalParts[name] ?? []
  for (const part of internal) {
    if (!observation.parts.has(part)) {
      problems.push(`no longer renders its internal part "${part}"`)
    }
    if (block.parts.includes(part)) {
      problems.push(`lists part "${part}", which its spec keeps internal`)
    }
  }
  for (const [kind, rendered, listed] of [
    ['data-part', observation.parts, block.parts],
    ['data-state', observation.states, block.states],
  ] as const) {
    for (const [value, examples] of rendered) {
      if (kind === 'data-part' && internal.includes(value)) continue
      if (!listed.includes(value)) {
        problems.push(
          `renders ${kind}="${value}" (in ${[...examples].sort().join(', ')}) but styling does not list it`,
        )
      }
    }
  }
  /*
   * Family roots (GhostDialog, GhostSelect) summarize the parts their
   * sub-components render and often render no element themselves, so a part
   * they list is hosted when any component named with their prefix renders
   * it, the same grouping the generated styling hooks table uses.
   */
  const familyHosted = new Set<string>()
  for (const [member, memberObservation] of observations) {
    if (member.startsWith(name)) {
      for (const part of memberObservation.hosted) familyHosted.add(part)
    }
  }
  for (const part of block.parts) {
    const shown = slottedParts[name]?.includes(part)
      ? slotted.has(`${name} ${part}`)
      : familyHosted.has(part)
    if (!shown) {
      problems.push(`lists part "${part}" but no example renders it`)
    }
  }
  return problems
}

describe('manifest styling hooks match rendered hooks', () => {
  const ids = [...exampleIdsFromModules(), ...Object.keys(fixtures)]
  const components = [...stylingBlocks.keys()].sort()

  afterAll(() => {
    document.body.innerHTML = ''
  })

  it('covers the registered examples', () => {
    expect(ids.length).toBeGreaterThan(100)
  })

  it.each(ids)('observe %s', async (id) => {
    const example = fixtures[id] ?? (await exampleLoader(id)?.())?.default
    if (!example) throw new Error(`No example ${id}`)
    // Examples log expected development warnings (for instance missing
    // optional labels in deliberately minimal samples); they are not under
    // test here.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const removeLayout = giveLongListALayout(id)
    const wrapper = mount(example, { attachTo: document.body })
    try {
      const root = wrapper.getCurrentComponent()
      walk(root.subTree, id)
      await flushPromises()
      walk(root.subTree, id)
      await passListenerMillisecond()
      await expandCollapsedControls(root, id)
      await openContextAndFocusOverlays(root, id)
      await inspectChartValues(root, id)
      await requestFormValidation(root, id)
      await publishExampleToasts(root, id)
      await runExampleSteps(root, id)
      observeSlottedParts(root, id)
    } finally {
      wrapper.unmount()
      warn.mockRestore()
      removeLayout()
    }
  })

  it.each(components)('%s', (name) => {
    // Joined so a failure prints every problem with the examples involved.
    expect(drift(name).join('\n')).toBe('')
  })
})
