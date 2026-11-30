import type {
  DataTableSortAnnouncementEntry,
  DataTableSortDescriptionContext,
} from './ghost-data-table'

/*
 * Default multi-sort strings for the renderers and the root's
 * `sortAnnouncement` slot binding. A module of its own, so the renderless
 * root does not pull in the shared rendering model. Internal: not exported
 * from the package entry.
 */

const directionWord = (direction: 'asc' | 'desc'): string =>
  direction === 'asc' ? 'ascending' : 'descending'

/** Default `sortDescriptionLabel`: "Sorted ascending, priority 1 of 2". */
export function defaultSortDescriptionLabel({
  direction,
  priority,
  total,
}: DataTableSortDescriptionContext): string {
  return `Sorted ${directionWord(direction)}, priority ${String(priority)} of ${String(total)}`
}

/**
 * Default `sortAnnouncementLabel`: "Sorting cleared." or
 * "Sorted by Customer ascending (1), then Amount descending (2)."
 */
export function defaultSortAnnouncementLabel(
  entries: readonly DataTableSortAnnouncementEntry[],
): string {
  if (entries.length === 0) return 'Sorting cleared.'
  const parts = entries.map(
    (entry) =>
      `${entry.label} ${directionWord(entry.direction)} (${String(entry.priority)})`,
  )
  return `Sorted by ${parts.join(', then ')}.`
}
