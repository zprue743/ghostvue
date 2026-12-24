/*
 * Date helpers re-exported from `@internationalized/date` so an app can build
 * the values that GhostCalendar, GhostDatePicker, GhostGantt and
 * GhostScheduler take without installing its own copy. The package keeps
 * `@internationalized/date` external (vite.config.ts), so these are the same
 * functions and classes the components use. That matters for GhostScheduler:
 * `ZonedDateTime#compare` and `toZoned` recognize zoned values with
 * `instanceof`, and a value made by a second copy of the library is treated
 * as a wall-clock time instead of an instant.
 */
export {
  CalendarDate,
  parseDate,
  parseZonedDateTime,
  toZoned,
} from '@internationalized/date'
