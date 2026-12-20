/**
 * Enforces the component stability policy (GHO-58) against the evidence a
 * manifest already records. See docs/standards/component-stability.md.
 *
 * The check only ever rejects a declared `status`; it never derives one.
 * Stability is a maintainer decision backed by recorded evidence, so a green
 * CI run, a package version, or `automatedKeyboard: passed` must never read as
 * a promotion. Review evidence comes from `accessibility.verification`
 * (GHO-42), resolved through `resolveVerification` so a missing record means
 * every category is `not-reviewed`.
 */
import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { resolveVerification } from './accessibility-verification.js'
import { PLACEHOLDER_DESCRIPTIONS } from './component-manifests.js'

/** Statuses in promotion order. `deprecated` is an exit state, not a level. */
export const COMPONENT_STATUSES = Object.freeze([
  'experimental',
  'beta',
  'stable',
  'deprecated',
])

const PROMOTED_STATUSES = new Set(['beta', 'stable'])

/**
 * Promotion rank for comparing a part with its root. `deprecated` is an exit
 * state, not a level, so it has no rank and never caps a part.
 */
const STATUS_RANK = new Map([
  ['experimental', 0],
  ['beta', 1],
  ['stable', 2],
])

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function list(value) {
  return Array.isArray(value) ? value : []
}

function isPlaceholder(description, placeholder) {
  return (
    typeof description !== 'string' ||
    description.trim().length === 0 ||
    description === placeholder
  )
}

/**
 * Member descriptions still equal to the generated stand-in text. Beta and
 * stable components need human-written prose for every public member, because
 * the manifest is the API documentation docs and agents read.
 */
export function placeholderMembers(manifest) {
  const missing = []
  if (
    isPlaceholder(
      manifest.description,
      PLACEHOLDER_DESCRIPTIONS.component(manifest.name),
    )
  )
    missing.push('description')
  for (const prop of list(manifest.props))
    if (
      isPlaceholder(prop.description, PLACEHOLDER_DESCRIPTIONS.prop(prop.name))
    )
      missing.push(`props.${prop.name}`)
  for (const model of list(manifest.models))
    if (
      isPlaceholder(
        model.description,
        PLACEHOLDER_DESCRIPTIONS.model(model.prop),
      )
    )
      missing.push(`models.${model.prop}`)
  for (const event of list(manifest.events))
    if (
      isPlaceholder(
        event.description,
        PLACEHOLDER_DESCRIPTIONS.event(event.name),
      )
    )
      missing.push(`events.${event.name}`)
  for (const slot of list(manifest.slots)) {
    if (
      isPlaceholder(slot.description, PLACEHOLDER_DESCRIPTIONS.slot(slot.name))
    )
      missing.push(`slots.${slot.name}`)
    for (const slotProp of list(slot.props))
      if (
        isPlaceholder(
          slotProp.description,
          PLACEHOLDER_DESCRIPTIONS.slotProp(slotProp.name),
        )
      )
        missing.push(`slots.${slot.name}.props.${slotProp.name}`)
  }
  for (const member of list(manifest.exposed))
    if (
      isPlaceholder(
        member.description,
        PLACEHOLDER_DESCRIPTIONS.exposed(member.kind, member.name),
      )
    )
      missing.push(`exposed.${member.name}`)
  return missing
}

/** Keys `accessibility.keyboard` declares, in manifest order. */
export function declaredKeys(manifest) {
  return Object.keys(
    isRecord(manifest.accessibility) &&
      isRecord(manifest.accessibility.keyboard)
      ? manifest.accessibility.keyboard
      : {},
  )
}

/** Usage page that pairs with an approved spec (`foo-spec.md` -> `foo.md`). */
export function usagePageForSpec(specPath) {
  return specPath.replace(/-spec\.md$/, '.md')
}

/**
 * Evidence gaps that keep a manifest from declaring `status`, in the order
 * the policy lists them. Each gap names the requirement it fails so reports
 * (`pnpm manifests:readiness`) can group gaps without re-deriving the rules;
 * {@link validateStatusContract} turns the same gaps into violations, so the
 * report and `pnpm manifests` cannot disagree.
 *
 * - `experimental` and `deprecated`: no evidence requirement.
 * - `beta`: approved spec, usage page, at least one example, human-written
 *   descriptions for every public member, and automated keyboard evidence
 *   that passes for every declared key.
 * - `stable`: everything beta needs, plus `passed` manual interaction and
 *   assistive-technology reviews. The schema already requires at least one
 *   dated evidence entry for `passed`.
 *
 * A compound part or themed wrapper passes `family` (from
 * `resolveManifestFamilies` in `component-manifests.js`) and follows its
 * root:
 *
 * - `familyStatus`: it may not declare a status above its root's.
 * - `examples`: a root example that renders it counts as its example.
 * - `automatedKeyboard`: the root's `passed` record covers it when the root
 *   declares every key the part declares. The part's own `failed` record
 *   still blocks.
 *
 * Spec and descriptions stay per manifest: the generator links each family
 * member to the spec that claims it, and a part's page shows its own member
 * descriptions.
 *
 * The desktop screen reader coverage a stable assistive-technology review
 * needs is checked by `stableAssistiveTechnologyGaps` in
 * `accessibility-verification.js`, which `pnpm manifests` runs separately.
 *
 * @param {Record<string, any>} manifest
 * @param {string} status
 * @param {{
 *   docExists: (path: string) => boolean,
 *   family?: import('./component-manifests.js').ManifestFamily,
 * }} options
 * @returns {import('./component-status.js').StatusGap[]}
 */
