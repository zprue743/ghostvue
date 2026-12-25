import { bench, describe } from 'vitest'

import { layoutSchedule } from '../../packages/vue/src/scheduler-model'
import {
  performanceEvents,
  performanceRange,
  sameResource,
} from '../../packages/vue/test-fixtures/scheduler'

/*
 * GhostScheduler layout at the representative scale
 * (docs/components/scheduler-spec.md, "Performance"): 600 events in clusters
 * of 6 over 7 days with a clock change, with and without `countsAsOverlap`.
 *
 * Not part of `pnpm verify` or CI: timings are machine-dependent, so run
 * `pnpm bench:scheduler` to compare a change against `master` on one host.
 */

const events = performanceEvents()

describe('GhostScheduler model', () => {
  bench('lay out 600 events', () => {
    layoutSchedule(events, performanceRange, 'America/Chicago')
  })

  bench('lay out 600 events with an overlap predicate', () => {
    layoutSchedule(events, performanceRange, 'America/Chicago', sameResource)
  })
})
