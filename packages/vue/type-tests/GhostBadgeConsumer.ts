import type { GhostBadge, GhostBadgeProps } from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  class: 'meta',
  id: 'row-status',
  lang: 'en',
  title: 'Open',
  'aria-label': '12 unread',
  onClick: (event: MouseEvent) => {
    event.preventDefault()
  },
} satisfies GhostBadgeProps

const componentProps: InstanceType<typeof GhostBadge>['$props'] = nativeProps

markUsed(componentProps)
