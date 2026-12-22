import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  collectEmittedTokens,
  RUNTIME_GHOST_VARS,
} from '../support/ghost-tokens'

/**
 * Docs examples are the code apps copy. A `var(--ghost-*)` read of a property
 * that no palette, recipe or component defines silently falls back to the
 * browser default or a hard-coded value, so the copy stops following the
 * palette and mode. This check keeps every example read pointed at a property
 * that exists.
 */

const root = process.cwd()
const examplesDir = resolve(root, 'examples')
const packagesDir = resolve(root, 'packages')

/**
 * Example folders that still read undefined properties while their own fix is
 * scheduled. Remove an entry when that folder is migrated; the test fails if
 * an entry no longer needs the exception.
 */
const PENDING_EXAMPLE_DIRS = new Set(['scheduler'])

const sourceExtensions = /\.(css|ts|vue)$/
const declarationPattern = /(--ghost-[a-z0-9-]+)\s*:/g
// Quoted names cover `setProperty('--ghost-x', …)` and inline style objects.
const quotedNamePattern = /['"`](--ghost-[a-z0-9-]+)['"`]/g
const readPattern = /var\(\s*(--ghost-[a-z0-9-]+)/g

function listSourceFiles(dir: string, skipTests: boolean): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...listSourceFiles(path, skipTests))
    } else if (
      sourceExtensions.test(entry.name) &&
      !(skipTests && entry.name.endsWith('.test.ts'))
    ) {
      files.push(path)
    }
  }
  return files
}

/** Properties a source file declares in CSS or sets by name from script. */
function collectSetGhostProperties(source: string): Set<string> {
  const names = new Set<string>()
  for (const pattern of [declarationPattern, quotedNamePattern]) {
    for (const match of source.matchAll(pattern)) {
      if (match[1]) names.add(match[1])
    }
  }
  return names
}

/**
 * `var(--ghost-*)` reads in `source` that are neither in `defined` nor set by
 * the source itself, as `line -> property` strings.
 */
function findUndefinedGhostReads(
  source: string,
  defined: ReadonlySet<string>,
): string[] {
  const own = collectSetGhostProperties(source)
  const unresolved: string[] = []
  source.split(/\r?\n/).forEach((line, index) => {
    for (const match of line.matchAll(readPattern)) {
      const name = match[1]
      if (name && !defined.has(name) && !own.has(name)) {
        unresolved.push(`${String(index + 1)} -> ${name}`)
      }
    }
  })
  return unresolved
}

/**
 * Emitted tokens, documented runtime properties, and every property package
 * source declares or sets (component custom properties such as
 * `--ghost-gantt-day-width`).
 */
function collectDefinedProperties(): Set<string> {
  const defined = new Set([...collectEmittedTokens(), ...RUNTIME_GHOST_VARS])
  for (const pkg of readdirSync(packagesDir, { withFileTypes: true })) {
    if (!pkg.isDirectory()) continue
    let files: string[]
    try {
      files = listSourceFiles(join(packagesDir, pkg.name, 'src'), true)
    } catch {
      continue
    }
    for (const file of files) {
      for (const name of collectSetGhostProperties(
        readFileSync(file, 'utf8'),
      )) {
        defined.add(name)
      }
    }
  }
  return defined
}

function exampleDirOf(file: string): string {
  return relative(examplesDir, file).split(/[\\/]/)[0] ?? ''
}

describe('docs example theme token reads', () => {
  const defined = collectDefinedProperties()
  const exampleFiles = listSourceFiles(examplesDir, false).sort()

  it('reads only --ghost-* properties that a token, package or the example defines', () => {
    expect(defined.size).toBeGreaterThan(0)
    expect(exampleFiles.length).toBeGreaterThan(0)

    const unresolved: string[] = []
    for (const file of exampleFiles) {
      if (PENDING_EXAMPLE_DIRS.has(exampleDirOf(file))) continue
      for (const entry of findUndefinedGhostReads(
        readFileSync(file, 'utf8'),
        defined,
      )) {
        unresolved.push(`${relative(root, file)}:${entry}`)
      }
    }

    expect(unresolved).toEqual([])
  })

  it('keeps each pending exception only while its folder still needs it', () => {
    for (const dir of PENDING_EXAMPLE_DIRS) {
      const stillUnresolved = exampleFiles
        .filter((file) => exampleDirOf(file) === dir)
        .some(
          (file) =>
            findUndefinedGhostReads(readFileSync(file, 'utf8'), defined)
              .length > 0,
        )
      expect(
        stillUnresolved,
        `examples/${dir} no longer needs an exception`,
      ).toBe(true)
    }
  })

  it('flags a read of an undefined property and accepts defined or own ones', () => {
    const source = [
      '.row { gap: var(--ghost-space-gap-xs); }',
      '.row { color: var(--ghost-not-a-token, CanvasText); }',
      '.local { --ghost-local-width: 2px; }',
      '.local { inline-size: var(--ghost-local-width); }',
    ].join('\n')

    expect(findUndefinedGhostReads(source, defined)).toEqual([
      '2 -> --ghost-not-a-token',
    ])
  })
})
