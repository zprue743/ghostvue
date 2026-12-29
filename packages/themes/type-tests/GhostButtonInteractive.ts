import type { GhostButton } from '../src/components'

type Props = InstanceType<typeof GhostButton>['$props']

// Themed GhostButton opts into Spotlight only.
export const spotlight: Props = { interactive: 'spotlight' }
// @ts-expect-error -- The button renders none of the other effect layers.
export const tilting: Props = { interactive: 'tilt' }
