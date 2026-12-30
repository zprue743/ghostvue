/** @vitest-environment node */

import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'

import { afterEach, describe, expect, it, vi } from 'vitest'

import vitepressConfig from '../../apps/docs/.vitepress/config'
import { docsHeadTags } from '../../apps/docs/.vitepress/head-tags'
import studioVersion from '../../apps/docs/.vitepress/theme/theme-studio/files/studio-version.data'

describe('docs hosting', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    { target: 'production', expectedScripts: 1 },
    { target: 'preview', expectedScripts: 0 },
    { target: 'development', expectedScripts: 0 },
    { target: undefined, expectedScripts: 0 },
  ])(
    'includes Web Analytics only in production ($target)',
    ({ target, expectedScripts }) => {
      vi.stubEnv('VERCEL_ENV', target)

      const analytics = docsHeadTags([]).filter(
        ([tag, attributes]) =>
          tag === 'script' &&
          attributes['src'] === '/_vercel/insights/script.js',
      )

      expect(analytics).toHaveLength(expectedScripts)
    },
  )

  it('keeps what is after # in an address out of Web Analytics', () => {
    vi.stubEnv('VERCEL_ENV', 'production')
    const scripts = docsHeadTags([]).filter(([tag]) => tag === 'script')
    const [setup = '', ...later] = scripts.map((script) => script[2])
    // Before the script that reads the queue.
    expect(later).toEqual([undefined])

    interface Page {
      vaq?: ArrayLike<unknown>[]
    }
    const page: Page = {}
    runInNewContext(setup, { window: page })
    const [[command, redact] = []] = (page.vaq ?? []).map((call) =>
      Array.from(call),
    )
    expect(command).toBe('beforeSend')
    expect(
      (redact as (event: object) => object)({
        type: 'pageview',
        url: 'https://ghostvue.dev/themes/studio?a=1#theme=eyJ',
      }),
    ).toEqual({
      type: 'pageview',
      url: 'https://ghostvue.dev/themes/studio?a=1',
    })
  })

  it('knows whether npm has the generator of Theme Studio', () => {
    const { label, released, unreleased } = studioVersion.load()
    expect(released).toMatch(/^\d+\.\d+\.\d+/)
    expect(label).toBe(
      unreleased ? `${released} with unreleased changes` : released,
    )
  })

  it('preloads only the Latin heading face from the build assets', () => {
    const font = '/assets/schibsted-grotesk-latin-wght-normal.Bb8VGrTG.woff2'
    const head = docsHeadTags([
      '/assets/schibsted-grotesk-latin-ext-wght-normal.C1a2b3c4.woff2',
      font,
      '/assets/ibm-plex-mono-latin-400-normal.DMJ8VG8y.woff2',
    ])

    expect(head).toEqual([
      [
        'link',
        {
          rel: 'preload',
          href: font,
          as: 'font',
          type: 'font/woff2',
          crossorigin: '',
        },
      ],
    ])
    expect(docsHeadTags([])).toEqual([])
  })

  it('enables Vercel cleanUrls, PR preview deploys, and permanent redirects', async () => {
    const raw = await readFile(
      resolve(process.cwd(), 'apps/docs/vercel.json'),
      'utf8',
    )

    // The /agents/* entries keep links to pages that moved under
    // /contributing/ and /tooling/ working.
    expect(JSON.parse(raw)).toEqual({
      cleanUrls: true,
      redirects: [
        {
          source: '/components/:slug-spec',
          destination: '/specs/:slug',
          permanent: true,
        },
        ...[
          ['/agents/AGENT_GUIDE', '/contributing/workflow'],
          ['/agents/ARCHITECTURE_RULES', '/contributing/architecture-rules'],
          ['/agents/TESTING_RULES', '/contributing/testing-rules'],
          ['/agents/COMPONENT_WORKFLOW', '/contributing/component-gate'],
          ['/agents/EVAL_HARNESS', '/tooling/eval-harness'],
        ].map(([source, destination]) => ({
          source,
          destination,
          permanent: true,
        })),
      ],
    })
  })

  it('keeps a GitHub forwarding page for existing component-gate links', async () => {
    const legacyPage = 'agents/COMPONENT_WORKFLOW.md'
    const source = await readFile(
      resolve(process.cwd(), 'docs', legacyPage),
      'utf8',
    )

    expect(source).toContain('../contributing/component-gate.md')
    expect(vitepressConfig.srcExclude).toContain(legacyPage)
  })

  it('rewrites the ADR README and component specs onto /specs/* URLs', () => {
    expect(vitepressConfig.rewrites).toMatchObject({
      'adr/README.md': 'adr/index.md',
      'components/button-spec.md': 'specs/button.md',
    })
    expect(Object.keys(vitepressConfig.rewrites)).toContain(
      'components/tooltip-provider-spec.md',
    )
  })
})
