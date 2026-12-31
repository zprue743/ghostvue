/** @vitest-environment node */

import { execFileSync, spawnSync } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  REPOSITORY_URL,
  planReleaseVersions,
  runReleaseDryRun,
  verifyReleaseEvidence,
} from '../../scripts/lib/release-dry-run.js'
import { execPackageManagerSync } from '../../scripts/lib/package-manager.js'
import {
  publishableWorkspacePackages,
  workspacePackages,
} from '../../scripts/workspace-packages.mjs'

// End-to-end dry run against a two-package fixture workspace, so the
// pack -> stage -> npm publish --dry-run path is exercised without building
// the real packages. Spawns pnpm/npm/changesets, hence the heavy-integration
// registration in scripts/ci-heavy-integration-tests.mjs.

const root = fileURLToPath(new URL('../..', import.meta.url))
const packages = [
  { directory: 'alpha', name: '@ghostvue/alpha' },
  { directory: 'beta', name: '@ghostvue/beta' },
] as const

let workspace: string

async function writeJson(path: string, value: unknown) {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`)
}

beforeEach(async () => {
  workspace = await mkdtemp(join(tmpdir(), 'ghostvue-release-fixture-'))
  await writeJson(join(workspace, 'package.json'), {
    name: 'fixture-root',
    version: '0.0.0',
    private: true,
  })
  await writeFile(
    join(workspace, 'pnpm-workspace.yaml'),
    'packages:\n  - packages/*\n',
  )
  await mkdir(join(workspace, '.changeset'))
  await writeJson(join(workspace, '.changeset', 'config.json'), {
    changelog: '@changesets/cli/changelog',
    commit: false,
    fixed: [],
    linked: [],
    access: 'public',
    baseBranch: 'master',
    updateInternalDependencies: 'patch',
    ignore: [],
    privatePackages: { version: true, tag: false },
  })
  await writeFile(
    join(workspace, '.changeset', 'first-release.md'),
    "---\n'@ghostvue/alpha': minor\n'@ghostvue/beta': minor\n---\n\nFirst release.\n",
  )
  for (const { directory, name } of packages) {
    const packageDirectory = join(workspace, 'packages', directory)
    await mkdir(join(packageDirectory, 'dist'), { recursive: true })
    await writeFile(join(packageDirectory, 'dist', 'index.js'), 'export {}\n')
    await writeJson(join(packageDirectory, 'package.json'), {
      name,
      version: '0.0.0',
      private: true,
      license: 'MIT',
      repository: {
        type: 'git',
        url: REPOSITORY_URL,
        directory: `packages/${directory}`,
      },
      type: 'module',
      exports: {
        '.': { types: './dist/index.d.ts', import: './dist/index.js' },
      },
      files: ['dist', 'CHANGELOG.md'],
      publishConfig: { access: 'public', provenance: true },
      ...(directory === 'beta'
        ? { peerDependencies: { '@ghostvue/alpha': 'workspace:^' } }
        : {}),
    })
  }
  // pnpm pack resolves `workspace:^` from installed links; the fixture has no
  // external dependencies, so an offline install only creates those links.
  execPackageManagerSync('pnpm', ['install', '--offline'], {
    cwd: workspace,
    stdio: 'pipe',
  })
})

afterEach(async () => {
  await rm(workspace, { recursive: true, force: true })
})

describe('release dry run', () => {
  it('produces verifiable evidence at the planned version without touching sources', async () => {
    const before = await readFile(
      join(workspace, 'packages', 'beta', 'package.json'),
      'utf8',
    )
    const summary = await runReleaseDryRun({
      root: workspace,
      packages,
      outDir: 'evidence',
      expectVersion: '0.1.0',
    })

    expect(summary.dryRun).toBe(true)
    expect(summary.published).toBe(false)
    expect(summary.packages).toEqual([
      expect.objectContaining({
        name: '@ghostvue/alpha',
        sourcePrivate: true,
        plannedVersion: '0.1.0',
        publishConfig: { access: 'public', provenance: true },
      }),
      expect.objectContaining({
        name: '@ghostvue/beta',
        plannedVersion: '0.1.0',
        // A caret range, not an exact pin (#345).
        peerDependencies: { '@ghostvue/alpha': '^0.1.0' },
      }),
    ])
    // Sources stay private and unversioned; only the scratch copy was bumped.
    expect(
      await readFile(
        join(workspace, 'packages', 'beta', 'package.json'),
        'utf8',
      ),
    ).toBe(before)
    expect(
      await readFile(
        join(workspace, 'evidence', 'changelogs', 'beta.md'),
        'utf8',
      ),
    ).toContain('First release.')
    // The published copy carries the planned entry, not the checkout's
    // changelog, which has none until the Changesets are applied.
    const shippedChangelog = execFileSync(
      'tar',
      ['-xzOf', 'ghostvue-beta-0.1.0.tgz', 'package/CHANGELOG.md'],
      { cwd: join(workspace, 'evidence', 'tarballs'), encoding: 'utf8' },
    )
    expect(shippedChangelog).toContain('## 0.1.0')
    expect(shippedChangelog).toContain('First release.')

    const evidenceDir = join(workspace, 'evidence')
    await expect(
      verifyReleaseEvidence({ evidenceDir, packages, expectVersion: '0.1.0' }),
    ).resolves.toEqual([])

    await writeFile(
      join(evidenceDir, 'tarballs', 'ghostvue-alpha-0.1.0.tgz'),
      'tampered',
    )
    await expect(
      verifyReleaseEvidence({ evidenceDir, packages, expectVersion: '0.1.0' }),
    ).resolves.toEqual([expect.stringContaining('@ghostvue/alpha tarball')])
  }, 120_000)

  it('rehearses a release candidate, before and after its Changesets are consumed', async () => {
    const changesets = join(workspace, '.changeset')
    await writeJson(join(changesets, 'pre.json'), { mode: 'pre', tag: 'rc' })
    const dryRun = () =>
      runReleaseDryRun({
        root: workspace,
        packages,
        outDir: 'evidence',
        expectVersion: '0.1.0-rc.0',
      })
    const expected = [
      expect.objectContaining({
        plannedVersion: '0.1.0-rc.0',
        tarball: 'tarballs/ghostvue-alpha-0.1.0-rc.0.tgz',
      }),
      expect.objectContaining({
        plannedVersion: '0.1.0-rc.0',
        peerDependencies: { '@ghostvue/alpha': '^0.1.0-rc.0' },
      }),
    ]
    expect((await dryRun()).packages).toEqual(expected)

    // What `changeset version` commits in prerelease mode. It keeps the
    // consumed files in `.changeset/pre` for the final changelog, and they
    // must not count as pending.
    await mkdir(join(changesets, 'pre'))
    await rename(
      join(changesets, 'first-release.md'),
      join(changesets, 'pre', 'first-release.md'),
    )
    for (const { directory, name } of packages) {
      const path = join(workspace, 'packages', directory)
      const manifest = JSON.parse(
        await readFile(join(path, 'package.json'), 'utf8'),
      ) as Record<string, unknown>
      await writeJson(join(path, 'package.json'), {
        ...manifest,
        version: '0.1.0-rc.0',
      })
      await writeFile(
        join(path, 'CHANGELOG.md'),
        `# ${name}\n\n## 0.1.0-rc.0\n\nFirst candidate.\n`,
      )
    }
    expect((await dryRun()).packages).toEqual(expected)
  }, 120_000)

  it('fails when the plan does not reach the expected version', async () => {
    await expect(
      runReleaseDryRun({
        root: workspace,
        packages,
        outDir: 'evidence',
        expectVersion: '1.0.0',
      }),
    ).rejects.toThrow(/would release 0\.1\.0, expected 1\.0\.0/)
  }, 120_000)

  it('fails when a committed release has no changelog entry', async () => {
    // A release PR has consumed the Changesets, so the committed changelog is
    // what would ship.
    await rm(join(workspace, '.changeset', 'first-release.md'))
    await writeFile(
      join(workspace, 'packages', 'alpha', 'CHANGELOG.md'),
      '# @ghostvue/alpha\n\n## 0.0.0-old\n\nEarlier.\n',
    )
    await expect(
      runReleaseDryRun({ root: workspace, packages, outDir: 'evidence' }),
    ).rejects.toThrow('@ghostvue/alpha has no CHANGELOG.md entry for 0.0.0')
  }, 120_000)

  it('refuses to dry-run a source manifest that is no longer private', async () => {
    const path = join(workspace, 'packages', 'alpha', 'package.json')
    const manifest = JSON.parse(await readFile(path, 'utf8')) as Record<
      string,
      unknown
    >
    delete manifest['private']
    await writeJson(path, manifest)
    await expect(
      runReleaseDryRun({ root: workspace, packages, outDir: 'evidence' }),
    ).rejects.toThrow(/must stay "private": true/)
  })

  it('refuses internal packages marked publishable: false', async () => {
    await expect(
      runReleaseDryRun({
        root: workspace,
        packages: [
          packages[0],
          { directory: 'beta', name: '@ghostvue/beta', publishable: false },
        ],
        outDir: 'evidence',
      }),
    ).rejects.toThrow(
      /@ghostvue\/beta is an internal package \(publishable: false\)/,
    )
  })
})

