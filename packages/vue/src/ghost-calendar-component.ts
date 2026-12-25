import GhostCalendarSfc from './GhostCalendar.vue'
import type { GhostCalendarSelectionMode } from './ghost-calendar'

/*
 * `h(GhostCalendar<'range'>, …)` picks `Mode` directly instead of inferring it
 * from `selectionMode`. Without that prop the calendar runs in single mode and
 * emits one date to a range or array handler, so that instantiation must pass
 * it. Other type arguments add no requirement. Mirrors the themed
 * GhostCalendar.
 */
type ExplicitCalendarArgProps<Mode extends GhostCalendarSelectionMode> = [
  Mode,
] extends ['range' | 'multiple']
  ? { selectionMode: Mode }
  : unknown

type Sfc<Mode extends GhostCalendarSelectionMode> =
  typeof GhostCalendarSfc<Mode>

type Tail<T extends unknown[]> = T extends [unknown?, ...infer Rest]
  ? Rest
  : never

/**
 * Headless calendar: the `GhostCalendar.vue` SFC itself, re-typed so that
 * `h(GhostCalendar<'range'>, …)` and `h(GhostCalendar<'multiple'>, …)` must
 * also pass `selectionMode`, the prop that makes the calendar emit that shape.
 * Templates and `h(GhostCalendar, …)` without a type argument are unchanged.
 */
// Type-only re-export of the SFC, kept apart from `ghost-calendar.ts` because
// the SFC imports that module. See `ghost-select-component.ts`.
export const GhostCalendar = GhostCalendarSfc as <
  Mode extends GhostCalendarSelectionMode = 'single',
>(
  // eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents -- type-aware lint cannot resolve .vue modules, so it sees these props as `any`; vue-tsc checks the real type.
  props: Parameters<Sfc<Mode>>[0] & ExplicitCalendarArgProps<Mode>,
  ...rest: Tail<Parameters<Sfc<Mode>>>
) => ReturnType<Sfc<Mode>>
