/** @vitest-environment node */

import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { planReleaseVersions } from '../../scripts/lib/release-dry-run.js'
import {
  alreadyPublished,
  distributionTag,
  releaseTarballs,
} from '../../scripts/publish-release.mjs'
import { publishableWorkspacePackages } from '../../scripts/workspace-packages.mjs'

const commit = 'a'.repeat(40)
const version = '0.1.0'
const directories: string[] = []

async function evidence(expectedVersion = version) {
  const directory = await mkdtemp(join(tmpdir(), 'ghostvue-release-evidence-'))
  directories.push(directory)
  await mkdir(join(directory, 'tarballs'))
  const summary = {
    commit,
    dryRun: true,
    published: false,
    expectVersion: expectedVersion,
    packages: await Promise.all(
      publishableWorkspacePackages.map(
        async ({ name, directory: packageDir }) => {
          const tarball = `tarballs/ghostvue-${packageDir}-${expectedVersion}.tgz`
          await writeFile(join(directory, tarball), name)
          return {
            name,
            sourcePrivate: true,
            sourceVersion: expectedVersion,
            plannedVersion: expectedVersion,
            tarball,
            shasum: createHash('sha1').update(name).digest('hex'),
            integrity: `sha512-${createHash('sha512').update(name).digest('base64')}`,
          }
        },
      ),
    ),
  }
  async function save() {
    await writeFile(join(directory, 'summary.json'), JSON.stringify(summary))
  }
  await save()
  const firstPackage = summary.packages.find(
    ({ name }) => name === '@ghostvue/vue',
  )
  if (!firstPackage) throw new Error('Missing Vue release fixture')
  return { directory, summary, firstPackage, save }
}

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('release tarballs', () => {
  it('matches an explicit next version against the version committed in the evidence', async () => {
    const { directory, summary, save } = await evidence('0.2.0')
    await expect(
      releaseTarballs(directory, commit, '0.2.0'),
    ).resolves.toHaveLength(6)
    await expect(releaseTarballs(directory, commit, '0.1.1')).rejects.toThrow(
      'does not match this workflow run',
    )
    const [firstPackage] = summary.packages
    if (!firstPackage) throw new Error('Expected a package in the summary')
    firstPackage.sourceVersion = '0.1.0'
    await save()
    await expect(releaseTarballs(directory, commit, '0.2.0')).rejects.toThrow(
      'Invalid release plan',
    )
  })

  it('rehearses committed versions and changelogs after Changesets are consumed', async () => {
    const root = await mkdtemp(join(tmpdir(), 'ghostvue-versioned-release-'))
    const scratch = await mkdtemp(join(tmpdir(), 'ghostvue-release-plan-'))
    directories.push(root, scratch)
    const packageDir = join(root, 'packages', 'vue')
    await mkdir(packageDir, { recursive: true })
    await mkdir(join(root, '.changeset'))
    await writeFile(join(root, 'package.json'), '{"private":true}\n')
    await writeFile(
      join(root, 'pnpm-workspace.yaml'),
      'packages:\n  - packages/*\n',
    )
    await writeFile(join(root, '.changeset', 'config.json'), '{}\n')
    await writeFile(join(root, '.changeset', 'README.md'), '# Changesets\n')
    await writeFile(
      join(packageDir, 'package.json'),
      '{"name":"@ghostvue/vue","version":"0.1.0","private":true}\n',
    )
    const changelog = '# @ghostvue/vue\n\n## 0.1.0\n\nInitial release.\n'
    await writeFile(join(packageDir, 'CHANGELOG.md'), changelog)

    const plan = await planReleaseVersions(root, scratch)
    expect(plan.get('@ghostvue/vue')).toEqual({
      directory: 'packages/vue',
      before: '0.1.0',
      after: '0.1.0',
      changelog,
    })
  })

  it('matches a release candidate against the evidence', async () => {
    const { directory } = await evidence('1.0.0-rc.1')
    await expect(
      releaseTarballs(directory, commit, '1.0.0-rc.1'),
    ).resolves.toHaveLength(6)
    await expect(releaseTarballs(directory, commit, '1.0.0')).rejects.toThrow(
      'does not match this workflow run',
    )
  })

  it('uses the verified artifact in dependency order', async () => {
    const { directory, summary, save } = await evidence()
    summary.packages.reverse()
    await save()
    const tarballs = await releaseTarballs(directory, commit, version)
    expect(tarballs.map(({ name }) => name)).toEqual(
      publishableWorkspacePackages.map(({ name }) => name),
    )
  })

  it('rejects stale evidence and tarballs outside the release plan', async () => {
    const { directory, firstPackage, save } = await evidence()
    await expect(
      releaseTarballs(directory, 'b'.repeat(40), version),
    ).rejects.toThrow('does not match this workflow run')
    firstPackage.tarball = '../another-version.tgz'
    await save()
    await expect(releaseTarballs(directory, commit, version)).rejects.toThrow(
      'Invalid release plan',
    )
  })

  it('rejects conflicting tarball integrity', async () => {
    const { directory, firstPackage, save } = await evidence()
    firstPackage.integrity = 'sha512-incorrect'
    await save()
    await expect(releaseTarballs(directory, commit, version)).rejects.toThrow(
      'Tarball integrity does not match',
    )
  })
})