describe('lockstep release plan (#345)', () => {
  it('bumps all six publishable packages when one package has a minor Changeset', async () => {
    // Simulates the release after 0.1.0 from the real manifests and Changesets
    // config: only @ghostvue/vue changes, yet the `fixed` group must move every
    // publishable package to 0.2.0, and the `workspace:^` peers must not
    // trigger Changesets' major bump for dependents of a bumped peer.
    const source = await mkdtemp(join(tmpdir(), 'ghostvue-lockstep-source-'))
    const scratch = await mkdtemp(join(tmpdir(), 'ghostvue-lockstep-plan-'))
    try {
      await writeFile(
        join(source, 'package.json'),
        await readFile(join(root, 'package.json'), 'utf8'),
      )
      await writeFile(
        join(source, 'pnpm-workspace.yaml'),
        'packages:\n  - packages/*\n',
      )
      await mkdir(join(source, '.changeset'))
      await writeFile(
        join(source, '.changeset', 'config.json'),
        await readFile(join(root, '.changeset', 'config.json'), 'utf8'),
      )
      await writeFile(
        join(source, '.changeset', 'vue-only.md'),
        "---\n'@ghostvue/vue': minor\n---\n\nVue-only change.\n",
      )
      for (const { directory, publishable } of workspacePackages) {
        const manifest = JSON.parse(
          await readFile(
            join(root, 'packages', directory, 'package.json'),
            'utf8',
          ),
        ) as Record<string, unknown>
        if (publishable) manifest['version'] = '0.1.0'
        await mkdir(join(source, 'packages', directory), { recursive: true })
        await writeJson(
          join(source, 'packages', directory, 'package.json'),
          manifest,
        )
      }

      const plan = await planReleaseVersions(source, scratch)
      for (const { name } of publishableWorkspacePackages) {
        expect(plan.get(name), name).toMatchObject({
          before: '0.1.0',
          after: '0.2.0',
        })
      }
      for (const { name, publishable } of workspacePackages) {
        if (!publishable) expect(plan.get(name)?.after, name).toBe('0.0.0')
      }
      expect(plan.get('@ghostvue/vue')?.changelog).toContain('Vue-only change.')
    } finally {
      await rm(source, { recursive: true, force: true })
      await rm(scratch, { recursive: true, force: true })
    }
  }, 120_000)
})

