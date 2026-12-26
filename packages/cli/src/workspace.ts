import { readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { isDirectory, isFile, isJsonObject, type JsonObject } from './files.js'

/**
 * The folder patterns that `package.json` names, or `null` when it names no
 * workspace. npm, Yarn and Bun read a list; Yarn also reads `{ packages }`.
 */
export function workspacePatterns(manifest: JsonObject): string[] | null {
  const { workspaces } = manifest
  const list = isJsonObject(workspaces) ? workspaces['packages'] : workspaces
  if (!Array.isArray(list)) return null
  return list.filter((entry): entry is string => typeof entry === 'string')
}

/** A folder that a package manager installs as a workspace. */
export async function isWorkspaceRoot(
  folder: string,
  manifest: JsonObject,
): Promise<boolean> {
  return (
    workspacePatterns(manifest) !== null ||
    (await isFile(join(folder, 'pnpm-workspace.yaml')))
  )
}

/** Writes `{a,b}` out as one pattern for each choice, the innermost one first. */
function withoutBraces(pattern: string): string[] {
  const group = /\{([^{}]*,[^{}]*)\}/.exec(pattern)
  if (group?.[1] === undefined) return [pattern]
  const before = pattern.slice(0, group.index)
  const after = pattern.slice(group.index + group[0].length)
  return group[1]
    .split(',')
    .flatMap((choice) => withoutBraces(before + choice + after))
}

function segmentsOf(pattern: string): string[] {
  return pattern
    .split('/')
    .filter((segment) => segment !== '' && segment !== '.')
}

const wildcard = /[*?[]/

/** Reads `*`, `?`, `[abc]`, `[a-z]` and `[!abc]`; the rest stands for itself. */
function segmentMatcher(segment: string): RegExp {
  const source = segment.replace(
    /\[([!^]?)([^\]]+)\]|[\\^$.*+?()[\]{}|]/g,
    (token, not: string | undefined, characters: string | undefined) => {
      if (token === '*') return '.*'
      if (token === '?') return '.'
      if (characters === undefined) return `\\${token}`
      return `[${not ? '^' : ''}${characters.replace(/[\\[^]/g, '\\$&')}]`
    },
  )
  try {
    return new RegExp(`^${source}$`)
  } catch {
    // A range that runs backwards, such as `[z-a]`, matches nothing.
    return /^(?!)/
  }
}

function matches(path: readonly string[], pattern: readonly string[]): boolean {
  const [segment, ...rest] = pattern
  if (segment === undefined) return path.length === 0
  if (segment === '**') {
    return (
      matches(path, rest) ||
      (path.length > 0 && matches(path.slice(1), pattern))
    )
  }
  const [name, ...below] = path
  return (
    name !== undefined &&
    segmentMatcher(segment).test(name) &&
    matches(below, rest)
  )
}

/** Folders a wildcard may enter: no hidden ones, packages or linked folders. */
async function childFolders(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true })
  return entries
    .filter(
      (entry) =>
        entry.isDirectory() &&
        entry.name !== 'node_modules' &&
        !entry.name.startsWith('.'),
    )
    .map((entry) => entry.name)
}

/** Adds the folders below `path` that match `pattern` to `found`. */
async function expand(
  root: string,
  path: readonly string[],
  pattern: readonly string[],
  found: Map<string, readonly string[]>,
): Promise<void> {
  const [segment, ...rest] = pattern
  const folder = join(root, ...path)
  if (segment === undefined) {
    found.set(folder, path)
  } else if (segment === '**') {
    await expand(root, path, rest, found)
    for (const name of await childFolders(folder)) {
      await expand(root, [...path, name], pattern, found)
    }
  } else if (wildcard.test(segment)) {
    const matcher = segmentMatcher(segment)
    for (const name of await childFolders(folder)) {
      if (matcher.test(name)) await expand(root, [...path, name], rest, found)
    }
  } else if (await isDirectory(join(folder, segment))) {
    await expand(root, [...path, segment], rest, found)
  }
}

/**
 * The folders below `root` that the patterns name, sorted, as absolute paths.
 * A pattern that leaves `root` is ignored.
 */
export async function workspaceFolders(
  root: string,
  patterns: readonly string[],
): Promise<string[]> {
  const found = new Map<string, readonly string[]>()
  const excluded: string[][] = []
  for (const entry of patterns) {
    for (const pattern of withoutBraces(entry.replace(/^!/, ''))) {
      const segments = segmentsOf(pattern)
      if (segments.includes('..')) continue
      if (entry.startsWith('!')) excluded.push(segments)
      else await expand(root, [], segments, found)
    }
  }
  return [...found]
    .filter(
      ([, path]) =>
        path.length > 0 && !excluded.some((pattern) => matches(path, pattern)),
    )
    .map(([folder]) => folder)
    .sort()
}
