import type { GhostCard, GhostCardProps } from '../src'

import { markUsed } from './mark-used'

const props = {
  as: 'article',
  effects: ['spotlight'],
} satisfies GhostCardProps

const componentProps: Parameters<typeof GhostCard>[0] = props

markUsed(componentProps)
