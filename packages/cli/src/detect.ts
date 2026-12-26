import { realpath } from 'node:fs/promises'
import { join } from 'node:path'

import {
  firstFile,
  foldersUpwards,
  InvalidJsonError,
  isFile,
  isJsonObject,
  readJsonObject,
  type JsonObject,
} from './files.js'
import { isBelow, lowestVersion, majorOf, readVersion } from './version.js'
import {
  isWorkspaceRoot,
  workspaceFolders,
  workspacePatterns,
} from './workspace.js'

/** Lowest versions that `@ghostvue/vue` and `@ghostvue/nuxt` accept. */
export const minimumVue = '3.5.30'
export const minimumNuxt = '4.6.0'

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun'

export type UnsupportedReason =
  /** No `package.json` in the folder or above it. */
  | 'no-project'
  | 'invalid-package-json'
  /** A workspace root: one of its folders has to be chosen. */
  | 'several-candidates'
  /** Neither Vite with Vue nor Nuxt. */
  | 'no-supported-framework'
  | 'vue-too-old'
  | 'nuxt-too-old'
  /** Not installed, and the range in `package.json` names no version. */
  | 'unknown-version'

/**
 * What `ghostvue detect --json` prints. A new field may come in a minor
 * release; a removed or changed one raises `schemaVersion`.
 */
export interface DetectResult {
  schemaVersion: 1
  /** Absolute path of the folder that holds `package.json`. */
  root: string | null
  supported: boolean
  /** `null` when the project is supported. */
  reason: UnsupportedReason | null
  /** Absolute paths, for `several-candidates` only. */
  candidates: string[]
  framework: { name: 'vite' | 'nuxt'; version: string | null } | null
  vue: string | null
  /** `major` is `null` for any Tailwind version other than 3 and 4. */
  tailwind: { version: string | null; major: 3 | 4 | null } | null
  /** Versions of the installed `@ghostvue/*` packages the project lists. */
  ghostvue: Record<string, string>
  packageManager: PackageManager | null
  /** Whether both the framework and Vue are installed. */
  installed: boolean
}

/** What the text output adds to {@link DetectResult}. */
export interface DetectDetails {
  /** File name of the framework's configuration. */
  readonly frameworkConfig: string | null
  /** Package that connects Tailwind to the build. */
  readonly tailwindIntegration: string | null
  /** File that named the package manager. */
  readonly packageManagerSource: string | null
  /** Packages whose version is the lowest one their range allows. */
  readonly notInstalled: ReadonlySet<string>
  /** Packages without a version, with their range in `package.json`. */
  readonly unknown: readonly { name: string; range: string }[]
}

export interface Detection {
  readonly result: DetectResult
  readonly details: DetectDetails
}

const configExtensions = ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs']

const lockFiles: readonly (readonly [string, PackageManager])[] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['package-lock.json', 'npm'],
  ['npm-shrinkwrap.json', 'npm'],
  ['yarn.lock', 'yarn'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
]

const tailwindIntegrations = [
  '@tailwindcss/vite',
  '@tailwindcss/postcss',
  '@nuxtjs/tailwindcss',
]

/** Every range the project lists for itself, by package name. */
function listedRanges(manifest: JsonObject): Map<string, string> {
  const ranges = new Map<string, string>()
  for (const group of [
    'optionalDependencies',
    'devDependencies',
    'dependencies',
  ]) {
    const entries = manifest[group]
    if (!isJsonObject(entries)) continue
    for (const [name, range] of Object.entries(entries)) {
      if (typeof range === 'string') ranges.set(name, range)
    }
  }
  return ranges
}

function frameworkOf(
  ranges: ReadonlyMap<string, string>,
): 'nuxt' | 'vite' | null {
  // Nuxt contains Vite, so a project that lists both is a Nuxt project.
  if (ranges.has('nuxt')) return 'nuxt'
  return ranges.has('vite') && ranges.has('vue') ? 'vite' : null
}

interface InstalledPackage {
  readonly folder: string
  readonly version: string
}

/** Finds a package as Node does: the nearest `node_modules` upwards. */
async function findInstalled(
  from: string,
  name: string,
): Promise<InstalledPackage | null> {
  for (const parent of foldersUpwards(from)) {
    const folder = join(parent, 'node_modules', name)
    const file = join(folder, 'package.json')
    if (!(await isFile(file))) continue
    try {
      const version = readVersion((await readJsonObject(file))['version'])
      return version === null ? null : { folder, version }
    } catch (error) {
      // An interrupted install. The range in `package.json` still counts.
      if (error instanceof InvalidJsonError) return null
      throw error
    }
  }
  return null
}

async function readPackageManager(
  folder: string,
  manifest: JsonObject | null,
): Promise<{ name: PackageManager | null; source: string | null } | null> {
  const present: [string, PackageManager][] = []
  for (const [file, name] of lockFiles) {
    if (await isFile(join(folder, file))) present.push([file, name])
  }
  const field = manifest?.['packageManager']
  const named =
    typeof field === 'string'
      ? /^(npm|pnpm|yarn|bun)@/.exec(field)?.[1]
      : undefined
  if (named !== undefined) {
    const name = named as PackageManager
    const lockFile = present.find(([, manager]) => manager === name)
    return { name, source: lockFile?.[0] ?? 'package.json' }
  }
  const [first] = present
  if (!first) return null
  // Lock files of two managers: one is left over, and nothing says which.
  return present.every(([, name]) => name === first[1])
    ? { name: first[1], source: first[0] }
    : { name: null, source: null }
}

async function readManifestOrNull(folder: string): Promise<JsonObject | null> {
  const file = join(folder, 'package.json')
  if (!(await isFile(file))) return null
  try {
    return await readJsonObject(file)
  } catch (error) {
    if (error instanceof InvalidJsonError) return null
    throw error
  }
}

