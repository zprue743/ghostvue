import type { GhostCard, GhostCardProps } from '../src'

import { markUsed } from './mark-used'

const props = {
  as: 'article',
  effects: ['spotlight'],
} satisfies GhostCardProps

const componentProps: InstanceType<typeof GhostCard>['$props'] = props

markUsed(componentProps)
