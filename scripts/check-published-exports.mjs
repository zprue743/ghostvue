import { readFileSync } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { checkBuiltCollections } from './lib/component-manifest-collections.js'
import { execPackageManagerSync } from './lib/package-manager.js'
import {
  expandExportTarget,
  packedContentProblems,
} from './lib/published-contents.js'
import {
  publishableWorkspacePackages,
  workspacePackages,
} from './workspace-packages.mjs'

// Run after `pnpm build`; Vite empties dist before writing the Vue bundle.

const repositoryRoot = new URL('..', import.meta.url)
const packagesRoot = new URL('packages/', repositoryRoot)
const packageDirectories = await readdir(packagesRoot, {
  withFileTypes: true,
})

const violations = []

function collectRelativeTargets(value, acc = []) {
  if (typeof value === 'string') {
    if (value.startsWith('./') || value.startsWith('../')) {
      acc.push(value)
    }
    return acc
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      collectRelativeTargets(entry, acc)
    }
    return acc
  }

  if (value && typeof value === 'object') {
    for (const entry of Object.values(value)) {
      collectRelativeTargets(entry, acc)
    }
  }

  return acc
}

/**
 * @param {string} name
 * @param {string} packageDirectory
 * @param {string} target
 */
async function checkPublishedFile(name, packageDirectory, target) {
  const publishedFile = resolve(packageDirectory, target)

  try {
    const file = await stat(publishedFile)
    if (!file.isFile()) {
      violations.push(`${name} published target is not a file: ${target}`)
    }
  } catch {
    violations.push(`${name} missing published file: ${target}`)
  }
}

for (const directory of packageDirectories) {
  if (!directory.isDirectory()) continue

  const packageDirectory = resolve(fileURLToPath(packagesRoot), directory.name)
  const packageJsonPath = resolve(packageDirectory, 'package.json')
  const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'))
  const targets = [
    ...new Set(
      collectRelativeTargets({
        types: packageJson.types,
        typings: packageJson.typings,
        exports: packageJson.exports,
      }),
    ),
  ]
  const commandOnly = workspacePackages.some(
    (entry) => entry.name === packageJson.name && entry.commandOnly === true,
  )

  if (commandOnly) {
    // The bin check below then covers the package's whole interface.
    if (!packageJson.bin) {
      violations.push(`${packageJson.name} is a command without a bin`)
    }
    for (const field of ['exports', 'main', 'module', 'types', 'typings']) {
      if (packageJson[field] !== undefined) {
        violations.push(
          `${packageJson.name} is a command and must not declare ${field}`,
        )
      }
    }
  } else if (targets.length === 0) {
    violations.push(
      `${packageJson.name} declares no types/exports file targets to verify`,
    )
    continue
  } else if (!targets.some((target) => target.endsWith('.d.ts'))) {
    violations.push(`${packageJson.name} has no .d.ts types/exports target`)
  }

  for (const declared of targets) {
    // A subpath pattern must match at least one built file; each match is
    // then checked like a plain target.
    const expanded = await expandExportTarget(packageDirectory, declared)
    if (expanded.length === 0) {
      violations.push(
        `${packageJson.name} exports pattern matches no published file: ${declared}`,
      )
    }
    for (const { target } of expanded) {
      await checkPublishedFile(packageJson.name, packageDirectory, target)
    }
  }

  // A `bin` target is what `npx` and MCP hosts execute: it must be a built
  // file with a Node shebang, or the installed shim cannot start it.
  const binTargets =
    typeof packageJson.bin === 'string'
      ? [packageJson.bin]
      : Object.values(packageJson.bin ?? {})
  for (const target of binTargets) {
    try {
      const source = await readFile(resolve(packageDirectory, target), 'utf8')
      if (!source.startsWith('#!/usr/bin/env node\n')) {
        violations.push(
          `${packageJson.name} bin ${target} lacks a #!/usr/bin/env node shebang`,
        )
      }
    } catch {
      violations.push(`${packageJson.name} missing bin file: ${target}`)
    }
  }

  if (packageJson.name === '@ghostvue/mcp') {
    // GHO-17 plan §4: only dist/, with the offline bundle in it, and the
    // changelog are published.
    if (
      JSON.stringify(packageJson.files) !==
      JSON.stringify(['dist', 'CHANGELOG.md'])
    ) {
      violations.push(
        `${packageJson.name} files must be exactly ["dist", "CHANGELOG.md"]`,
      )
    }
    try {
      await stat(resolve(packageDirectory, 'dist/assets/bundle.json'))
    } catch {
      violations.push(`${packageJson.name} missing dist/assets/bundle.json`)
    }
  }

  if (packageJson.name === '@ghostvue/vue') {
    try {
      // The build keeps one file per module, so read all of them.
      const distDirectory = resolve(packageDirectory, 'dist')
      const files = await readdir(distDirectory, { recursive: true })
      const bundle = (
        await Promise.all(
          files
            .filter((file) => file.endsWith('.js'))
            .map((file) => readFile(resolve(distDirectory, file), 'utf8')),
        )
      ).join('\n')
      // Vite lib mode must leave this identifier so consumer bundlers can DCE
      // development-only warnings instead of baking true/false at publish time.
      if (!bundle.includes('process.env.NODE_ENV')) {
        violations.push(
          `${packageJson.name} bundle baked away process.env.NODE_ENV`,
        )
      }
      for (const externalDep of [
        '@floating-ui/dom',
        '@internationalized/date',
      ]) {
        const externalImportPattern = new RegExp(
          `from\\s+["']${externalDep.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}["']`,
        )
        if (!externalImportPattern.test(bundle)) {
          violations.push(
            `${packageJson.name} bundle did not externalize ${externalDep}`,
          )
        }
      }
    } catch {
      // A missing dist is already reported as a published-file violation.
    }
  }
}

// What each publishable tarball would contain, as npm computes it from
// `files` and its always-included root files: no test files, a README, a
// changelog, and no source map pointing at a file the tarball lacks (#347).
// `--dry-run` writes nothing and `--ignore-scripts` keeps it from rebuilding. A
// stale `dist/` from an older build can fail this; rebuild from a clean `dist/`.
for (const { directory, name } of publishableWorkspacePackages) {
  const packageDirectory = resolve(fileURLToPath(packagesRoot), directory)
  const output = execPackageManagerSync(
    'npm',
    ['pack', '--dry-run', '--json', '--ignore-scripts'],
    {
      cwd: packageDirectory,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  const [pack] = JSON.parse(String(output))
  violations.push(
    ...packedContentProblems({
      name,
      files: pack.files.map(
        (/** @type {{ path: string }} */ file) => file.path,
      ),
      readText: (path) => readFileSync(resolve(packageDirectory, path), 'utf8'),
    }),
  )
}

// Component manifest collections are public JSON exports (`./manifest.json`),
// so existence alone is not enough: they must validate and match the sources.
violations.push(...(await checkBuiltCollections(fileURLToPath(repositoryRoot))))

if (violations.length > 0) {
  console.error(violations.join('\n'))
  process.exitCode = 1
} else {
  console.log(
    'Published types/exports targets exist; packed contents have a README and a changelog, no test files, and no dangling source maps; manifest collections are valid and current.',
  )
}
