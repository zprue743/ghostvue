import BaseAxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'

import { waitForExamplePreview } from './examples'

export type GhostColorMode = 'light' | 'dark'

type AxeResults = Awaited<ReturnType<BaseAxeBuilder['analyze']>>

/**
 * `@axe-core/playwright` with three documented false positives removed.
 *
 * axe-core 4.14 turned on `label-content-name-mismatch` (WCAG 2.5.3). An APG
 * tree item contains its nested `role="group"`, so while the group is visible
 * axe reads the child items' text as part of the parent's visible label and
 * reports a mismatch even though the parent's name is exactly its own trigger
 * text. That includes a branch that is already collapsed but still animating
 * closed. Only those nodes are dropped: the node must be a `treeitem`, labelled
 * by a descendant, whose text outside nested groups equals that label. Every
 * other label-in-name mismatch still fails.
 *
 * The same rule reads the open details panel of an event in the Scheduler's rows
 * as part of the label of that event, because the panel is inside its cell. The
 * name has what the bar shows, and the panel with its buttons is not a label.
 * Only a `gridcell` with an open panel is dropped, and only when its name
 * contains its visible text without the panel.
 *
 * `label-title-only` (a best practice, not WCAG) reports a control that has an
 * `aria-describedby` and no label that axe finds on screen. In a wide query
 * builder with the theme recipe, the labels of the first condition are the
 * column heads of the next ones, whose own labels are visually hidden
 * (docs/components/query-builder-spec.md#lighter-builder-amendment). Only a
 * control is dropped that is named by its condition's hidden label while an
 * earlier condition of the same list shows a label with the same text.
 *
 * Specs import this class from `tests/support` instead of the package so the
 * exemption applies to every scan.
 */
export class AxeBuilder extends BaseAxeBuilder {
  readonly #page: Page

  constructor(options: ConstructorParameters<typeof BaseAxeBuilder>[0]) {
    super(options)
    this.#page = options.page
  }

