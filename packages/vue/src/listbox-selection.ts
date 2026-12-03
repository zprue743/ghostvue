/**
 * Framework-neutral selection math for `GhostListbox`.
 *
 * Every function returns a new array and never mutates its inputs, so a
 * frozen or consumer-owned model is safe. Results keep **selection order**
 * (the Select S2 rule): existing members stay where they are, and newly added
 * values are appended in the order given, which callers pass as rendered
 * option order.
 */

/** Removes repeated values, keeping each first occurrence. */
export function dedupeValues(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const value of values) {
    if (!seen.has(value)) {
      seen.add(value)
      result.push(value)
    }
  }
  return result
}

/** Appends every value of `additions` that is not already selected. */
export function addValues(
  current: readonly string[],
  additions: readonly string[],
): string[] {
  return dedupeValues([...current, ...additions])
}

/** Removes every occurrence of each value in `removals`. */
export function removeValues(
  current: readonly string[],
  removals: readonly string[],
): string[] {
  const removed = new Set(removals)
  return dedupeValues(current.filter((value) => !removed.has(value)))
}

/** Appends `value` when absent, otherwise removes every occurrence. */
export function toggleValue(
  current: readonly string[],
  value: string,
): string[] {
  return current.includes(value)
    ? removeValues(current, [value])
    : addValues(current, [value])
}

/**
 * Enabled values from `from` to `to`, inclusive, in rendered order, in
 * either direction. `ordered` is every mounted option in rendered order
 * (disabled ones included, so a disabled anchor still has a position).
 * Returns `[]` when either end is not in `ordered`.
 */
export function rangeValues(
  ordered: readonly string[],
  from: string,
  to: string,
  isEnabled: (value: string) => boolean,
): string[] {
  const start = ordered.indexOf(from)
  const end = ordered.indexOf(to)
  if (start < 0 || end < 0) {
    return []
  }
  const low = Math.min(start, end)
  const high = Math.max(start, end)
  return ordered.slice(low, high + 1).filter((value) => isEnabled(value))
}

/**
 * `Ctrl+A` / `Cmd+A`: selects every enabled mounted option, or deselects
 * them all when every one is already selected. Members whose option is not
 * mounted (filtered out) are kept either way.
 */
export function toggleAllValues(
  current: readonly string[],
  enabledMounted: readonly string[],
): string[] {
  const selected = new Set(current)
  const allSelected =
    enabledMounted.length > 0 &&
    enabledMounted.every((value) => selected.has(value))
  return allSelected
    ? removeValues(current, enabledMounted)
    : addValues(current, enabledMounted)
}

/** `true` when both arrays hold the same values in the same order. */
export function sameValues(
  a: readonly string[],
  b: readonly string[],
): boolean {
  return a.length === b.length && a.every((value, index) => b[index] === value)
}

/**
 * Focus recovery target after the active option was removed (spec: Focus
 * behavior, Removal). `previous` is the rendered order before the update,
 * `removedIndex` the removed option's index in it, and `ordered` the rendered
 * order after the update. An entry missing from `previous` is new in this
 * update, which is how a keyed replacement at the removed slot is recognized.
 *
 * The rule is anchored on identity rather than on an index, so a removal that
 * also reorders survivors still lands where the user was heading:
 *
 * 1. S is the first entry that followed the removed one in `previous` and is
 *    still in `ordered`. New entries sitting contiguously just before S are
 *    tried first, then S, then the entries after it. Only when all of those
 *    are unavailable does it fall back to the nearest available entry before
 *    them.
 * 2. With no surviving successor, P is the nearest surviving predecessor. New
 *    entries directly after P are tried first, then P and the entries before
 *    it, then the rest after the new block.
 * 3. With neither (nothing from before the update survives), `undefined`: no
 *    option is made active and the entry rule picks the tab stop, which is the
 *    root when no option is enabled.
 *
 * `isAvailable` is evaluated after the DOM update, so removing several
 * options at once is covered. Entries are option records, so a duplicate
 * value that only gains ownership when the removed option leaves is a
 * candidate.
 */
export function findRecoveryTarget<T>(
  previous: readonly T[],
  removedIndex: number,
  ordered: readonly T[],
  isAvailable: (entry: T) => boolean,
): T | undefined {
  const before = new Set(previous)
  const isNew = (index: number): boolean => {
    const entry = ordered[index]
    return entry !== undefined && !before.has(entry)
  }
  const firstAvailable = (from: number, to: number): T | undefined => {
    const step = from <= to ? 1 : -1
    for (let index = from; index !== to; index += step) {
      const entry = ordered[index]
      if (entry !== undefined && isAvailable(entry)) {
        return entry
      }
    }
    return undefined
  }
  for (let index = removedIndex + 1; index < previous.length; index++) {
    const successor = previous[index]
    const found = successor === undefined ? -1 : ordered.indexOf(successor)
    if (found < 0) {
      continue
    }
    let start = found
    while (start > 0 && isNew(start - 1)) {
      start--
    }
    return (
      firstAvailable(start, ordered.length) ?? firstAvailable(start - 1, -1)
    )
  }
  for (let index = removedIndex - 1; index >= 0; index--) {
    const predecessor = previous[index]
    const found = predecessor === undefined ? -1 : ordered.indexOf(predecessor)
    if (found < 0) {
      continue
    }
    let end = found + 1
    while (end < ordered.length && isNew(end)) {
      end++
    }
    return (
      firstAvailable(found + 1, end) ??
      firstAvailable(found, -1) ??
      firstAvailable(end, ordered.length)
    )
  }
  return undefined
}
