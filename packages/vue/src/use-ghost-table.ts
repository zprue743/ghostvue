import { computed, toValue, type ComputedRef, type StyleValue } from 'vue'

import type {
  GhostTableHeaderScope,
  UseGhostTableHeaderCellOptions,
  UseGhostTableOptions,
} from './ghost-table'

export type GhostTablePart =
  | 'root'
  | 'scroll-container'
  | 'caption'
  | 'head'
  | 'body'
  | 'foot'
  | 'row'
  | 'header-cell'
  | 'cell'

const partClass: Record<Exclude<GhostTablePart, 'scroll-container'>, string> = {
  root: 'ghost-table',
  caption: 'ghost-table-caption',
  head: 'ghost-table-head',
  body: 'ghost-table-body',
  foot: 'ghost-table-foot',
  row: 'ghost-table-row',
  'header-cell': 'ghost-table-header-cell',
  cell: 'ghost-table-cell',
}

function tablePartProps<
  Part extends Exclude<GhostTablePart, 'root' | 'scroll-container'>,
>(part: Part): ComputedRef<{ class: string; 'data-part': Part }> {
  return computed(() => ({
    class: partClass[part],
    'data-part': part,
  }))
}

/** Preserve consumer `class` and `style` when applying GhostTable part hooks. */
export function mergeGhostTablePartAttrs<
  TRoot extends object,
  TAttrs extends object,
>(attrs: TAttrs, rootProps: TRoot): TAttrs & TRoot {
  const rootRecord = rootProps as Record<string, unknown>
  const attrRecord = attrs as Record<string, unknown>
  const rootClass = rootRecord['class']
  const rootStyle = rootRecord['style']
  const attrClass = attrRecord['class']
  const attrStyle = attrRecord['style']
  const rootRest = { ...rootRecord }
  delete rootRest['class']
  delete rootRest['style']
  const attrRest = { ...attrRecord }
  delete attrRest['class']
  delete attrRest['style']

  const merged: Record<string, unknown> = {
    ...attrRest,
    ...rootRest,
  }

  const classes = [attrClass, rootClass].filter(Boolean)
  if (classes.length > 0) {
    merged['class'] = classes.length === 1 ? classes[0] : classes
  }

  const styles = [attrStyle, rootStyle].filter(Boolean) as StyleValue[]
  if (styles.length > 0) {
    merged['style'] = styles.length === 1 ? styles[0] : styles
  }

  return merged as TAttrs & TRoot
}

export interface GhostTableRootProps {
  class: 'ghost-table'
  'data-part': 'root'
  'data-ghost-table': ''
}

export interface GhostTableScrollContainerProps {
  class: 'ghost-table-scroll-container'
  'data-part': 'scroll-container'
  tabindex: 0
  role: 'region'
  'aria-label'?: string
  'aria-labelledby'?: string
}

/**
 * Root and optional horizontal scroll-container bindings for {@link GhostTable}.
 */
export function useGhostTable(options: UseGhostTableOptions = {}): {
  containHorizontal: ComputedRef<boolean>
  /** Attributes for the table element. */
  tableProps: ComputedRef<GhostTableRootProps>
  /** Attributes for the scrolling element around the table. */
  scrollContainerProps: ComputedRef<GhostTableScrollContainerProps>
} {
  const containHorizontal = computed(() =>
    Boolean(toValue(options.containHorizontal)),
  )

  const tableProps = computed((): GhostTableRootProps => ({
    class: 'ghost-table',
    'data-part': 'root',
    'data-ghost-table': '',
  }))

  const scrollContainerProps = computed((): GhostTableScrollContainerProps => {
    const base: GhostTableScrollContainerProps = {
      class: 'ghost-table-scroll-container',
      'data-part': 'scroll-container',
      tabindex: 0,
      role: 'region',
    }
    const label = toValue(options.scrollLabel)
    const captionId = toValue(options.captionId)
    if (label) {
      base['aria-label'] = label
    } else if (captionId) {
      base['aria-labelledby'] = captionId
    }
    return base
  })

  return { containHorizontal, tableProps, scrollContainerProps }
}

/** Styling hooks for a table `caption` element. */
export function useGhostTableCaption() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('caption'),
  }
}

/** Styling hooks for a table `thead` element. */
export function useGhostTableHead() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('head'),
  }
}

/** Styling hooks for a table `tbody` element. */
export function useGhostTableBody() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('body'),
  }
}

/** Styling hooks for a table `tfoot` element. */
export function useGhostTableFoot() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('foot'),
  }
}

/** Styling hooks for a table `tr` element. */
export function useGhostTableRow() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('row'),
  }
}

export interface GhostTableHeaderCellRootProps {
  class: 'ghost-table-header-cell'
  'data-part': 'header-cell'
  scope?: GhostTableHeaderScope
}

/** Styling hooks and `scope` for a table `th` element. */
export function useGhostTableHeaderCell(
  options: UseGhostTableHeaderCellOptions = {},
): {
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostTableHeaderCellRootProps>
} {
  const rootProps = computed((): GhostTableHeaderCellRootProps => {
    const scope = toValue(options.scope)
    const base: GhostTableHeaderCellRootProps = {
      class: 'ghost-table-header-cell',
      'data-part': 'header-cell',
    }
    if (scope) {
      base.scope = scope
    }
    return base
  })

  return { rootProps }
}

/** Styling hooks for a table `td` element. */
export function useGhostTableCell() {
  return {
    /** Attributes for the root element. */
    rootProps: tablePartProps('cell'),
  }
}
