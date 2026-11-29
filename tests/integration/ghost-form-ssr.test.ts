import { defineComponent, h, nextTick, reactive } from 'vue'
import { describe, expect, it } from 'vitest'

import type { StandardSchemaV1 } from '../../packages/vue/src/ghost-form'
import GhostField from '../../packages/vue/src/GhostField.vue'
import GhostFieldControl from '../../packages/vue/src/GhostFieldControl.vue'
import GhostFieldError from '../../packages/vue/src/GhostFieldError.vue'
import GhostFieldLabel from '../../packages/vue/src/GhostFieldLabel.vue'
import GhostForm from '../../packages/vue/src/GhostForm.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

const schema: StandardSchemaV1<{ email: string }> = {
  '~standard': {
    version: 1,
    vendor: 'ssr-test',
    validate(raw) {
      const data = raw as { email: string }
      return data.email.includes('@')
        ? { value: data }
        : { issues: [{ message: 'Enter a valid email.', path: ['email'] }] }
    },
  },
}

function formFixture(options: {
  initialIssues?: readonly StandardSchemaV1.Issue[]
  order?: 'canonical' | 'error-before-control'
}) {
  return defineComponent({
    setup() {
      const values = reactive({ email: 'bad' })
      const order = options.order ?? 'canonical'
      return () =>
        h(
          GhostForm,
          {
            schema,
            values,
            initialIssues: options.initialIssues,
          },
          () =>
            h(GhostField, { name: 'email' }, () => {
              const label = h(GhostFieldLabel, {}, () => 'Email')
              const control = h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h('input', { type: 'email', ...field }),
              })
              const error = h(GhostFieldError)
              return order === 'canonical'
                ? [label, control, error]
                : [label, error, control]
            }),
        )
    },
  })
}

describe('GhostForm SSR', () => {
  it('renders and hydrates an idle form with hidden errors and novalidate', async () => {
    await expectSsrHydration(formFixture({}), {
      assertServerHtml(html) {
        expect(html).toContain('data-ghost-form')
        expect(html).toContain('novalidate')
        expect(html).not.toContain('data-state="invalid"')
        expect(html).not.toContain('aria-invalid')
        expect(html).not.toContain('aria-busy')
        expect(html).toMatch(/data-part="error"[^>]*hidden/)
        expect(html).not.toMatch(/data-part="error"[^>]*role="alert"/)
      },
    })
  })

  it.each(['canonical', 'error-before-control'] as const)(
    'renders and hydrates initialIssues cleanly in %s order',
    async (order) => {
      await expectSsrHydration(
        formFixture({
          order,
          initialIssues: [{ message: 'Server email error', path: ['email'] }],
        }),
        {
          assertServerHtml(html) {
            expect(html).toContain('data-state="invalid"')
            expect(html).toContain('aria-invalid="true"')
            expect(html).toContain('role="alert"')
            expect(html).toContain('Server email error')
            expect(html).not.toContain('aria-describedby')
          },
        },
      )
      await nextTick()
    },
  )
})