export function statusGaps(manifest, status, { docExists, family }) {
  if (!PROMOTED_STATUSES.has(status)) return []
  const gaps = []
  const gap = (requirement, level, message) =>
    gaps.push({ requirement, level, message })

  const root = family?.rootManifest
  if (family && root) {
    const rootRank = STATUS_RANK.get(root.status)
    // A part above its root reads as a contradiction to consumers, who adopt
    // the family as one unit. It blocks the first level above the root's.
    if (rootRank !== undefined && STATUS_RANK.get(status) > rootRank)
      gap(
        'familyStatus',
        rootRank === 0 ? 'beta' : 'stable',
        `cannot exceed the status of its root ${family.root} (${family.rootFile} declares "${String(root.status)}")`,
      )
  }

  const spec = isRecord(manifest.spec) ? manifest.spec : undefined
  if (!spec || spec.status !== 'approved') {
    gap(
      'spec',
      'beta',
      'requires an approved component specification (manifest `spec` with status "approved")',
    )
  } else if (!docExists(usagePageForSpec(spec.path))) {
    gap(
      'usagePage',
      'beta',
      `requires the usage page ${usagePageForSpec(spec.path)}`,
    )
  }
  if (
    list(manifest.examples).length === 0 &&
    list(family?.renderingExamples).length === 0
  )
    gap(
      'examples',
      'beta',
      family
        ? `requires at least one executable example in \`examples\` or an example of ${family.root} that renders ${String(manifest.name)}`
        : 'requires at least one executable example in `examples`',
    )
  const placeholders = placeholderMembers(manifest)
  if (placeholders.length > 0)
    gap(
      'descriptions',
      'beta',
      `requires written descriptions; generated placeholder text remains for ${placeholders.join(', ')}`,
    )

  const verification = resolveVerification(manifest)
  const keys = declaredKeys(manifest)
  // `failed` records a known keyboard defect; a component with one cannot be
  // promoted even if it declares no keys, and a root record cannot cover it.
  if (
    verification.automatedKeyboard.status === 'failed' ||
    (keys.length > 0 &&
      verification.automatedKeyboard.status !== 'passed' &&
      !rootKeyboardCovers(root, keys))
  )
    gap(
      'automatedKeyboard',
      'beta',
      `requires accessibility.verification.automatedKeyboard "passed" (found "${verification.automatedKeyboard.status}")${
        family && verification.automatedKeyboard.status !== 'failed'
          ? `, or a passed record on ${family.root} that declares ${keys.join(', ')}`
          : ''
      }`,
    )

  if (status === 'stable') {
    // Manual and AT review are separate categories on purpose: neither is
    // implied by automated results or by the other review.
    for (const [category, label] of [
      ['manual', 'manual interaction'],
      ['assistiveTechnology', 'assistive-technology'],
    ]) {
      if (verification[category].status !== 'passed')
        gap(
          category,
          'stable',
          `requires a passed ${label} review in accessibility.verification.${category} (found "${verification[category].status}")`,
        )
    }
  }
  return gaps
}

/**
 * Whether a root's automated keyboard record covers a part's declared keys:
 * the root's record is `passed` and the root declares every one of them, so
 * the browser tests mapped to those keys ran against the family.
 */
function rootKeyboardCovers(root, keys) {
  if (!root) return false
  if (resolveVerification(root).automatedKeyboard.status !== 'passed')
    return false
  const rootKeys = new Set(declaredKeys(root))
  return keys.every((key) => rootKeys.has(key))
}

/**
 * Policy violations for one manifest's declared `status`; see
 * {@link statusGaps} for the requirements.
 *
 * @param {Record<string, any>} manifest
 * @param {{ file: string, docExists: (path: string) => boolean }} options
 */
export function validateStatusContract(manifest, { file, docExists, family }) {
  const status = manifest.status
  return statusGaps(manifest, status, { docExists, family }).map(
    ({ message }) => `${file}: ${status} ${message}`,
  )
}

/**
 * Status violations for every manifest entry in the repository. `families`
 * maps a manifest file to the root it follows (`resolveManifestFamilies`);
 * a manifest without an entry is checked on its own evidence.
 */
export function validateRepositoryStatus(
  repositoryRoot,
  entries,
  families = new Map(),
) {
  const docExists = (path) => existsSync(join(repositoryRoot, path))
  return entries.flatMap(({ file, manifest }) =>
    validateStatusContract(manifest, {
      file,
      docExists,
      family: families.get(file),
    }),
  )
}
