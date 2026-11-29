import type { GhostCollapsible, GhostCollapsibleProps } from '../src'

import { markUsed } from './mark-used'

const controlled = {
  open: true,
} satisfies GhostCollapsibleProps

const uncontrolled = {
  defaultOpen: false,
} satisfies GhostCollapsibleProps

const componentProps: InstanceType<typeof GhostCollapsible>['$props'] =
  controlled

markUsed(componentProps)
markUsed(uncontrolled)

// @ts-expect-error open must be boolean when controlled
const rejectedOpenType = { open: 'yes' } satisfies GhostCollapsibleProps

markUsed(rejectedOpenType)
