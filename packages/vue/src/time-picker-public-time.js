/*
 * Re-exported so an app can build the values of GhostTimePicker without its
 * own copy of `@internationalized/date`. The picker recognizes a value with
 * `instanceof`, which a second copy of the class would fail.
 */
export { parseTime, Time } from '@internationalized/date';
