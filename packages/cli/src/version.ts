/** `MAJOR.MINOR.PATCH` with an optional pre-release and build, nothing else. */
const exactVersion =
  /^(\d+)\.(\d+)\.(\d+)(?:-([\dA-Za-z.-]+))?(?:\+[\dA-Za-z.-]+)?$/

/** One comparator of a range, such as `^3.5`, `>=4.6.0` or `4.x`. */
const comparator =
  /^(\^|~>?|>=|<=|>|<|=)?v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(-[\dA-Za-z.-]+)?(?:\+[\dA-Za-z.-]+)?$/

interface ParsedVersion {
  readonly numbers: readonly [major: number, minor: number, patch: number]
  readonly prerelease: boolean
}

function parseVersion(version: string): ParsedVersion {
  const match = exactVersion.exec(version)
  if (!match) throw new Error(`${JSON.stringify(version)} is not a version`)
  return {
    numbers: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] !== undefined,
  }
}

/** Two pre-releases of one version count as equal; no caller tells them apart. */
function compareVersions(first: string, second: string): number {
  const a = parseVersion(first)
  const b = parseVersion(second)
  return (
    a.numbers[0] - b.numbers[0] ||
    a.numbers[1] - b.numbers[1] ||
    a.numbers[2] - b.numbers[2] ||
    Number(b.prerelease) - Number(a.prerelease)
  )
}

/** The value when it is an exact version, as in an installed package. */
export function readVersion(value: unknown): string | null {
  return typeof value === 'string' && exactVersion.test(value) ? value : null
}

export function isBelow(version: string, minimum: string): boolean {
  return compareVersions(version, minimum) < 0
}

export function majorOf(version: string): number {
  return parseVersion(version).numbers[0]
}

/** A comparator's lowest version; `null` when it sets no lower limit. */
interface LowerBound {
  readonly version: string | null
}

/** `null` when `text` is not a comparator, such as a tag or a URL. */
function lowerBound(text: string): LowerBound | null {
  const match = comparator.exec(text)
  if (!match) return null
  const operator = match[1]
  const prerelease = match[5] ?? ''
  // The numbers before the first wildcard or missing part.
  const numbers: number[] = []
  const parts: (string | undefined)[] = match.slice(2, 5)
  for (const part of parts) {
    if (part === undefined || /^[xX*]$/.test(part)) break
    numbers.push(Number(part))
  }
  if (numbers.length === 0 || operator === '<' || operator === '<=') {
    return { version: null }
  }
  // `>3.5` starts at 3.6.0 and `>3.5.0` at 3.5.1.
  if (operator === '>' && !prerelease) {
    numbers.push((numbers.pop() ?? 0) + 1)
  }
  while (numbers.length < 3) numbers.push(0)
  return { version: `${numbers.join('.')}${prerelease}` }
}

/** Lowest version of one `||` alternative: its highest lower limit. */
function lowestOfAlternative(alternative: string): string | null {
  const comparators = alternative
    .trim()
    // `1.2 - 1.4` means `>=1.2 <=1.4`.
    .replace(/^(\S+)\s+-\s+(\S+)$/, '>=$1 <=$2')
    // `>= 1.2` is one comparator, although it contains a space.
    .replace(/([<>=~^])\s+/g, '$1')
    .split(/\s+/)
  let lowest: string | null = null
  for (const text of comparators) {
    const bound = lowerBound(text)
    if (bound === null) return null
    const { version } = bound
    if (version === null) continue
    if (lowest === null || compareVersions(version, lowest) > 0) {
      lowest = version
    }
  }
  return lowest
}

/**
 * The lowest version that a `package.json` range allows, or `null` when the
 * range names none: a tag, a URL, `catalog:`, `*`, or an upper limit alone.
 */
export function lowestVersion(range: string): string | null {
  const plain = range
    .trim()
    .replace(/^workspace:/, '')
    // An alias such as `npm:nuxt-nightly@^4.7.0`: the range follows the name.
    .replace(/^npm:@?[^@]+@?/, '')
  let lowest: string | null = null
  for (const alternative of plain.split('||')) {
    const version = lowestOfAlternative(alternative)
    if (version === null) return null
    if (lowest === null || compareVersions(version, lowest) < 0) {
      lowest = version
    }
  }
  return lowest
}
