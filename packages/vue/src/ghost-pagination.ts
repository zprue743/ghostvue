import type { HTMLAttributes, MaybeRefOrGetter } from 'vue'

import type { GhostPaginationRangeEntry } from './get-pagination-range'

/** Built-in names of a {@link GhostPagination}. */
export interface GhostPaginationMessages {
  /**
   * Accessible name of the navigation landmark.
   * @default 'Pagination'
   */
  label: string
  /**
   * Accessible name of the button to the first page.
   * @default 'First page'
   */
  first: string
  /**
   * Accessible name of the button to the previous page.
   * @default 'Previous page'
   */
  previous: string
  /**
   * Accessible name of the button to the next page.
   * @default 'Next page'
   */
  next: string
  /**
   * Accessible name of the button to the last page.
   * @default 'Last page'
   */
  last: string
  /**
   * Accessible name of a numbered button.
   * @default (page) => `Page ${page}`
   */
  page: (page: number) => string
  /**
   * Accessible name of a gap between numbers.
   * @default 'More pages'
   */
  ellipsis: string
}

/**
 * Unstyled {@link GhostPagination} props. `@vue-ignore` keeps native attributes as
 * fallthrough at runtime while typing the full nav contract for consumers.
 */
export interface GhostPaginationProps extends /* @vue-ignore */ HTMLAttributes {
  /**
   * Controlled current page (1-based). Omit for uncontrolled mode.
   */
  modelValue?: number | undefined

  /** Initial page when {@link modelValue} is omitted. @default 1 */
  defaultPage?: number

  /** Total pages. Values below `1` are treated as `1`. */
  pageCount: number

  /** Pages adjacent to the current page. @default 1 */
  siblingCount?: number

  /** Pages always visible at the start and end. @default 1 */
  boundaryCount?: number

  /** Render first and last controls. @default true */
  showEdges?: boolean

  /** Disable every control. @default false */
  disabled?: boolean

  /**
   * Built-in names. Members you leave out come from the nearest
   * `GhostConfigProvider`, then keep their defaults.
   */
  messages?: Partial<GhostPaginationMessages> | undefined

  /** Accessible name for the navigation landmark. Wins over `messages.label`. */
  ariaLabel?: string | undefined

  /** Accessible name formatter for numbered pages. Wins over `messages.page`. */
  getPageLabel?: ((page: number) => string) | undefined

  /**
   * Address of a page. When set, every control is a link instead of a button,
   * and following one navigates without emitting `update:modelValue`: bind
   * `modelValue` to the page in the address.
   */
  getPageHref?: ((page: number) => string) | undefined

  /** Accessible name for the previous control. Wins over `messages.previous`. */
  previousLabel?: string | undefined

  /** Accessible name for the next control. Wins over `messages.next`. */
  nextLabel?: string | undefined

  /** Accessible name for the first control. Wins over `messages.first`. */
  firstLabel?: string | undefined

  /** Accessible name for the last control. Wins over `messages.last`. */
  lastLabel?: string | undefined

  /** Accessible name for ellipsis list items. Wins over `messages.ellipsis`. */
  ellipsisLabel?: string | undefined
}

/** Options for {@link useGhostPagination}. */
export interface UseGhostPaginationOptions {
  modelValue?: MaybeRefOrGetter<number | undefined>
  defaultPage?: MaybeRefOrGetter<number | undefined>
  pageCount: MaybeRefOrGetter<number>
  siblingCount?: MaybeRefOrGetter<number | undefined>
  boundaryCount?: MaybeRefOrGetter<number | undefined>
  showEdges?: MaybeRefOrGetter<boolean | undefined>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  ariaLabel?: MaybeRefOrGetter<string | undefined>
  getPageLabel?: MaybeRefOrGetter<((page: number) => string) | undefined>
  previousLabel?: MaybeRefOrGetter<string | undefined>
  nextLabel?: MaybeRefOrGetter<string | undefined>
  firstLabel?: MaybeRefOrGetter<string | undefined>
  lastLabel?: MaybeRefOrGetter<string | undefined>
  ellipsisLabel?: MaybeRefOrGetter<string | undefined>
  /** Called with the new value. */
  onChange?: (page: number) => void
}

export interface GhostPaginationRootProps {
  class: 'ghost-pagination'
  'data-ghost-pagination': ''
  'data-part': 'root'
  'data-state': 'disabled' | undefined
  'aria-label': string
}

export interface GhostPaginationListProps {
  'data-part': 'list'
  class: 'ghost-pagination__list'
  role: 'list'
}

export interface GhostPaginationControlProps {
  type: 'button'
  disabled: true | undefined
  'aria-disabled': 'true' | undefined
  'data-disabled': '' | undefined
  'aria-label': string
  'aria-current': 'page' | undefined
  'data-part': 'first' | 'previous' | 'next' | 'last' | 'page'
  onClick: (event: MouseEvent) => void
}

export interface GhostPaginationEllipsisMarkerProps {
  role: 'img'
  'aria-label': string
  'data-part': 'ellipsis'
}

export interface GhostPaginationExposed {
  readonly element: HTMLElement | null
  focus(options?: FocusOptions): void
  blur(): void
}

export type { GhostPaginationRangeEntry }
