import { resetLocalTimeZone } from '@internationalized/date'

/**
 * Changes the time zone this process runs in; pass the saved `process.env.TZ`
 * to go back.
 *
 * `@internationalized/date` caches the local zone on first use and reads the
 * offsets of dates in that zone from the host. An app never changes its zone,
 * but a test that does must drop the cache, or dates in the first zone get the
 * offsets of the new one.
 */
export function setHostTimeZone(zone: unknown): void {
  // Node re-reads TZ when it is assigned; a missing value must be deleted, not
  // set to "undefined".
  if (typeof zone === 'string') Reflect.set(process.env, 'TZ', zone)
  else Reflect.deleteProperty(process.env, 'TZ')
  resetLocalTimeZone()
}
