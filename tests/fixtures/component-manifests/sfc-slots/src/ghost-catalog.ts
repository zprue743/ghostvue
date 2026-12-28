export interface CatalogEntry {
  readonly id: string
}

export interface CatalogColumn {
  readonly id: string
}

/** Bindings of the `entry` slot. */
export interface CatalogEntrySlotProps<TEntry extends CatalogEntry> {
  /** The app's own record. */
  entry: TEntry
  selected?: boolean
}

export interface CatalogRegionSlotProps {
  /** Number of entries. */
  count: number
}

interface CatalogRegions {
  start?: () => unknown
  end?: (props: CatalogRegionSlotProps) => unknown
}

export type CatalogRegionName = keyof CatalogRegions

/** Content of one column's cells. */
export type CatalogCellSlots<TColumns extends readonly CatalogColumn[]> = {
  [TColumn in TColumns[number] as TColumn['id']]?: (props: {
    /** The cell's column. */
    column: TColumn
    value: string
  }) => unknown
}

// Not exported from index.ts, so a manifest must not name it.
export interface PrivateFooterProps {
  total: number
}

export type CatalogSlots<
  TEntry extends CatalogEntry,
  TColumns extends readonly CatalogColumn[],
  TRegion extends CatalogRegionName,
> = Omit<CatalogCellSlots<TColumns>, NoInfer<TRegion>> &
  Pick<CatalogRegions, NoInfer<TRegion>> & {
    /** One entry. */
    entry?: (props: CatalogEntrySlotProps<TEntry>) => unknown
    empty?: () => unknown
    footer?: (props: PrivateFooterProps) => unknown
  }

/** `control` belongs to a column with that id until `listed` names a column. */
export type OptInSlots<
  TColumns extends readonly CatalogColumn[],
  TListed extends string,
> = [TListed] extends [never]
  ? CatalogCellSlots<TColumns>
  : Omit<CatalogCellSlots<TColumns>, 'control'> & {
      /** Beside each listed column's label. */
      control?: (props: CatalogRegionSlotProps) => unknown
    }
