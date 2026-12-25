/**
 * Which `--ghost-*` custom properties count as defined, for the Vitest checks
 * that theme recipes (`recipe-tokens.test.ts`) and docs examples
 * (`example-theme-tokens.test.ts`) read only properties that exist. Keeping
 * one definition means both checks agree on what a palette provides. Import it
 * directly (not from `index.ts`, which is Playwright-only).
 */
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const themesSrcDir = resolve(process.cwd(), 'packages/themes/src')
export const tokensCssPath = join(themesSrcDir, 'generated', 'tokens.css')

/**
 * Runtime CSS custom properties set imperatively on elements, or documented
 * consumer-set properties, rather than emitted by the design-token compiler.
 */
export const RUNTIME_GHOST_VARS = new Set([
  '--ghost-pointer-x',
  '--ghost-pointer-y',
  '--ghost-segmented-item-count',
  '--ghost-segmented-selected-index',
  // Set inline on each GhostTreeItem from its depth.
  '--ghost-tree-level',
  // Set inline by GhostSelectContent while its list is open.
  '--ghost-select-available-height',
  '--ghost-select-trigger-width',
  // Set inline by the menu, submenu, combobox and mention contents while open.
  '--ghost-menu-available-height',
  '--ghost-combobox-available-height',
  '--ghost-combobox-input-width',
  // Set inline by a virtualized GhostDataTablePreset on its viewport.
  '--ghost-data-table-header-height',
  '--ghost-data-table-row-height',
  // Set inline by GhostToast during a swipe.
  '--ghost-toast-swipe-x',
  '--ghost-mention-available-height',
  // Consumer-set offset for prose heading targets; read with a `0` fallback.
  '--ghost-prose-scroll-margin',
  // App-owned overlap share and ring color of GhostAvatarGroup, read with
  // fallbacks.
  '--ghost-avatar-group-overlap',
  '--ghost-avatar-group-ring',
  // Set inline by GhostColorSwatch, and the size an app can set on it.
  '--ghost-color-swatch-color',
  '--ghost-color-swatch-size',
  // Set inline by GhostColorPickerPanel for the gradients of its controls.
  '--ghost-color-picker-hue',
  '--ghost-color-picker-color',
  // Set inline on each GhostRating item: how much of its mark is filled.
  '--ghost-rating-fill',
  // Set inline by GhostGantt: day offsets, spans, progress, row counts and
  // connector geometry, plus the app-owned scale and Task column width the
  // Gantt recipe reads with a fallback and never declares.
  '--ghost-gantt-range-days',
  '--ghost-gantt-offset',
  '--ghost-gantt-days',
  '--ghost-gantt-progress',
  '--ghost-gantt-rows',
  '--ghost-gantt-from-day',
  '--ghost-gantt-from-row',
  '--ghost-gantt-to-day',
  '--ghost-gantt-to-row',
  '--ghost-gantt-day-width',
  '--ghost-gantt-row-height',
  '--ghost-gantt-task-width',
  // App-owned print row window the Gantt recipe reads only under
  // `@media print` (start with a `0` fallback; rows unset prints every row).
  '--ghost-gantt-window-start',
  '--ghost-gantt-window-rows',
  // Set inline by GhostScheduler: elapsed-minute offsets and lengths, lanes
  // and the timeline's range, which the scheduler recipe multiplies by the
  // hour size. The recipe declares the hour size as a density default (a
  // drag cancels without one) and reads the app-owned gutter with a 6.5rem
  // fallback, never declaring it.
  '--ghost-scheduler-offset',
  '--ghost-scheduler-length',
  '--ghost-scheduler-lane',
  '--ghost-scheduler-lanes',
  '--ghost-scheduler-range-minutes',
  '--ghost-scheduler-hour-size',
  '--ghost-scheduler-gutter',
  // Set inline by the charts on their readout, and app-owned sizes that the line
  // and bar chart recipes read with a fallback and never declare.
  '--ghost-line-chart-readout-x',
  '--ghost-line-chart-plot-height',
  '--ghost-bar-chart-readout-x',
  '--ghost-bar-chart-plot-height',
  '--ghost-bar-chart-rows',
  // App-owned minimum column width the board recipe reads with a fallback
  // and never declares.
  '--ghost-board-column-min-width',
  // Drag offsets GhostBoard sets inline on the dragged card; the board
  // recipe moves the card with them.
  '--ghost-board-drag-x',
  '--ghost-board-drag-y',
  // App-owned grid track minimum the layout utilities read with a 16rem
  // fallback; they only reset it (to `initial`) on children of a layout.
  '--ghost-layout-min',
  // Consumer sizing property of GhostNavigationShell.
  '--ghost-navigation-shell-rail-size',
  // Input properties the button and inline alert recipes read with a
  // fallback and never declare; the board recipe sets them on the Move to…
  // dialog's Cancel button and alerts, so import order does not matter.
  '--ghost-button-background',
  '--ghost-button-border-color',
  '--ghost-button-foreground',
  '--ghost-button-fill',
  '--ghost-button-shadow',
  '--ghost-inline-alert-background',
  '--ghost-inline-alert-border-color',
  '--ghost-inline-alert-foreground',
])

/** Every `--ghost-*` property the design-token compiler declares. */
export function collectEmittedTokens(): Set<string> {
  const css = readFileSync(tokensCssPath, 'utf8')
  const emitted = new Set<string>()
  for (const match of css.matchAll(/(--ghost-[a-z0-9-]+)\s*:/g)) {
    const token = match[1]
    if (token) {
      emitted.add(token)
    }
  }
  return emitted
}
