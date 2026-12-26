function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version))
  return match ? match.slice(1).map(Number) : null
}

/**
 * True when semver `version` is `minimum` or later. Shared by the
 * `pnpm manifests` checks that gate a field on the schemaVersion that
 * introduced it.
 *
 * @param {unknown} version
 * @param {string} minimum
 * @returns {boolean}
 */
export function atLeast(version, minimum) {
  const actual = parseVersion(version)
  const required = parseVersion(minimum)
  if (!actual || !required) return false
  for (let index = 0; index < 3; index += 1) {
    if (actual[index] !== required[index])
      return actual[index] > required[index]
  }
  return true
}
