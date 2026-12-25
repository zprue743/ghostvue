/**
 * Component families in manifests (`relations`, schemaVersion 1.3.0).
 *
 * A family is one component specification: `docs/components/<family>-spec.md`
 * already lists its components and names the root, so the generator derives
 * `relations` from it and nobody keeps a second list. The validator reads the
 * written manifests again, because a handwritten or merged file can disagree
 * with the specification it came from.
 *
 * Contract: docs/architecture/component-manifest.md#family-and-relationships
 */
import { glob, readFile } from 'node:fs/promises'
import { basename, join, posix } from 'node:path'

import { atLeast } from './accessibility-verification.js'
import { extractFrontmatter } from './component-specs.js'

/** First schemaVersion with `relations` and the other 1.3.0 fields. */
export const RELATIONS_SCHEMA_VERSION = '1.3.0'

const HEADLESS_PACKAGE = '@ghostvue/vue'
const SPEC_SUFFIX = '-spec.md'

const FIELDS = [
  'relations',
  'typeParameters',
  'dynamicSlots',
  'host',
  'form',
  'setup',
  'warnings',
]
const SLOT_FIELDS = ['receivesBindings', 'bindingType', 'enabledBy']

/**
 * Every component specification, approved or not. A draft one counts as a
 * family, so a new component is not reported as belonging nowhere, but
 * {@link deriveRelations} records nothing from it.
 */
export async function loadSpecFamilies(repositoryRoot) {
  const specsDir = join(repositoryRoot, 'docs/components')
  const files = []
  for await (const file of glob(`*${SPEC_SUFFIX}`, { cwd: specsDir })) {
    files.push(basename(file))
  }
  const families = []
  for (const file of files.sort()) {
    const parsed = extractFrontmatter(
      await readFile(join(specsDir, file), 'utf8'),
    )
    if (!parsed) continue
    const { component, components, specStatus, approval } = parsed.frontmatter
    if (typeof component !== 'string' || !Array.isArray(components)) continue
    families.push({
      family: file.slice(0, -SPEC_SUFFIX.length),
      path: posix.join('docs/components', file),
      root: component,
      components,
      // Same rule as loadApprovedSpecMetadata: approval without evidence is
      // not an approval.
      approved: specStatus === 'approved' && Boolean(approval?.evidence),
    })
  }
  return families
}

/**
 * The `relations` record of one manifest, or `undefined` while no approved
 * specification lists the component. Members keep the specification's order
 * and leave out components the package does not export.
 */
export function deriveRelations(
  { name, package: packageName },
  families,
  exported,
) {
  const owner = families.find(
    ({ approved, components }) => approved && components.includes(name),
  )
  if (!owner) return undefined
  const { family, root } = owner
  if (packageName !== HEADLESS_PACKAGE) {
    return { family, root, wraps: { name, package: HEADLESS_PACKAGE } }
  }
  const members =
    name === root
      ? owner.components.filter(
          (member) => member !== root && exported[HEADLESS_PACKAGE].has(member),
        )
      : []
  return { family, root, ...(members.length > 0 ? { members } : {}) }
}

/**
 * Cross-file rules the JSON Schema cannot express: every name resolves, a
 * component has one family, and a root and its members agree.
 */
export function validateManifestRelations(entries, { families, exported }) {
  const violations = []
  const headless = new Map(
    entries
      .filter(({ manifest }) => manifest.package === HEADLESS_PACKAGE)
      .map((entry) => [entry.manifest.name, entry]),
  )
  const isExported = (name) => exported[HEADLESS_PACKAGE].has(name)

  for (const { file, manifest } of entries) {
    const { name, relations } = manifest
    const owners = families.filter(({ components }) =>
      components.includes(name),
    )
    if (owners.length === 0) {
      violations.push(
        `${file}: ${name} is in no component specification, so it has no family. List it in docs/components/*${SPEC_SUFFIX}`,
      )
    } else if (owners.length > 1) {
      violations.push(
        `${file}: ${name} is in two families: ${owners.map(({ family }) => family).join(', ')}`,
      )
    }
    if (!relations) {
      if (owners.some(({ approved }) => approved)) {
        violations.push(
          `${file}: relations is missing. Run pnpm manifests:write`,
        )
      }
      continue
    }

    if (manifest.package !== HEADLESS_PACKAGE) {
      const target = relations.wraps?.name
      if (!headless.has(target) || !isExported(target)) {
        violations.push(
          `${file}: ${name} wraps ${target}, which ${HEADLESS_PACKAGE} does not export with a manifest`,
        )
      }
      continue
    }

    for (const member of relations.members ?? []) {
      const memberRoot = headless.get(member)?.manifest.relations?.root
      if (!headless.has(member)) {
        violations.push(
          `${file}: member ${member} has no ${HEADLESS_PACKAGE} manifest`,
        )
      } else if (!isExported(member)) {
        violations.push(
          `${file}: member ${member} is not exported from ${HEADLESS_PACKAGE}`,
        )
      } else if (memberRoot !== name) {
        violations.push(
          `${file}: member ${member} names the root ${String(memberRoot)}, not ${name}`,
        )
      }
    }

    // The other direction: a part points at a root that has forgotten it. A
    // part that names itself as root is reported by its root above.
    if (relations.root !== name && isExported(name)) {
      const listed = headless.get(relations.root)?.manifest.relations?.members
      if (!listed?.includes(name)) {
        violations.push(
          `${file}: ${relations.root} does not list it as a member`,
        )
      }
    }
  }
  return violations
}

/** The schema accepts the fields at any version; readers rely on this rule. */
export function validateAdditiveFields(entries) {
  return entries.flatMap(({ file, manifest }) => {
    if (atLeast(manifest.schemaVersion, RELATIONS_SCHEMA_VERSION)) return []
    const slots = Array.isArray(manifest.slots) ? manifest.slots : []
    return [
      ...FIELDS.filter((field) => Object.hasOwn(manifest, field)),
      ...SLOT_FIELDS.filter((field) =>
        slots.some((slot) => Object.hasOwn(slot, field)),
      ).map((field) => `slots[].${field}`),
    ].map(
      (field) =>
        `${file}: ${field} needs schemaVersion ${RELATIONS_SCHEMA_VERSION} or later (found ${String(manifest.schemaVersion)})`,
    )
  })
}
