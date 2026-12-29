type Edge = 'top' | 'bottom'

/** Not exported by the entry, like `GhostSplitterSide`. */
export type GhostPanelSide = Edge | 'start' | 'end'

enum Density {
  Compact = 'compact',
  Roomy = 'roomy',
}

type Nested = 'all' | Nested[]

export type GhostPanelLength = number | 'fit' | `${number}px`

export interface GhostPanelProps<Mode extends 'single' | 'many'> {
  /** Side the panel is on. */
  side?: GhostPanelSide
  /** Heading level. */
  level?: 10 | 2 | 3
  /** Sort order, or `null` for none. */
  sort?: 'desc' | 'asc' | false | null
  /** Inferred. */
  mode?: Mode
  /** Closed or not. */
  open?: boolean | null
  /** Any tag. */
  as?: 'div' | (string & {})
  /** Width of the panel. */
  width?: GhostPanelLength
  /** A list that can hold itself. */
  opened?: Nested
  /** Space between rows. */
  density?: Density
  /** Sides that can resize. */
  resizable?: GhostPanelSide[]
}
