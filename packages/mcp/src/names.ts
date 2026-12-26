/**
 * Lowercased name without separators or the `Ghost` prefix. `GhostFileUpload`,
 * `file-upload`, and `file upload` share one key, so a lookup does not depend
 * on how the client writes a component's name.
 */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/gu, '')
    .replace(/^ghost/u, '')
}

/** Locale-independent order, so listings are identical on every host. */
export function compareCodeUnits(a: string, b: string): number {
  if (a < b) return -1
  return a > b ? 1 : 0
}

/**
 * Insertions, deletions, substitutions, and swaps of neighboring characters
 * that turn `a` into `b` (optimal string alignment).
 */
export function editDistance(a: string, b: string): number {
  let beforePrevious: number[] = []
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1]
      let cost = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + (same ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, (beforePrevious[j - 2] ?? 0) + 1)
      }
      current.push(cost)
    }
    beforePrevious = previous
    previous = current
  }
  return previous[b.length] ?? 0
}

/** Most suggestions an error carries (compact contract §5). */
const maxSuggestions = 5

/** Shorter text is part of too many names to suggest anything. */
const minPartLength = 3

/**
 * Up to five of `candidates` close to an unknown `name`, best first: the same
 * name, a name that starts with it, one that holds it, a likely typo (one
 * edit in a short name, two in a longer one), and last a name that `name`
 * itself holds, as `GhostSelectBox` holds `GhostSelect`.
 */
export function closestNames(
  name: string,
  candidates: readonly string[],
  { key = nameKey }: { readonly key?: (candidate: string) => string } = {},
): string[] {
  const wanted = key(name)
  if (wanted.length < minPartLength) return []
  const maxEdits = wanted.length > 5 ? 2 : 1

  const rank = (candidate: string): number | undefined => {
    if (candidate === wanted) return 0
    if (candidate.startsWith(wanted)) return 1
    if (candidate.includes(wanted)) return 2
    // The length check also keeps a very long input from being compared.
    if (Math.abs(candidate.length - wanted.length) <= maxEdits) {
      const edits = editDistance(wanted, candidate)
      if (edits <= maxEdits) return 2 + edits
    }
    return candidate.length > minPartLength && wanted.includes(candidate)
      ? 5
      : undefined
  }

  return [...new Set(candidates)]
    .flatMap((candidate) => {
      const candidateKey = key(candidate)
      const position = rank(candidateKey)
      return position === undefined
        ? []
        : [{ candidate, position, length: candidateKey.length }]
    })
    .sort(
      (left, right) =>
        left.position - right.position ||
        // Among names that `name` holds, the longest says most.
        (left.position === 5
          ? right.length - left.length
          : left.length - right.length) ||
        compareCodeUnits(left.candidate, right.candidate),
    )
    .slice(0, maxSuggestions)
    .map(({ candidate }) => candidate)
}
