import { relative } from 'node:path'

import {
  minimumNuxt,
  minimumVue,
  type DetectResult,
  type Detection,
  type UnsupportedReason,
} from './detect.js'

/** Steps for a project that this tool does not support. */
const manualSetupUrl = 'https://ghostvue.dev/getting-started'

const frameworkNames = { nuxt: 'Nuxt', vite: 'Vite' } as const

/** `4.6.0` as people write it: `4.6`. */
const short = (version: string) => version.replace(/\.0$/, '')

/**
 * A range such as `^3.5.0` also allows supported versions, so before the
 * install an old lowest version does not mean that the project is too old.
 */
const rangeHint = (name: string, { notInstalled }: Detection['details']) =>
  notInstalled.has(name)
    ? ` The project's packages are not installed, so this is the lowest version that package.json allows. Install them and run the command again, or raise the range.`
    : ''

/** The table that `ghostvue detect` prints for a folder with a project. */
export function detectionTable({ result, details }: Detection): string {
  const version = (name: string, value: string | null) =>
    value === null
      ? 'unknown'
      : details.notInstalled.has(name)
        ? `${value} (not installed)`
        : value

  const { framework, tailwind } = result
  const listsVue =
    result.vue !== null || details.unknown.some(({ name }) => name === 'vue')
  const vue = listsVue
    ? version('vue', result.vue)
    : framework?.name === 'nuxt'
      ? 'comes with Nuxt'
      : 'none'
  const ghostvue = Object.entries(result.ghostvue).map(
    ([name, installed]) => `${name} ${installed}`,
  )
  const rows: [label: string, value: string, source?: string | null][] = [
    ['Project', result.root ?? 'none'],
    [
      'Framework',
      framework
        ? `${frameworkNames[framework.name]} ${version(framework.name, framework.version)}`
        : 'none found',
      details.frameworkConfig,
    ],
    ['Vue', vue],
    [
      'Tailwind',
      tailwind ? version('tailwindcss', tailwind.version) : 'none',
      details.tailwindIntegration,
    ],
    ['GhostVue', ghostvue.join(', ') || 'none installed'],
    [
      'Packages',
      result.packageManager ?? 'unknown',
      details.packageManagerSource,
    ],
    ['Supported', result.supported ? 'yes' : 'no'],
  ]
  return rows
    .map(
      ([label, value, source]) =>
        `${label.padEnd(9)}  ${source ? `${value.padEnd(20)}  ${source}` : value}\n`,
    )
    .join('')
}

function severalCandidates(result: DetectResult, cwd: string): string {
  const root = String(result.root)
  if (result.candidates.length === 0) {
    return `${root} is a workspace root, not an application. Choose the application: ghostvue detect --cwd <path>`
  }
  const commands = result.candidates.map((candidate) => {
    const path = relative(cwd, candidate) || '.'
    return `  ghostvue detect --cwd ${/\s/.test(path) ? `"${path}"` : path}`
  })
  return `${root} is a workspace root, not an application. Choose one:\n${commands.join('\n')}`
}

/**
 * Says what was found, what is required, and where the manual steps are.
 *
 * @param cwd Folder the command runs in, for paths that can be pasted.
 */
export function unsupportedMessage(
  { result, details }: Detection,
  reason: UnsupportedReason,
  cwd: string,
): string {
  const root = String(result.root)
  const messages: Record<UnsupportedReason, () => string> = {
    'no-project': () =>
      'No package.json in this folder or above it. Run the command in a project, or name one with --cwd <path>.',
    'invalid-package-json': () =>
      `${root}: package.json is not valid JSON. It must hold one object, without comments or trailing commas.`,
    'several-candidates': () => severalCandidates(result, cwd),
    'no-supported-framework': () =>
      `${root} lists neither Nuxt nor Vite with Vue in package.json. GhostVue's setup needs one of them.`,
    'vue-too-old': () =>
      `Found Vue ${String(result.vue)}. GhostVue needs Vue ${short(minimumVue)} or later.${rangeHint('vue', details)}`,
    'nuxt-too-old': () =>
      `Found Nuxt ${String(result.framework?.version)}. GhostVue needs Nuxt ${short(minimumNuxt)} or later.${rangeHint('nuxt', details)}`,
    'unknown-version': () =>
      `No version found for ${details.unknown
        .map(({ name, range }) => `${name} (${range})`)
        .join(
          ', ',
        )}. Install the project's packages, then run the command again.`,
  }
  return `${messages[reason]()}\nManual setup: ${manualSetupUrl}`
}