  override async analyze(): Promise<AxeResults> {
    const results = await super.analyze()
    const violations: AxeResults['violations'] = []
    for (const violation of results.violations) {
      const isFalsePositive = falsePositives[violation.id]
      if (!isFalsePositive) {
        violations.push(violation)
        continue
      }
      const nodes: typeof violation.nodes = []
      for (const node of violation.nodes) {
        if (!(await isFalsePositive(this.#page, node))) {
          nodes.push(node)
        }
      }
      if (nodes.length > 0) violations.push({ ...violation, nodes })
    }
    return { ...results, violations }
  }
}

type AxeNode = AxeResults['violations'][number]['nodes'][number]

const falsePositives: Partial<
  Record<string, (page: Page, node: AxeNode) => Promise<boolean>>
> = {
  'label-content-name-mismatch': async (page, node) =>
    (await isTreeItemLabelledByOwnTrigger(page, node)) ||
    isEventWithOpenDetails(page, node),
  'label-title-only': isQueryValueUnderColumnHead,
}

async function isQueryValueUnderColumnHead(
  page: Page,
  node: AxeNode,
): Promise<boolean> {
  const [selector, ...rest] = node.target
  if (typeof selector !== 'string' || rest.length > 0) return false
  return page.locator(selector).evaluate((element) => {
    const label = document.getElementById(
      element.getAttribute('aria-labelledby') ?? '',
    )
    const text = label?.textContent.trim()
    if (
      !text ||
      !label?.matches('[data-part="rule"] > * > [data-part="label"]')
    )
      return false
    let item = label.closest('li')?.previousElementSibling
    while (item) {
      for (const head of item.querySelectorAll(
        ':scope > [data-part="rule"] > * > [data-part="label"]',
      )) {
        if (
          head.textContent.trim() === text &&
          getComputedStyle(head).clipPath === 'none'
        )
          return true
      }
      item = item.previousElementSibling
    }
    return false
  })
}

async function isEventWithOpenDetails(
  page: Page,
  node: AxeNode,
): Promise<boolean> {
  const [selector, ...rest] = node.target
  if (typeof selector !== 'string' || rest.length > 0) return false
  return page.locator(selector).evaluate((element) => {
    const panel = '[data-part="event-details"][data-state="open"]'
    if (!element.matches(`[role="gridcell"]:has(${panel})`)) return false
    const toWords = (text: string) =>
      text.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
    const bar = element.cloneNode(true) as Element
    bar.querySelector(panel)?.remove()
    const name = (element.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
    return ` ${toWords(name)} `.includes(` ${toWords(bar.textContent)} `)
  })
}

async function isTreeItemLabelledByOwnTrigger(
  page: Page,
  node: AxeNode,
): Promise<boolean> {
  // Frame and shadow targets are nested arrays; leave those for axe to report.
  const [selector, ...rest] = node.target
  if (typeof selector !== 'string' || rest.length > 0) return false
  return page.locator(selector).evaluate((element) => {
    if (element.getAttribute('role') !== 'treeitem') {
      return false
    }
    const labelIds = (element.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter(Boolean)
    const labels = labelIds.map((id) => document.getElementById(id))
    if (
      labels.length === 0 ||
      labels.some((label) => !label || !element.contains(label))
    ) {
      return false
    }
    // Compare text a user sees as this item's label: nested groups belong to
    // the child items, and aria-hidden glyphs such as chevrons are decoration.
    const labelledText = (source: Element, dropGroups: boolean) => {
      const clone = source.cloneNode(true) as Element
      const hidden = dropGroups
        ? '[role="group"], [aria-hidden="true"]'
        : '[aria-hidden="true"]'
      for (const descendant of clone.querySelectorAll(hidden)) {
        descendant.remove()
      }
      return clone.textContent.replace(/\s+/g, ' ').trim()
    }
    const ownText = labelledText(element, true)
    const labelText = labels
      .map((label) => (label ? labelledText(label, false) : ''))
      .join(' ')
      .trim()
    return ownText !== '' && ownText === labelText
  })
}

export interface AxeAnalyzeOptions {
  include?: string | readonly string[]
  exclude?: string | readonly string[]
  exampleId?: string
  mode?: GhostColorMode
}

export interface AxeScanOptions extends AxeAnalyzeOptions {
  /** Color mode applied before scanning themed surfaces. Omit for the example default. */
  mode?: GhostColorMode
}

/**
 * Asserts axe reports no violations on the current page without navigating.
 */
export async function expectNoAxeViolations(
  page: Page,
  options: AxeAnalyzeOptions = {},
): Promise<void> {
  const results = await analyzePage(page, options)
  expect(
    results.violations,
    formatViolationSummary(results.violations, options.exampleId, options.mode),
  ).toEqual([])
}

/**
 * Loads a registered executable example and asserts axe reports no violations.
 * Navigation uses the playground examples host so CI scans match docs previews.
 */
export async function axeScan(
  page: Page,
  playgroundUrl: string,
  exampleId: GhostExampleId,
  options: AxeScanOptions = {},
): Promise<void> {
  await waitForExamplePreview(page, playgroundUrl, exampleId, options.mode)
  const results = await analyzePage(page, options)
  expect(
    results.violations,
    formatViolationSummary(results.violations, exampleId, options.mode),
  ).toEqual([])
}

async function analyzePage(page: Page, options: AxeAnalyzeOptions) {
  let builder = new AxeBuilder({ page })
  for (const selector of normalizeSelectors(options.include)) {
    builder = builder.include(selector)
  }
  for (const selector of normalizeSelectors(options.exclude)) {
    builder = builder.exclude(selector)
  }
  return builder.analyze()
}

function normalizeSelectors(
  value: string | readonly string[] | undefined,
): readonly string[] {
  if (value === undefined) return []
  return typeof value === 'string' ? [value] : value
}

function formatViolationSummary(
  violations: AxeResults['violations'],
  exampleId?: string,
  mode?: GhostColorMode,
): string {
  if (violations.length === 0) {
    return exampleId
      ? `No axe violations for ${exampleId}${mode ? ` (${mode} mode)` : ''}`
      : 'No axe violations'
  }
  const prefix = exampleId
    ? `Axe violations for ${exampleId}${mode ? ` (${mode} mode)` : ''}`
    : 'Axe violations'
  const summary = violations
    .map(
      (violation) =>
        `${violation.id}: ${violation.help} (${String(violation.nodes.length)} node(s))`,
    )
    .join('; ')
  return `${prefix}: ${summary}`
}