/**
 * Looks in the project, then in the workspace roots above it, where the lock
 * file of a workspace is. Any other lock file above belongs to something else.
 */
async function detectPackageManager(
  root: string,
  manifest: JsonObject,
): Promise<{ name: PackageManager | null; source: string | null }> {
  for (const folder of foldersUpwards(root)) {
    const own = folder === root
    const current = own ? manifest : await readManifestOrNull(folder)
    if (!own && !(await isWorkspaceRoot(folder, current ?? {}))) continue
    const found = await readPackageManager(folder, current)
    if (found) return found
  }
  return { name: null, source: null }
}

/** Workspace folders that are a Vite with Vue or a Nuxt application. */
async function findCandidates(
  root: string,
  manifest: JsonObject,
): Promise<string[]> {
  const candidates: string[] = []
  const folders = await workspaceFolders(
    root,
    workspacePatterns(manifest) ?? [],
  )
  for (const folder of folders) {
    const member = await readManifestOrNull(folder)
    if (member && frameworkOf(listedRanges(member))) candidates.push(folder)
  }
  return candidates
}

const noDetails: DetectDetails = {
  frameworkConfig: null,
  tailwindIntegration: null,
  packageManagerSource: null,
  notInstalled: new Set(),
  unknown: [],
}

/**
 * Recognizes the project that `folder` belongs to. It reads JSON files and
 * file names only: it runs no project code, uses no network and never writes.
 *
 * @param folder Absolute path of an existing folder.
 */
export async function detectProject(folder: string): Promise<Detection> {
  const result: DetectResult = {
    schemaVersion: 1,
    root: null,
    supported: false,
    reason: 'no-project',
    candidates: [],
    framework: null,
    vue: null,
    tailwind: null,
    ghostvue: {},
    packageManager: null,
    installed: false,
  }

  let root: string | null = null
  for (const parent of foldersUpwards(folder)) {
    if (await isFile(join(parent, 'package.json'))) {
      root = parent
      break
    }
  }
  if (root === null) return { result, details: noDetails }
  result.root = root

  let manifest: JsonObject
  try {
    manifest = await readJsonObject(join(root, 'package.json'))
  } catch (error) {
    if (!(error instanceof InvalidJsonError)) throw error
    result.reason = 'invalid-package-json'
    return { result, details: noDetails }
  }

  const ranges = listedRanges(manifest)
  const notInstalled = new Set<string>()
  const unknown: { name: string; range: string }[] = []

  /** Installed version, or else the lowest one the project's range allows. */
  const versionOf = (
    name: string,
    installed: InstalledPackage | null,
  ): string | null => {
    if (installed) return installed.version
    const range = ranges.get(name)
    if (range === undefined) return null
    const version = lowestVersion(range)
    if (version === null) unknown.push({ name, range })
    else notInstalled.add(name)
    return version
  }

  const framework = frameworkOf(ranges)
  let frameworkConfig: string | null = null
  if (framework) {
    const installed = await findInstalled(root, framework)
    result.framework = {
      name: framework,
      version: versionOf(framework, installed),
    }
    // A Nuxt application runs the Vue that Nuxt loads, and often lists none.
    // pnpm links `nuxt`, and Vue is found next to the link's target only.
    const vue = await findInstalled(
      framework === 'nuxt' && installed
        ? await realpath(installed.folder)
        : root,
      'vue',
    )
    result.vue = versionOf('vue', vue)
    result.installed = installed !== null && vue !== null
    frameworkConfig = await firstFile(
      root,
      configExtensions.map((extension) => `${framework}.config.${extension}`),
    )
  } else if (ranges.has('vue')) {
    result.vue = versionOf('vue', await findInstalled(root, 'vue'))
  }

  if (ranges.has('tailwindcss')) {
    const version = versionOf(
      'tailwindcss',
      await findInstalled(root, 'tailwindcss'),
    )
    const major = version === null ? null : majorOf(version)
    result.tailwind = {
      version,
      major: major === 3 || major === 4 ? major : null,
    }
  }

  for (const name of [...ranges.keys()].sort()) {
    if (!/^@ghostvue\/[a-z][a-z\d-]*$/.test(name)) continue
    const installed = await findInstalled(root, name)
    if (installed) result.ghostvue[name] = installed.version
  }

  const packageManager = await detectPackageManager(root, manifest)
  result.packageManager = packageManager.name

  if (!framework) {
    if (await isWorkspaceRoot(root, manifest)) {
      result.reason = 'several-candidates'
      result.candidates = await findCandidates(root, manifest)
    } else {
      result.reason = 'no-supported-framework'
    }
  } else {
    result.reason = versionProblem(result, unknown.length > 0)
    result.supported = result.reason === null
  }

  return {
    result,
    details: {
      frameworkConfig,
      tailwindIntegration:
        tailwindIntegrations.find((name) => ranges.has(name)) ?? null,
      packageManagerSource: packageManager.source,
      notInstalled,
      unknown,
    },
  }
}

function versionProblem(
  { framework, vue }: DetectResult,
  hasUnknownRange: boolean,
): UnsupportedReason | null {
  // A version that is known to be too old needs an upgrade first, whatever
  // the other ranges say.
  if (
    framework?.name === 'nuxt' &&
    framework.version !== null &&
    isBelow(framework.version, minimumNuxt)
  ) {
    return 'nuxt-too-old'
  }
  if (vue !== null && isBelow(vue, minimumVue)) return 'vue-too-old'
  // A Nuxt project that is not installed may list no Vue at all. That is no
  // unknown range: every Nuxt version from the minimum on needs a supported Vue.
  return hasUnknownRange ? 'unknown-version' : null
}
