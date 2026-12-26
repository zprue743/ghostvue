import type { GhostTourStep } from '@ghostvue/vue'

/** Steps that a test can send to the page, which a function cannot be. */
type FixtureStep = Omit<GhostTourStep, 'target'> & { target?: string }

export interface TourFixtureState {
  mounted: boolean
  open: boolean
  value: string | undefined
  steps: FixtureStep[]
  /** Selector of what `returnFocus` returns. */
  returnTo: string | undefined
  dialog: boolean
  popover: boolean
  log: string[]
}

declare global {
  interface Window {
    tourFixture: TourFixtureState
  }
}
