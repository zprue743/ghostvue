/** @vitest-environment jsdom */

import { defineComponent, h, type Component } from 'vue'
import { describe, expect, it } from 'vitest'

import * as headless from '../../packages/vue/src/index'
import * as themed from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

function composer(
  parts: typeof headless | typeof themed,
  props: Record<string, unknown>,
) {
  return h(parts.GhostPromptComposer as Component, props, () => [
    h(parts.GhostPromptComposerInput as Component, { 'aria-label': 'Message' }),
    h(parts.GhostFileUploadTrigger as Component, null, () => 'Attach'),
    h(parts.GhostPromptComposerStop as Component),
    h(parts.GhostPromptComposerSubmit as Component),
  ])
}

const fixture = (props: Record<string, unknown>) =>
  defineComponent({
    setup: () => () =>
      h('div', [composer(headless, props), composer(themed, props)]),
  })

describe('GhostPromptComposer SSR hydration', () => {
  it.each([
    ['empty', {}, { stop: 0, blocked: true, text: '' }],
    [
      'with a draft',
      { defaultValue: 'Hello\nthere', attachments: true },
      { stop: 0, blocked: false, text: 'Hello\nthere' },
    ],
    [
      'busy',
      { modelValue: 'Next', busy: true },
      { stop: 1, blocked: true, text: 'Next' },
    ],
    [
      'disabled',
      { modelValue: 'Next', disabled: true },
      { stop: 0, blocked: false, text: 'Next' },
    ],
  ])('hydrates %s', async (_name, props, expected) => {
    await expectSsrHydration(fixture(props), {
      assertServerHtml: (html) => {
        const page = new DOMParser().parseFromString(html, 'text/html')
        const forms = page.querySelectorAll('form')
        expect(forms).toHaveLength(2)
        for (const form of forms) {
          expect(form.querySelector('textarea')?.value).toBe(expected.text)
          expect(form.querySelectorAll('[data-part="stop"]')).toHaveLength(
            expected.stop,
          )
          const submit = form.querySelector('button[type="submit"]')
          expect(submit?.getAttribute('aria-disabled')).toBe(
            expected.blocked ? 'true' : null,
          )
          expect(submit?.hasAttribute('disabled')).toBe('disabled' in props)
        }
      },
    })
  })
})
