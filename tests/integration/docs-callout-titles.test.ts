/** @vitest-environment node */

import { fileURLToPath } from 'node:url'

import { createMarkdownRenderer, type MarkdownRenderer } from 'vitepress'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  CALLOUT_LABELS,
  useSentenceCaseAlertTitles,
} from '../../apps/docs/.vitepress/callout-titles'

/** Text of every rendered callout title, in document order. */
function titles(html: string): string[] {
  return [
    ...html.matchAll(
      /<(?:p class="custom-block-title"|summary)>([^<]*)<\/(?:p|summary)>/g,
    ),
  ].map((match) => match[1] ?? '')
}

describe('docs callout titles', () => {
  const docsRoot = fileURLToPath(new URL('../../docs', import.meta.url))
  let md: MarkdownRenderer

  beforeAll(async () => {
    md = await createMarkdownRenderer(docsRoot, {
      container: CALLOUT_LABELS,
      config: useSentenceCaseAlertTitles,
    })
  }, 60_000)

  it('gives GitHub alerts sentence-case default titles', () => {
    const page = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION']
      .map((type) => `> [!${type}]\n> Body.\n`)
      .join('\n')

    expect(titles(md.render(page))).toEqual([
      'Note',
      'Tip',
      'Important',
      'Warning',
      'Caution',
    ])
  })

  it('gives ::: containers sentence-case default titles', () => {
    const page = ['tip', 'info', 'warning', 'danger', 'details']
      .map((type) => `::: ${type}\nBody.\n:::\n`)
      .join('\n')

    expect(titles(md.render(page))).toEqual([
      'Tip',
      'Info',
      'Warning',
      'Danger',
      'Details',
    ])
  })

  it('keeps titles that authors write', () => {
    const page =
      '::: warning Consumers own uploads\nBody.\n:::\n\n' +
      '> [!WARNING] Pre-1.0 software\n> Body.\n'

    expect(titles(md.render(page))).toEqual([
      'Consumers own uploads',
      'Pre-1.0 software',
    ])
  })
})
