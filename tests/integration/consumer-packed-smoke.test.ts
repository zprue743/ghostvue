/** @vitest-environment node */

import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { parseConsumerPackedArgs } from '../../scripts/consumer-packed-smoke.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))

// GHO-217: install the packed publishable tarballs into Vite, Nuxt, and ESLint
// consumers outside the monorepo. CI runs the same script in `verify-build`
// (`pnpm verify:build`), so this file is listed in
// ciBuildCoveredIntegrationTestFiles.
describe('packed consumer smoke', () => {
  it('builds, mounts, server-renders, and lints against the packed tarballs', async () => {
    const before = new Set(
      (await readdir(tmpdir())).filter((name) =>
        name.startsWith('ghostvue-consumer-packed-'),
      ),
    )

    const output = execFileSync(
      'node',
      ['scripts/consumer-packed-smoke.mjs', '--ensure-built'],
      { cwd: root, encoding: 'utf8' },
    )
    expect(output).toContain(
      'Server consumer: @ghostvue/core installed alone without Vue',
    )
    // Prefix only: each release appends its components to this line.
    expect(output).toContain(
      'Vite + Vue consumer: production build of the documented setup emitted @layer ghostvue-theme base and calm CSS; mounted Field, Input, Select, Dialog, Drawer, and Toast in jsdom; submitted and reset CheckboxGroup, bare-multiple Select, fieldset, and input group forms',
    )
    expect(output).toContain(
      'Nuxt consumer: headless auto-imports built and server-rendered; themed opt-in resolves to @ghostvue/themes.',
    )
    expect(output).toContain(
      'ESLint consumer: invalid Ghost* usage flagged by all three rules; valid usage passes.',
    )

    const leaked = (await readdir(tmpdir())).filter(
      (name) =>
        name.startsWith('ghostvue-consumer-packed-') && !before.has(name),
    )
    expect(leaked).toEqual([])
  }, 600_000)
})

// `--only vite --keep <dir>` is a local iteration loop for the Vite fixture.
// These cases stop before packing, so they stay fast.
describe('packed consumer smoke options', () => {
  it('keeps the default run when no options are given', () => {
    expect(parseConsumerPackedArgs([], '/repo')).toEqual({
      ensureBuilt: false,
      only: null,
      keep: null,
    })
    expect(parseConsumerPackedArgs(['--ensure-built'], '/repo')).toEqual({
      ensureBuilt: true,
      only: null,
      keep: null,
    })
  })

  it('resolves a relative --keep directory for the Vite consumer', () => {
    expect(
      parseConsumerPackedArgs(['--only', 'vite', '--keep', 'scratch'], '/repo'),
    ).toEqual({ ensureBuilt: false, only: 'vite', keep: '/repo/scratch' })
  })

  it.each([
    [['--only', 'nuxt'], 'Unknown --only value "nuxt"'],
    [['--only'], '--only needs a consumer name'],
    [['--only', 'vite', '--keep'], '--keep needs a directory'],
    [['--keep', '--only', 'vite'], '--keep needs a directory'],
    [['--keep', 'scratch'], 'add --only vite'],
    [['--kep', 'scratch'], 'Unknown option "--kep"'],
  ])('rejects %j', (argv, message) => {
    expect(() => parseConsumerPackedArgs(argv, '/repo')).toThrow(message)
  })

  it('exits with a message and leaves a non-empty --keep directory alone', async () => {
    const keep = await mkdtemp(join(tmpdir(), 'ghostvue-keep-test-'))
    try {
      await writeFile(join(keep, 'note.txt'), 'mine\n')
      const result = spawnSync(
        'node',
        ['scripts/consumer-packed-smoke.mjs', '--only', 'vite', '--keep', keep],
        { cwd: root, encoding: 'utf8' },
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('is not empty')
      expect(await readdir(keep)).toEqual(['note.txt'])

      const usage = spawnSync(
        'node',
        ['scripts/consumer-packed-smoke.mjs', '--only', 'eslint'],
        { cwd: root, encoding: 'utf8' },
      )
      expect(usage.status).toBe(2)
      expect(usage.stderr).toContain('Unknown --only value "eslint"')
    } finally {
      await rm(keep, { recursive: true, force: true })
    }
  })
})
