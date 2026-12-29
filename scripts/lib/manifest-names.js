/** Order of names in manifests; the same on every machine and build. */
const MANIFEST_NAME_COLLATOR = new Intl.Collator('en', { sensitivity: 'base' })

export function compareManifestMemberNames(left, right) {
  const primary = MANIFEST_NAME_COLLATOR.compare(left, right)
  if (primary !== 0) return primary
  // sensitivity: 'base' treats 'A' and 'a' as equal; break ties in code-unit order.
  if (left < right) return -1
  if (left > right) return 1
  return 0
}
