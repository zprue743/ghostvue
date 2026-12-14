/*
 * Types of the named exports in print-preview.vue's plain `<script lang="ts">`
 * block, for TypeScript programs that do not compile SFCs (the root project
 * that type-aware lint uses for tests). vue-tsc resolves the SFC itself and
 * never reads this file.
 *
 * Keep it in step with the SFC: the integration test runs the real
 * functions, so a changed signature fails there at run time.
 */
import type { CalendarDate } from '@ghostvue/themes'
import type { DefineComponent } from 'vue'

export declare const PAPERS: {
  readonly letter: {
    readonly label: 'Letter'
    readonly width: 960
    readonly height: 720
    readonly size: 'letter landscape'
  }
  readonly a4: {
    readonly label: 'A4'
    readonly width: 1026
    readonly height: 697
    readonly size: 'A4 landscape'
  }
}

export type Paper = keyof typeof PAPERS

export declare const MIN_DAY_WIDTH: 6

export interface PrintSheet {
  readonly start: CalendarDate
  readonly finish: CalendarDate
  readonly days: number
}

export interface PageWindow {
  readonly start: number
  readonly rows: number
}

export declare function planSheets(
  start: CalendarDate,
  finish: CalendarDate,
  timelineWidth: number,
  minDayWidth?: number,
): PrintSheet[]

export declare function sheetDayWidth(
  sheets: readonly PrintSheet[],
  timelineWidth: number,
  maxDayWidth: number,
): number

export declare function rowsPerPage(
  pageHeight: number,
  caption: number,
  header: number,
  row: number,
): number

export declare function pageWindows(
  displayRows: number,
  perPage: number,
): (PageWindow | null)[]

declare const component: DefineComponent
export default component
