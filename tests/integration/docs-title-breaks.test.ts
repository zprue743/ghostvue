/** @vitest-environment node */

import { fileURLToPath } from 'node:url'

import {
  createMarkdownRenderer,
  type MarkdownEnv,
  type MarkdownRenderer,
} from 'vitepress'
import { beforeAll, describe, expect, it } from 'vitest'

import { useTitleBreaks } from '../../apps/docs/.vitepress/title-breaks'

describe('docs page titles', () => {
  const docsRoot = fileURLToPath(new URL('../../docs', import.meta.url))
  let md: MarkdownRenderer

  beforeAll(async () => {
    md = await createMarkdownRenderer(docsRoot, { config: useTitleBreaks })
  }, 60_000)

  it('can break a long component name between its parts', () => {
    expect(md.render('# GhostSegmentedControl')).toContain(
      'Ghost<wbr>Segmented<wbr>Control',
    )
  })

  it('leaves short names, other headings and text alone', () => {
    const html = md.render(
      '# GhostButton\n\n## GhostSegmentedControl\n\nGhostSegmentedControl',
    )

    expect(html).not.toContain('<wbr>')
  })

  it('keeps the title and the anchor of the page', () => {
    const env = { path: '', relativePath: '' } as MarkdownEnv
    const html = md.render('# GhostSegmentedControl spec', env)

    expect(env.title).toBe('GhostSegmentedControl spec')
    expect(html).toContain('id="ghostsegmentedcontrol-spec"')
  })
})
