import { computed, type ComputedRef } from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import type { GhostDiffMessages } from './ghost-diff'

/** Headers that only the side-by-side table has. */
type SideMessages = Pick<
  GhostDiffMessages,
  'beforeContentHeader' | 'afterContentHeader'
>

type DiffMessages = Omit<GhostDiffMessages, keyof SideMessages>

const defaultMessages: DiffMessages = {
  label: (title) => (title ? `Changes in ${title}` : 'Changes'),
  summary: (added, removed) =>
    `${String(added)} added, ${String(removed)} removed`,
  noChanges: 'No changed lines',
  skipped: (count) =>
    count === 1 ? '1 unchanged line' : `${String(count)} unchanged lines`,
  lineEndings: (count) =>
    count === 1
      ? '1 line differs only in its line ending.'
      : `${String(count)} lines differ only in their line ending.`,
  added: 'Added',
  removed: 'Removed',
  beforeLineHeader: 'Old line',
  afterLineHeader: 'New line',
  changeHeader: 'Change',
  contentHeader: 'Text',
}

/**
 * Texts of a diff: the defaults, then those of a config provider, then its own.
 * `GhostDiffSideBySide` passes the defaults of its two extra headers, so that a
 * page with only `GhostDiff` does not load them.
 */
export function useDiffMessages(
  own: () => Partial<GhostDiffMessages>,
): ComputedRef<DiffMessages>
export function useDiffMessages(
  own: () => Partial<GhostDiffMessages>,
  sides: SideMessages,
): ComputedRef<GhostDiffMessages>
export function useDiffMessages(
  own: () => Partial<GhostDiffMessages>,
  sides?: SideMessages,
): ComputedRef<DiffMessages> {
  const configMessages = useConfigMessages('diff', own)
  return computed(() => ({
    ...defaultMessages,
    ...sides,
    ...configMessages.value,
  }))
}
