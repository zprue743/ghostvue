/**
 * Behavior records in manifests (`host`, `form`, `setup` and `warnings`,
 * schemaVersion 1.3.0).
 *
 * They are written by hand, so each one needs a check against the component.
 * This module holds what the source alone can prove: the diagnostic codes, the
 * provider names and whether a portal is possible. Mounted and browser tests
 * compare the rest with the running component.
 *
 * Contract: docs/architecture/component-manifest.md#behavior
 */
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { readPublicValueExportNames } from './component-registries.js'

/** Handwritten 1.3.0 records of how the component behaves at run time. */
export const BEHAVIOR_FIELDS = ['host', 'form', 'setup', 'warnings']

const HEADLESS_PACKAGE = '@ghostvue/vue'
const PORTAL_MODULE = 'GhostPortal.vue'
const CATALOG_MODULE = 'dev-codes.ts'
const CODE = /GHOST\d{3}/g

const withoutComments = (source) =>
  source
    .replaceAll(/<!--[\s\S]*?-->/g, ' ')
    .replaceAll(/\/\*[\s\S]*?\*\//g, ' ')
    .replaceAll(/^\s*\/\/.*$/gm, ' ')

function readModule(file, source, files) {
  // The catalog names every code, so only its readers count.
  if (file === CATALOG_MODULE) return { codes: new Set(), imports: [] }
  const code = withoutComments(source)
  const imports = [
    ...code.matchAll(
      /^\s*(?:import|export)\b(?!\s+type\b)[^'"]*?from\s+['"]\.\/([^'"]+)['"]/gm,
    ),
  ].flatMap(([, name]) => {
    const match = [name, `${name}.ts`].find((candidate) => files.has(candidate))
    return match ? [match] : []
  })
  return { codes: new Set(code.match(CODE)), imports }
}

/** Codes, public components and import graph of the headless package. */
export async function loadBehaviorSources(repositoryRoot) {
  const directory = join(repositoryRoot, 'packages/vue/src')
  const files = new Set(
    (await readdir(directory)).filter(
      (file) => /\.(?:vue|ts)$/.test(file) && !/\.(?:test|d)\.ts$/.test(file),
    ),
  )
  const [exported, ...sources] = await Promise.all([
    readPublicValueExportNames(repositoryRoot),
    ...[...files].map(async (file) => [
      file,
      await readFile(join(directory, file), 'utf8'),
    ]),
  ])
  const catalog = sources.find(([file]) => file === CATALOG_MODULE)[1]
  return {
    codes: new Set(
      [
        ...catalog
          .slice(0, catalog.indexOf('export const retiredGhostCodes'))
          .matchAll(/^ {2}(GHOST\d{3}): \{/gm),
      ].map(([, code]) => code),
    ),
    exported: exported[HEADLESS_PACKAGE],
    modules: new Map(
      sources.map(([file, source]) => [file, readModule(file, source, files)]),
    ),
  }
}

/** The module and everything it imports, directly or through another one. */
function reachableModules(file, modules) {
  const reached = new Set([file])
  for (const current of reached)
    for (const next of modules.get(current)?.imports ?? []) reached.add(next)
  return reached
}

function validateWarnings(name, warnings, reached, { codes, modules }) {
  const own = `${name}.vue`
  const used = new Set(
    [...reached].flatMap((file) => [...(modules.get(file)?.codes ?? [])]),
  )
  return [
    ...warnings.flatMap((code) => {
      if (!codes.has(code))
        return [`warning ${code} is not an active code in docs/warnings.md`]
      return used.has(code)
        ? []
        : [`warning ${code} is recorded, but no module it imports uses it`]
    }),
    ...[...(modules.get(own)?.codes ?? [])]
      .filter((code) => !warnings.includes(code))
      .map((code) => `${own} uses ${code}, which "warnings" does not list`),
  ]
}

function validateSetup({ providers, portal }, reached, { exported }) {
  const violations = providers
    .flatMap(({ names }) => names)
    .filter((provider) => !exported.has(provider))
    .map(
      (provider) =>
        `provider ${provider} is not exported from ${HEADLESS_PACKAGE}`,
    )
  if ((portal !== 'never') !== reached.has(PORTAL_MODULE)) {
    violations.push(
      `portal "${portal}" is recorded, but the component ${
        portal === 'never' ? 'can render' : 'never imports'
      } GhostPortal`,
    )
  }
  return violations
}

/**
 * Every headless manifest records all four fields. A themed one inherits the
 * fields it leaves out, and those it records follow the same rules.
 */
export function validateBehaviorRecords(entries, sources) {
  return entries.flatMap(({ file, manifest }) => {
    const { name, package: packageName, relations, setup, warnings } = manifest
    const headless = relations?.wraps?.name ?? name
    const reached = reachableModules(`${headless}.vue`, sources.modules)
    return [
      ...(packageName === HEADLESS_PACKAGE
        ? BEHAVIOR_FIELDS.filter((field) => !Object.hasOwn(manifest, field))
        : []
      ).map(
        (field) =>
          `records no "${field}"; see docs/architecture/component-manifest.md#behavior`,
      ),
      ...(warnings
        ? validateWarnings(headless, warnings, reached, sources)
        : []),
      ...(setup ? validateSetup(setup, reached, sources) : []),
    ].map((violation) => `${file}: ${name} ${violation}`)
  })
}
