import type { GhostEmptyState, GhostEmptyStateProps } from '../src'

import { markUsed } from './mark-used'

const props = {
  as: 'section',
  headingLevel: 2,
} satisfies GhostEmptyStateProps

const componentProps: InstanceType<typeof GhostEmptyState>['$props'] = props

markUsed(componentProps)