describe('release branch routing', () => {
  it('keeps maintenance releases on a separate npm tag', () => {
    expect(distributionTag('refs/heads/master', '0.2.0')).toBe('latest')
    expect(distributionTag('refs/heads/release/0.1.x', '0.1.1')).toBe(
      'maintenance',
    )
    expect(distributionTag('refs/heads/release/0.2.x', '0.2.1')).toBe(
      'maintenance',
    )
    expect(distributionTag('refs/heads/release/0.2.x', '0.2.12')).toBe(
      'maintenance',
    )
    expect(distributionTag('refs/heads/release/1.10.x', '1.10.3')).toBe(
      'maintenance',
    )
  })

  it('publishes a release candidate from master under next, never latest', () => {
    expect(distributionTag('refs/heads/master', '1.0.0-rc.0')).toBe('next')
    expect(distributionTag('refs/heads/master', '1.0.0-rc.1')).toBe('next')
    expect(distributionTag('refs/heads/master', '1.0.0-rc.12')).toBe('next')
    expect(distributionTag('refs/heads/master', '1.0.0')).toBe('latest')
  })

  it('rejects candidates from other branches and other prerelease names', () => {
    for (const ref of [
      'refs/heads/release/1.0.x',
      'refs/heads/feature',
      undefined,
    ]) {
      expect(() => distributionTag(ref, '1.0.1-rc.1'), ref).toThrow()
    }
    for (const candidate of [
      '1.0.0-beta.1',
      '1.0.0-rc',
      '1.0.0-rc.01',
      '1.0.0-rc.1.2',
      '1.0.0-rc.1+build',
      '1.0-rc.1',
      'v1.0.0-rc.1',
      '1.0.0-rc.1\n',
    ]) {
      expect(
        () => distributionTag('refs/heads/master', candidate),
        candidate,
      ).toThrow('Supply an exact release version')
    }
  })

  it('rejects mismatched branches, an already cut baseline, and version ranges', () => {
    expect(() => distributionTag('refs/heads/release/0.1.x', '0.2.0')).toThrow()
    expect(() => distributionTag('refs/heads/release/0.1.x', '0.1.0')).toThrow()
    expect(() => distributionTag('refs/heads/release/0.2.x', '0.3.1')).toThrow()
    expect(() => distributionTag('refs/heads/release/0.2.x', '0.1.4')).toThrow()
    expect(() => distributionTag('refs/heads/release/0.2.x', '0.2.0')).toThrow()
    expect(() => distributionTag('refs/heads/release/1.0.x', '0.1.1')).toThrow()
    expect(() =>
      distributionTag('refs/heads/release/0.2.x', '0.22.1'),
    ).toThrow()
    expect(() => distributionTag('refs/heads/feature', '0.2.0')).toThrow()
    expect(() => distributionTag('refs/heads/master', '0.2.x')).toThrow()
    for (const ref of [
      'refs/heads/release/0.2',
      'refs/heads/release/0.2.1',
      'refs/heads/release/02.2.x',
      'refs/heads/release/0.2.x/hotfix',
      'refs/heads/backport/release/0.2.x',
      'refs/tags/release/0.2.x',
      'refs/heads/release/0.x',
    ]) {
      expect(() => distributionTag(ref, '0.2.1'), ref).toThrow()
    }
  })
})

describe('publication retries', () => {
  const tarball = { name: '@ghostvue/vue', integrity: 'sha512-approved' }

  function reply(response: Response): typeof fetch {
    return () => Promise.resolve(response)
  }

  it('recognizes an absent version and an identical upload', async () => {
    await expect(
      alreadyPublished(
        tarball,
        version,
        reply(new Response(null, { status: 404 })),
      ),
    ).resolves.toBe(false)
    await expect(
      alreadyPublished(
        tarball,
        version,
        reply(
          Response.json({
            dist: {
              integrity: tarball.integrity,
              attestations: {
                provenance: { predicateType: 'https://slsa.dev/provenance/v1' },
              },
            },
          }),
        ),
      ),
    ).resolves.toBe(true)
  })

  it('stops on a conflicting version or an unavailable registry', async () => {
    await expect(
      alreadyPublished(
        tarball,
        version,
        reply(Response.json({ dist: { integrity: 'sha512-other' } })),
      ),
    ).rejects.toThrow('different tarball integrity')
    await expect(
      alreadyPublished(
        tarball,
        version,
        reply(Response.json({ dist: { integrity: tarball.integrity } })),
      ),
    ).rejects.toThrow('missing npm provenance')
    await expect(
      alreadyPublished(
        tarball,
        version,
        reply(new Response(null, { status: 503 })),
      ),
    ).rejects.toThrow('HTTP 503')
  })
})
