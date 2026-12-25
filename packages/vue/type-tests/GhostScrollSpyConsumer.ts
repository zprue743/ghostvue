import type {
  GhostScrollSpyActivateDetail,
  GhostScrollSpyBeforeFirst,
  GhostScrollSpyExposed,
  GhostScrollSpyProps,
  UseGhostScrollSpyOptions,
} from '../src'

import { markUsed } from './mark-used'

const pageOutline = {
  label: 'On this page',
  modelValue: undefined,
  beforeFirst: 'none',
  probeOffset: 0.4,
  historyMode: 'replace',
} satisfies GhostScrollSpyProps

const beforeFirstValues = [
  'first',
  'none',
] as const satisfies readonly GhostScrollSpyBeforeFirst[]

const composable = {
  modelValue: () => undefined,
  beforeFirst: () => 'none' as const,
  onValueChange: (id: string | undefined) => {
    markUsed(id)
  },
  onActivate: (detail: GhostScrollSpyActivateDetail) => {
    detail.event.preventDefault()
    markUsed(detail.id)
  },
} satisfies UseGhostScrollSpyOptions

function jumpTo(spy: GhostScrollSpyExposed) {
  const active: string | undefined = spy.activeId
  spy.scrollTo('billing', { behavior: 'instant', focus: true })
  markUsed(active)
}

markUsed(pageOutline)
markUsed(beforeFirstValues)
markUsed(composable)
markUsed(jumpTo)

const rejectedBeforeFirst: GhostScrollSpyProps = {
  // @ts-expect-error beforeFirst is 'first' or 'none'
  beforeFirst: 'last',
}

// @ts-expect-error the active section is an id, not an index
const rejectedModel = { modelValue: 0 } satisfies GhostScrollSpyProps

markUsed(rejectedBeforeFirst)
markUsed(rejectedModel)
