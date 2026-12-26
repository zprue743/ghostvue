/** @vitest-environment node */

import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'

import GhostMention from './GhostMention.vue'
import GhostMentionContent from './GhostMentionContent.vue'
import GhostMentionInput from './GhostMentionInput.vue'
import GhostMentionOption from './GhostMentionOption.vue'

it('renders the mention field and an empty live region without browser globals', async () => {
  expect(typeof document).toBe('undefined')

  const html = await renderToString(
    createSSRApp(() =>
      h(GhostMention, { defaultValue: '@ja' }, () => [
        h(GhostMentionInput, { 'aria-label': 'Note' }),
        h(GhostMentionContent, null, () =>
          h(GhostMentionOption, { value: '1', textValue: 'jamal' }),
        ),
      ]),
    ),
  )

  expect(html).toContain('<textarea')
  expect(html).toContain('@ja')
  expect(html).toMatch(/data-part="announcer"[^>]*>\s*<\/div>/)
  expect(html).not.toContain('role="option"')
})
