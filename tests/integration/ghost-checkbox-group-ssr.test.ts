import { createSSRApp, defineComponent, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'

import { GhostCheckbox, GhostCheckboxGroup } from '../../packages/vue/src'

function createSsrApp(controlled: boolean) {
  return defineComponent({
    setup() {
      const selected = ['mentions', 'security']
      return () =>
        h(
          GhostCheckboxGroup,
          {
            ...(controlled
              ? { modelValue: selected }
              : { defaultValue: selected }),
            name: 'notifications',
          },
          {
            default: () => [
              h(GhostCheckbox, {
                id: 'sa',
                modelValue: false,
                indeterminate: true,
              }),
              h(GhostCheckbox, { id: 'm-mentions', value: 'mentions' }),
              h(GhostCheckbox, { id: 'm-digest', value: 'digest' }),
              h(GhostCheckbox, {
                id: 'm-security',
                value: 'security',
                disabled: true,
              }),
            ],
          },
        )
    },
  })
}

describe('GhostCheckboxGroup SSR and hydration', () => {
  it('renders deterministic checked, name, disabled, and mixed markup during SSR', async () => {
    for (const controlled of [true, false]) {
      const html = await renderToString(h(createSsrApp(controlled)))

      expect(html).toContain('class="ghost-checkbox-group"')
      expect(html).toContain('data-part="root"')
      expect(html).toContain('name="notifications"')
      expect(html).toContain('data-state="indeterminate"')
      expect(html).not.toContain('indeterminate="')

      const inputTag = (id: string) =>
        new RegExp(`<input[^>]*\\bid="${id}"[^>]*>`).exec(html)?.[0] ?? ''

      expect(inputTag('m-mentions')).toMatch(/\bchecked\b/)
      expect(inputTag('m-security')).toMatch(/\bchecked\b/)
      expect(inputTag('m-security')).toMatch(/\bdisabled\b/)
      expect(inputTag('m-digest')).not.toMatch(/\bchecked\b/)
    }
  })

  it('hydrates cleanly without mismatch warnings and reconciles indeterminate DOM state', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const html = await renderToString(h(createSsrApp(true)))
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)

    const app = createSSRApp(createSsrApp(true))
    app.mount(container)
    await nextTick()

    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()

    const sa = container.querySelector<HTMLInputElement>('#sa')
    const mentions = container.querySelector<HTMLInputElement>('#m-mentions')
    const digest = container.querySelector<HTMLInputElement>('#m-digest')
    const security = container.querySelector<HTMLInputElement>('#m-security')
    if (!sa || !mentions || !digest || !security) {
      throw new Error(
        'Expected all rendered checkbox inputs to exist after SSR mount',
      )
    }

    expect(sa.indeterminate).toBe(true)
    expect(mentions.checked).toBe(true)
    expect(digest.checked).toBe(false)
    expect(security.checked).toBe(true)
    expect(security.disabled).toBe(true)

    app.unmount()
    container.remove()
    warn.mockRestore()
    error.mockRestore()
  })
})
