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
 * Focus recovery target after the active option was removed: the first
 * available entry at or after `position` in `ordered`, else the nearest
 * available one before it, else `undefined` (the root becomes the tab stop).
 * `ordered` is the rendered order after the update, so options inserted in
 * the same update (a replacement at the removed slot) are candidates, and
 * `position` is where the removed option used to sit in it. Removing several
 * options at once is covered because `isAvailable` is evaluated after the
 * DOM update. Entries are option records in the listbox, so a duplicate value
 * that only gains ownership when the removed option leaves is a candidate.
 */
export function findRecoveryTarget<T>(
  ordered: readonly T[],
  position: number,
  isAvailable: (entry: T) => boolean,
): T | undefined {
  for (let index = position; index < ordered.length; index++) {
    const value = ordered[index]
    if (value !== undefined && isAvailable(value)) {
      return value
    }
  }
  for (let index = position - 1; index >= 0; index--) {
    const value = ordered[index]
    if (value !== undefined && isAvailable(value)) {
      return value
    }
  }
  return undefined
}
