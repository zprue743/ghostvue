/**
 * Keeps the maturity a reader sees for one component family the same
 * everywhere: the root's manifest, its parts, its themed wrappers, its usage
 * guide and the manual review scripts. See "One label per family" in
 * docs/standards/component-stability.md.
 *
 * `component-status.js` rejects a status the evidence does not support and a
 * part above its root. This module rejects the opposite drift: a part or
 * wrapper left behind after its root moved, and prose that still names an old
 * status. A part that has to stay behind is listed with a reason in
 * {@link MATURITY_EXCEPTIONS_FILE}. Nothing here sets or derives a status.
 */
import { existsSync } from 'node:fs'
import { glob, readFile } from 'node:fs/promises'
import { join, posix } from 'node:path'

import { loadApprovedSpecMetadata } from './component-specs.js'
import { resolveManifestFamilies } from './component-manifests.js'
import {
  usagePageForSpec,
  validateRepositoryStatus,
} from './component-status.js'

/** Parts and themed wrappers that stay behind their root on purpose. */
export const MATURITY_EXCEPTIONS_FILE =
  'packages/vue/registry/maturity-exceptions.json'

/** Manual review scripts name components with their status. */
const REVIEW_SCRIPTS_DIRECTORY = 'docs/contributing/reviews'

/** Promotion order. `deprecated` is an exit state and never "older". */
const STATUS_RANK = new Map([
  ['experimental', 0],
  ['beta', 1],
  ['stable', 2],
])

const STATUS = '(experimental|beta|stable|deprecated)'

/** "`GhostGrid` is still `experimental`". */
const NAMED_CLAIM = new RegExp(
  `\`(Ghost[A-Z][A-Za-z0-9]*)\`\\s+(?:is|stays|remains)\\s+(?:still\\s+)?\`${STATUS}\``,
  'gu',
)
/** "`GhostGrid` (`@ghostvue/vue`, `beta`)". */
const LABELLED_CLAIM = new RegExp(
  `\`(Ghost[A-Z][A-Za-z0-9]*)\`\\s+\\(\`(@ghostvue/[a-z]+)\`,\\s+\`${STATUS}\``,
  'gu',
)
/** "The component is `experimental`". */
const GUIDE_CLAIM = new RegExp(
  `\\b[Tt]he\\s+component\\s+(?:is|stays|remains)\\s+(?:still\\s+)?\`${STATUS}\``,
  'gu',
)
const STATUS_MENTION = new RegExp(`\`${STATUS}\``, 'gu')

const FENCED_CODE = /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[^\n]*$/gmu

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function manifestKey(packageName, name) {
  return `${packageName} ${name}`
}

/** Blanks code fences and keeps the line breaks, so offsets stay valid. */
function withoutFencedCode(markdown) {
  return markdown.replace(FENCED_CODE, (block) => block.replace(/[^\n]/gu, ' '))
}

/**
 * Compares each part and themed wrapper with its root, and each recorded
 * exception with the manifests. An exception that no longer describes a real
 * difference fails, so the list only ever holds current ones.
 *
 * @param {readonly { file: string, manifest: Record<string, any> }[]} entries
 * @param {ReadonlyMap<string, import('./component-manifests.js').ManifestFamily>} families
 * @param {unknown} exceptions
 * @returns {string[]}
 */
export function validateFamilyMaturity(entries, families, exceptions) {
  const violations = []
  const recorded = new Map()
  const list = isRecord(exceptions) ? exceptions.exceptions : undefined
  if (!Array.isArray(list))
    return [`${MATURITY_EXCEPTIONS_FILE}: needs an "exceptions" array`]

  for (const [index, exception] of list.entries()) {
    const label = `${MATURITY_EXCEPTIONS_FILE}: exceptions[${String(index)}]`
    if (
      !isRecord(exception) ||
      typeof exception.package !== 'string' ||
      typeof exception.component !== 'string' ||
      typeof exception.status !== 'string'
    ) {
      violations.push(`${label} needs "package", "component" and "status"`)
      continue
    }
    if (typeof exception.reason !== 'string' || exception.reason.trim() === '')
      violations.push(
        `${label} (${exception.component}) needs a "reason" that says why it differs from its root`,
      )
    const key = manifestKey(exception.package, exception.component)
    if (recorded.has(key))
      violations.push(
        `${label} repeats ${exception.component} (${exception.package})`,
      )
    recorded.set(key, exception)
  }

  const used = new Set()
  for (const { file, manifest } of entries) {
    const family = families.get(file)
    if (!family) continue
    const rootStatus = family.rootManifest.status
    if (manifest.status === rootStatus) continue
    const key = manifestKey(manifest.package, manifest.name)
    if (recorded.get(key)?.status === manifest.status) {
      used.add(key)
      continue
    }
    violations.push(
      `${file}: status "${String(manifest.status)}" differs from its root ${family.root} (${family.rootFile} declares "${String(rootStatus)}"). Give it the root's status once its evidence allows it, or record the reason in ${MATURITY_EXCEPTIONS_FILE}.`,
    )
  }
  for (const [key, exception] of recorded)
    if (!used.has(key))
      violations.push(
        `${MATURITY_EXCEPTIONS_FILE}: ${exception.component} (${exception.package}) is not a part or themed wrapper that declares "${exception.status}" below its root. Remove or update the exception.`,
      )
  return violations
}