describe('release dry-run CLI', () => {
  it('relays the planning process output and preserves its nonzero status', async () => {
    // A copied CLI can reach real Changesets through the enclosing install
    // without modifying source packages or building the production workspace.
    const fixture = await mkdtemp(join(root, 'node_modules', 'release-cli-'))
    try {
      await cp(workspace, fixture, {
        recursive: true,
        filter: (path) => basename(path) !== 'node_modules',
      })
      await writeJson(join(fixture, 'package.json'), {
        name: 'fixture-root',
        version: '0.0.0',
        private: true,
        type: 'module',
      })
      await mkdir(join(fixture, 'scripts', 'lib'), { recursive: true })
      for (const path of [
        'scripts/release-dry-run.mjs',
        'scripts/lib/release-dry-run.js',
        'scripts/lib/package-manager.js',
      ]) {
        await cp(join(root, path), join(fixture, path))
      }
      await writeFile(
        join(fixture, 'scripts', 'workspace-packages.mjs'),
        `export const publishableWorkspacePackages = ${JSON.stringify(packages)}\n`,
      )
      for (const { directory } of packages) {
        await writeFile(
          join(fixture, 'packages', directory, 'dist', 'index.d.ts'),
          'export {}\n',
        )
      }
      const changelog = join(fixture, '.changeset', 'fail-changelog.mjs')
      await writeFile(
        changelog,
        [
          "import { writeSync } from 'node:fs'",
          "writeSync(1, 'planning stdout diagnostic\\n')",
          "writeSync(2, 'planning stderr diagnostic\\n')",
          'process.exit(17)',
        ].join('\n'),
      )
      const configPath = join(fixture, '.changeset', 'config.json')
      const config = JSON.parse(await readFile(configPath, 'utf8')) as Record<
        string,
        unknown
      >
      await writeJson(configPath, {
        ...config,
        changelog: pathToFileURL(changelog).href,
      })

      const result = spawnSync(
        process.execPath,
        ['scripts/release-dry-run.mjs', '--dry-run'],
        {
          cwd: fixture,
          encoding: 'utf8',
        },
      )
      expect(result.status).toBe(17)
      expect(result.stdout).toContain('planning stdout diagnostic')
      expect(result.stderr).toContain('Changesets version planning failed.')
      expect(result.stderr).toContain('planning stderr diagnostic')
    } finally {
      await rm(fixture, { recursive: true, force: true })
    }
  }, 120_000)

  it.each([[[]], [['--publish']], [['--dry-run', '--no-dry-run']]])(
    'exits 2 without doing work for %j',
    (args) => {
      const result = spawnSync(
        process.execPath,
        ['scripts/release-dry-run.mjs', ...args],
        { cwd: root, encoding: 'utf8' },
      )
      expect(result.status).toBe(2)
      expect(result.stderr).toContain('REFUSING TO PUBLISH')
    },
  )
})
