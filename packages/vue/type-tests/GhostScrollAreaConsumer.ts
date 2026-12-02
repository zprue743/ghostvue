import type {
  GhostScrollAreaExposed,
  GhostScrollAreaProps,
  GhostScrollAreaScrollToBottomOptions,
  UseGhostScrollAreaOptions,
} from '../src'

import { markUsed } from './mark-used'

const following = {
  stickToBottom: true,
  stuck: false,
  label: 'Build output',
} satisfies GhostScrollAreaProps

const smooth = {
  behavior: 'smooth',
} satisfies GhostScrollAreaScrollToBottomOptions

const composable = {
  stickToBottom: () => true,
  stuck: () => undefined,
  onStuckChange: (stuck: boolean) => {
    markUsed(stuck)
  },
} satisfies UseGhostScrollAreaOptions

function returnToLatest(area: GhostScrollAreaExposed) {
  area.scrollToBottom()
  area.scrollToBottom(smooth)
}

markUsed(following)
markUsed(composable)
markUsed(returnToLatest)

const rejectedBehavior: GhostScrollAreaScrollToBottomOptions = {
  // @ts-expect-error behavior is 'auto' or 'smooth'; following is always instant
  behavior: 'instant',
}

// @ts-expect-error stickToBottom is a boolean
const rejectedStick = { stickToBottom: 'yes' } satisfies GhostScrollAreaProps

markUsed(rejectedBehavior)
markUsed(rejectedStick)
