import type {
  ComputedRef,
  CSSProperties,
  MaybeRef,
  MaybeRefOrGetter,
} from 'vue'

/**
 * How good the measurement is, by the rules of the native `<meter>`. The good
 * part of the range is the one that holds `optimum`.
 */
export type GhostMeterLevel = 'optimum' | 'suboptimum' | 'critical'

/** The resolved measurement. */
export interface GhostMeterContext {
  /** The value as given, so 52 of 50 can be said as such. */
  readonly value: number
  /** Lower end of the range. */
  readonly min: number
  /** Upper end of the range. */
  readonly max: number
  /** Position in the range, clamped to 0 to 100, not rounded. */
  readonly percent: number
  /** `null` when neither `low` nor `high` is set. */
  readonly level: GhostMeterLevel | null
}

export interface GhostMeterProps {
  /**
   * The measurement. The bar and `aria-valuenow` are clamped to the range; the
   * text gets the real number. When it is not a finite number, the meter shows
   * an empty track without a role.
   */
  value: number
  /** Lower end of the range. */
  min?: number
  /** Upper end of the range. Must be above `min`. */
  max?: number
  /** Values below it are in the low part of the range. Omitted, it is `min`. */
  low?: number | undefined
  /** Values above it are in the high part of the range. Omitted, it is `max`. */
  high?: number | undefined
  /**
   * The best value. It only decides which part is the good one. Omitted, it is
   * the middle of the range.
   */
  optimum?: number | undefined
  /**
   * `aria-valuetext`. A string replaces the default, the rounded percentage. A
   * function gets the resolved numbers and the level.
   */
  valueText?: string | ((context: GhostMeterContext) => string) | undefined
}

/** Template ref contract for {@link GhostMeter}. */
export interface GhostMeterExposed {
  /** Root element after mount; null before mount. */
  readonly element: HTMLElement | null
}

/** Options for {@link useGhostMeter}: the props of `GhostMeter`. */
export interface UseGhostMeterOptions {
  value: MaybeRefOrGetter<number>
  min?: MaybeRefOrGetter<number | undefined>
  max?: MaybeRefOrGetter<number | undefined>
  low?: MaybeRefOrGetter<number | undefined>
  high?: MaybeRefOrGetter<number | undefined>
  optimum?: MaybeRefOrGetter<number | undefined>
  /** `aria-valuetext`. A function gets the resolved numbers and the level. */
  valueText?: MaybeRef<GhostMeterProps['valueText']>
}

/** Attributes of the element with `role="meter"`. */
export interface GhostMeterRootProps {
  class: 'ghost-meter'
  'data-part': 'root'
  'data-state': 'unknown' | undefined
  'data-level': GhostMeterLevel | undefined
  role: 'meter' | undefined
  'aria-valuemin': string | undefined
  'aria-valuemax': string | undefined
  'aria-valuenow': string | undefined
  'aria-valuetext': string | undefined
  /** Only present when there is nothing to measure. */
  'aria-hidden'?: 'true'
}

export interface GhostMeterIndicatorProps {
  'data-part': 'indicator'
  style: CSSProperties
}

export interface UseGhostMeterReturn {
  /** Bind to the element that is the meter. It also needs a name. */
  rootProps: ComputedRef<GhostMeterRootProps>
  /** Bind to the fill, inside the root. */
  indicatorProps: ComputedRef<GhostMeterIndicatorProps>
  /** The resolved measurement, or `null` when the input cannot be measured. */
  context: ComputedRef<GhostMeterContext | null>
}
