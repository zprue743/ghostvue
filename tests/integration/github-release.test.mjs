/** @vitest-environment node */
import { execFileSync, spawnSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { beforeEach, expect, it, vi } from 'vitest'
import { createRelease, releaseNotes } from '../../scripts/github-release.mjs'

vi.mock('node:child_process', { spy: true })
vi.mock('node:fs/promises', { spy: true })

const sha = 'a'.repeat(40)
const release = {
  GITHUB_REF: 'refs/heads/release/0.1.x',
  GITHUB_REPOSITORY: 'zprue743/ghostvue',
  GITHUB_SHA: sha,
  GITHUB_RUN_ID: '123',
  EXPECTED_VERSION: '0.1.1',
}

beforeEach(() => {
  vi.resetAllMocks()
})

it('writes exact-version npm links and notes without promoting a patch release', async () => {
  vi.mocked(execFileSync).mockReturnValue('')
  vi.mocked(readFile).mockResolvedValue(
    '# Changelog\r\n\r\n## 0.1.1\r\n\r\n### Patch Changes\r\n\r\n- Fix the bug\r\n\r\n## 0.1.0\r\n\r\n- First release',
  )

  await createRelease(release)

  expect(execFileSync).toHaveBeenCalledTimes(2)
  const [command, args, options] = vi.mocked(execFileSync).mock.calls[1]
  expect(command).toBe('gh')
  expect(args).toEqual(
    expect.arrayContaining([
      'create',
      'v0.1.1',
      '--target',
      sha,
      '--latest=false',
    ]),
  )
  expect(options.input).toContain('actions/runs/123')
  expect(options.input).toContain('@ghostvue/vue/v/0.1.1')
  expect(options.input).toContain('@ghostvue/mcp/v/0.1.1')
  expect(options.input).toContain('- Fix the bug')
  expect(options.input).not.toContain('First release')
})

it('refuses a tag that points at another commit', async () => {
  vi.mocked(execFileSync).mockReturnValue(
    `${'b'.repeat(40)}\trefs/tags/v0.1.1\n`,
  )

  await expect(createRelease(release)).rejects.toThrow(
    'points to a different commit',
  )
  expect(execFileSync).toHaveBeenCalledTimes(1)
})

it('reuses an already published release at the verified commit', async () => {
  vi.mocked(execFileSync).mockReturnValue(`${sha}\trefs/tags/v0.1.1\n`)
  vi.mocked(spawnSync).mockReturnValue({
    status: 0,
    stdout: JSON.stringify({
      isDraft: false,
      url: 'https://example.com/release',
    }),
  })

  await createRelease(release)

  expect(execFileSync).toHaveBeenCalledTimes(1)
  expect(readFile).not.toHaveBeenCalled()
})

it('keeps a later maintenance line off the latest release badge', async () => {
  vi.mocked(execFileSync).mockReturnValue('')
  vi.mocked(readFile).mockResolvedValue(
    '# Changelog\n\n## 0.2.1\n\n### Patch Changes\n\n- Fix the alert\n\n## 0.2.0\n\n- Minor release',
  )

  await createRelease({
    ...release,
    GITHUB_REF: 'refs/heads/release/0.2.x',
    EXPECTED_VERSION: '0.2.1',
  })

  const [, args, options] = vi.mocked(execFileSync).mock.calls[1]
  expect(args).toEqual(
    expect.arrayContaining([
      'create',
      'v0.2.1',
      '--target',
      sha,
      '--latest=false',
    ]),
  )
  expect(options.input).toContain('- Fix the alert')
  expect(options.input).not.toContain('Minor release')
})

it.each([
  ['1.0.0-rc.1', ['--prerelease', '--latest=false']],
  ['1.0.0', ['--latest']],
])('marks %s from master with %j', async (version, flags) => {
  vi.mocked(execFileSync).mockReturnValue('')
  vi.mocked(readFile).mockResolvedValue(
    '# Changelog\n\n## 1.0.0\n\n### Major Changes\n\n- Stable\n\n## 1.0.0-rc.1\n\n### Patch Changes\n\n- Fix the candidate\n\n## 1.0.0-rc.0\n\n- First candidate',
  )

  await createRelease({
    ...release,
    GITHUB_REF: 'refs/heads/master',
    EXPECTED_VERSION: version,
  })

  const [, args, options] = vi.mocked(execFileSync).mock.calls[1]
  expect(args).toContain(`v${version}`)
  expect(
    args.filter((flag) => /^--(prerelease|latest)/.test(flag)).sort(),
  ).toEqual([...flags].sort())
  expect(options.input).toContain(`@ghostvue/vue/v/${version}`)
  expect(options.input).toContain(
    version === '1.0.0' ? '- Stable' : '- Fix the candidate',
  )
  expect(options.input).not.toContain('First candidate')
})

function notesFor(sections) {
  return releaseNotes({
    intro: 'Intro',
    packages: Object.entries(sections).map(([directory, section]) => ({
      name: `@ghostvue/${directory}`,
      directory,
      section,
    })),
    version: '0.9.0',
    changelogUrl: (directory) => `https://example.com/${directory}`,
  })
}

it('lists an entry shared by packages once and leaves out sibling bumps', () => {
  const notes = notesFor({
    vue: '### Minor Changes\n\n- abc: Add a tag\n\n  - with a detail\n\n### Patch Changes\n\n- def: Fix a menu\n- Updated dependencies [abc]\n  - @ghostvue/core@0.9.0',
    themes:
      '### Minor Changes\n\n- abc: Add a tag\n\n  - with a detail\n\n### Patch Changes\n\n- fed: Fix a color',
  })

  expect(notes).toBe(
    [
      'Intro',
      '## @ghostvue/vue',
      '[Install from npm](https://www.npmjs.com/package/@ghostvue/vue/v/0.9.0) · [Changelog](https://example.com/vue)',
      '### Minor Changes',
      '- abc: Add a tag',
      '  - with a detail',
      '  Also in `@ghostvue/themes`.',
      '### Patch Changes',
      '- def: Fix a menu',
      '## @ghostvue/themes',
      '[Install from npm](https://www.npmjs.com/package/@ghostvue/themes/v/0.9.0) · [Changelog](https://example.com/themes)',
      '### Patch Changes',
      '- fed: Fix a color\n',
    ].join('\n\n'),
  )
})

it('leaves out a sibling bump that Changesets lists without a heading', () => {
  const notes = notesFor({
    core: '### Patch Changes\n\n- abc: Fix a list',
    vue: '### Patch Changes\n\n- @ghostvue/core@0.9.0',
    nuxt: '### Patch Changes\n\n- @ghostvue/themes@0.9.0\n  - @ghostvue/vue@0.9.0',
  })

  expect(notes).toContain('- abc: Fix a list')
  expect(notes).not.toContain('- @ghostvue/')
})

it('links to the changelogs when the notes are too long for GitHub', () => {
  const notes = notesFor({
    vue: `### Minor Changes\n\n- ${'a'.repeat(125_000)}`,
  })

  expect(notes.length).toBeLessThan(1000)
  expect(notes).toContain('[Changelog](https://example.com/vue)')
})
