/** @vitest-environment node */

import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { afterEach, describe, expect, it } from 'vitest'

import { loadRepositoryManifests } from '../../scripts/lib/accessibility-verification.js'
import {
  MATURITY_EXCEPTIONS_FILE,
  validatePageMaturity,
  validateRepositoryMaturity,
} from '../../scripts/lib/component-maturity.js'

const repositoryRoot = fileURLToPath(new URL('../..', import.meta.url))
const fixture = join(
  repositoryRoot,
  'tests/fixtures/component-maturity/mismatched',
)

const ITEM = 'packages/vue/manifests/ghost-fixture-item.manifest.json'
const THEMED = 'packages/themes/manifests/ghost-fixture.manifest.json'
const RELEASE = 'packages/vue/manifests/ghost-release.manifest.json'
const GUIDE = 'docs/components/fixture.md'

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

/**
 * A copy of the mismatched fixture that a test can correct. Its manifests are
 * checked in without the `.manifest.json` suffix, because other tests read
 * every file with that name as a real manifest. The examples are written here,
 * because linting covers every checked-in `.vue` file.
 */
async function copyFixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'ghost-maturity-'))
  directories.push(root)
  await cp(fixture, root, { recursive: true })
  for (const name of ['vue', 'themes']) {
    const directory = join(root, 'packages', name, 'manifests')
    for (const file of await readdir(directory))
      await rename(
        join(directory, file),
        join(directory, file.replace(/\.json$/u, '.manifest.json')),
      )
  }
  for (const [id, tags] of [
    ['fixture', '<GhostFixture><GhostFixtureItem /></GhostFixture>'],
    ['release', '<GhostRelease />'],
  ] as const) {
    await mkdir(join(root, 'examples', id), { recursive: true })
    await writeFile(
      join(root, 'examples', id, 'basic.vue'),
      `<template>${tags}</template>`,
    )
  }
  return root
}

async function check(root: string): Promise<string[]> {
  return validateRepositoryMaturity(root, await loadRepositoryManifests(root))
}

async function setStatus(
  root: string,
  file: string,
  status: string,
): Promise<void> {
  const path = join(root, file)
  const manifest = JSON.parse(await readFile(path, 'utf8')) as object
  await writeFile(path, JSON.stringify({ ...manifest, status }))
}

async function writeExceptions(
  root: string,
  exceptions: readonly object[],
): Promise<void> {
  const path = join(root, MATURITY_EXCEPTIONS_FILE)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, JSON.stringify({ exceptions }))
}

const itemException = {
  package: '@ghostvue/vue',
  component: 'GhostFixtureItem',
  status: 'experimental',
  reason: 'No example renders it on its own yet.',
}

/** Corrects everything in the fixture except the part. */
async function fixAllButTheItem(root: string): Promise<void> {
  await setStatus(root, THEMED, 'beta')
  await setStatus(root, RELEASE, 'beta')
  await writeFile(join(root, GUIDE), 'The component is `beta`.\n')
  await writeFile(
    join(root, 'docs/components/release.md'),
    'The component is `beta`.\n',
  )
}

describe('one maturity label per component family', () => {
  it('holds for every manifest, guide and review script in the repository', async () => {
    expect(await check(repositoryRoot)).toEqual([])
  })

  it('fails the mismatched fixture for its part, wrapper, guide and missing promotion evidence', async () => {
    const root = await copyFixture()
    const drift = (file: string) =>
      `${file}: status "experimental" differs from its root GhostFixture (packages/vue/manifests/ghost-fixture.manifest.json declares "beta"). Give it the root's status once its evidence allows it, or record the reason in ${MATURITY_EXCEPTIONS_FILE}.`

    expect(await check(root)).toEqual([
      `${RELEASE}: stable requires a passed manual interaction review in accessibility.verification.manual (found "not-reviewed")`,
      `${RELEASE}: stable requires a passed assistive-technology review in accessibility.verification.assistiveTechnology (found "not-reviewed")`,
      drift(ITEM),
      drift(THEMED),
      `${GUIDE}:3 says GhostFixture is \`experimental\`, but its @ghostvue/vue manifest declares "beta"`,
      `${GUIDE}:10 still mentions \`experimental\`, but GhostFixture is "beta"`,
    ])
  })

  it('passes once the labels agree', async () => {
    const root = await copyFixture()
    await fixAllButTheItem(root)
    await setStatus(root, ITEM, 'beta')
    expect(await check(root)).toEqual([])
  })

  it('accepts a recorded difference and rejects one without a reason', async () => {
    const root = await copyFixture()
    await fixAllButTheItem(root)
    await writeExceptions(root, [itemException])
    expect(await check(root)).toEqual([])

    await writeExceptions(root, [{ ...itemException, reason: ' ' }])
    expect(await check(root)).toEqual([
      `${MATURITY_EXCEPTIONS_FILE}: exceptions[0] (GhostFixtureItem) needs a "reason" that says why it differs from its root`,
    ])
  })

  it('rejects an exception that no longer describes a difference', async () => {
    const root = await copyFixture()
    await fixAllButTheItem(root)
    await setStatus(root, ITEM, 'beta')
    await writeExceptions(root, [itemException])
    expect(await check(root)).toEqual([
      `${MATURITY_EXCEPTIONS_FILE}: GhostFixtureItem (@ghostvue/vue) is not a part or themed wrapper that declares "experimental" below its root. Remove or update the exception.`,
    ])
  })

  it('does not let an exception lift a part above its root', async () => {
    const root = await copyFixture()
    await fixAllButTheItem(root)
    await setStatus(root, ITEM, 'stable')
    await writeExceptions(root, [{ ...itemException, status: 'stable' }])
    expect(await check(root)).toContain(
      `${ITEM}: stable cannot exceed the status of its root GhostFixture (packages/vue/manifests/ghost-fixture.manifest.json declares "beta")`,
    )
  })
})

describe('statuses a page states', () => {
  const statusOf = (name: string, packageName: string) =>
    name === 'GhostGrid'
      ? packageName === '@ghostvue/vue'
        ? 'beta'
        : 'experimental'
      : undefined
  const page = (markdown: string, root?: string) =>
    validatePageMaturity(markdown, {
      file: 'page.md',
      statusOf,
      ...(root === undefined ? {} : { root }),
    })

  it('checks a named component on a page without a root', () => {
    expect(page('`GhostGrid` is still `experimental`.')).toHaveLength(1)
    expect(page('`GhostGrid` (`@ghostvue/vue`, `stable`)')).toHaveLength(1)
    expect(page('`GhostGrid` (`@ghostvue/themes`, `experimental`)')).toEqual([])
    expect(page('`GhostGrid` is `beta`.')).toEqual([])
  })

  it('leaves later levels, plain words and unknown components alone', () => {
    expect(
      page(
        [
          'A review is due before it can become `stable`.',
          'The Reporting beta milestone is experimental.',
          '`GhostOther` is `experimental`.',
        ].join('\n'),
      ),
    ).toEqual([])
    expect(
      page('A review is due before it can become `stable`.', 'GhostGrid'),
    ).toEqual([])
  })
})
