/** @vitest-environment node */

import { getLocalTimeZone } from '@internationalized/date'
import { afterAll, expect, it } from 'vitest'

import { setHostTimeZone } from '../test-fixtures/host-time-zone'

/*
 * Runs the Scheduler model and SSR tests again as on a computer set to the zone
 * of their fixtures. CI runs in UTC, where a test that depends on the host zone
 * can pass and still fail for a contributor in that zone.
 */
const originalTz: unknown = Reflect.get(process.env, 'TZ')
setHostTimeZone('America/Chicago')

it('runs in US Central time', () => {
  expect(getLocalTimeZone()).toBe('America/Chicago')
})

// Dynamic, so the zone is set before these files read it.
await import('./scheduler-model.test')
await import('./scheduler-ssr.test')

afterAll(() => {
  setHostTimeZone(originalTz)
})
