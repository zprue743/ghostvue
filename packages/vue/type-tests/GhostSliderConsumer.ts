import type { GhostSlider, GhostSliderProps } from '../src'

import { markUsed } from './mark-used'

const nativeProps = {
  'aria-label': 'Budget',
  class: 'filter',
  id: 'budget',
  onFocus() {
    return undefined
  },
} satisfies GhostSliderProps

const componentProps: InstanceType<typeof GhostSlider>['$props'] = nativeProps

markUsed(componentProps)