/**
 * Statuses a page states that the manifests contradict.
 *
 * - A claim that names a component must match that component's manifest.
 * - On a usage guide, "the component is `x`" must match the root, and any
 *   other mention of a status the root has already passed ("before it leaves
 *   `experimental`") is out of date.
 *
 * Status words count only as inline code, so "the beta milestone" in an
 * example's text does not. Specifications are not read: they record what was
 * decided when they were approved.
 *
 * @param {string} markdown
 * @param {{
 *   file: string,
 *   statusOf: (name: string, packageName: string) => string | undefined,
 *   root?: string,
 * }} options
 * @returns {string[]}
 */
export function validatePageMaturity(markdown, { file, statusOf, root }) {
  const prose = withoutFencedCode(markdown)
  /** @type {{ index: number, message: string }[]} */
  const found = []
  /** Status words a claim already covered, by offset of the closing backtick. */
  const claimed = new Set()

  const claim = (match, name, packageName, stated) => {
    claimed.add(match.index + match[0].length)
    const actual = statusOf(name, packageName)
    if (actual !== undefined && actual !== stated)
      found.push({
        index: match.index,
        message: `says ${name} is \`${stated}\`, but its ${packageName} manifest declares "${actual}"`,
      })
  }
  for (const match of prose.matchAll(NAMED_CLAIM))
    claim(match, match[1], '@ghostvue/vue', match[2])
  for (const match of prose.matchAll(LABELLED_CLAIM))
    claim(match, match[1], match[2], match[3])

  const rootStatus = root ? statusOf(root, '@ghostvue/vue') : undefined
  if (root && rootStatus !== undefined) {
    for (const match of prose.matchAll(GUIDE_CLAIM))
      claim(match, root, '@ghostvue/vue', match[1])
    const rootRank = STATUS_RANK.get(rootStatus)
    for (const match of prose.matchAll(STATUS_MENTION)) {
      if (claimed.has(match.index + match[0].length)) continue
      const rank = STATUS_RANK.get(match[1])
      if (rank !== undefined && rootRank !== undefined && rank < rootRank)
        found.push({
          index: match.index,
          message: `still mentions \`${match[1]}\`, but ${root} is "${rootStatus}"`,
        })
    }
  }

  return found
    .sort((a, b) => a.index - b.index)
    .map(({ index, message }) => {
      const line = prose.slice(0, index).split('\n').length
      return `${file}:${String(line)} ${message}`
    })
}

async function validateRepositoryPages(repositoryRoot, entries) {
  const statuses = new Map(
    entries.map(({ manifest }) => [
      manifestKey(manifest.package, manifest.name),
      manifest.status,
    ]),
  )
  const statusOf = (name, packageName) =>
    statuses.get(manifestKey(packageName, name))

  /** Page path to the root it documents; review scripts have none. */
  const pages = new Map()
  for (const spec of (await loadApprovedSpecMetadata(repositoryRoot)).values())
    if (spec.component) pages.set(usagePageForSpec(spec.path), spec.component)
  for await (const file of glob('*.md', {
    cwd: join(repositoryRoot, REVIEW_SCRIPTS_DIRECTORY),
  }))
    pages.set(posix.join(REVIEW_SCRIPTS_DIRECTORY, file), undefined)

  const violations = []
  for (const [file, root] of [...pages].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const path = join(repositoryRoot, file)
    // A missing usage page is reported by the evidence check.
    if (!existsSync(path)) continue
    violations.push(
      ...validatePageMaturity(await readFile(path, 'utf8'), {
        file,
        statusOf,
        root,
      }),
    )
  }
  return violations
}

async function readExceptions(repositoryRoot) {
  const path = join(repositoryRoot, MATURITY_EXCEPTIONS_FILE)
  if (!existsSync(path)) return { exceptions: [] }
  return JSON.parse(await readFile(path, 'utf8'))
}

/**
 * Every maturity rule for a repository: the evidence each declared status
 * needs, one label per family, and pages that state a status.
 *
 * @param {string} repositoryRoot
 * @param {readonly { file: string, manifest: Record<string, any> }[]} entries
 * @returns {Promise<string[]>}
 */
export async function validateRepositoryMaturity(repositoryRoot, entries) {
  const families = await resolveManifestFamilies(repositoryRoot, entries)
  return [
    ...validateRepositoryStatus(repositoryRoot, entries, families),
    ...validateFamilyMaturity(
      entries,
      families,
      await readExceptions(repositoryRoot),
    ),
    ...(await validateRepositoryPages(repositoryRoot, entries)),
  ]
}
