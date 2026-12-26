import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'

import { GhostAlertDialog } from '../../packages/themes/src/ghost-alert-dialog'
import { GhostDialogTrigger } from '../../packages/themes/src/ghost-dialog-trigger'

const texts = {
  title: 'Delete workspace?',
  description: 'This cannot be undone.',
  confirmLabel: 'Delete workspace',
  action: () => undefined,
}

const surface = () =>
  document.querySelector<HTMLElement>('.ghost-alert-dialog-content')

afterEach(() => {
  document.body.innerHTML = ''
})

describe('themed GhostAlertDialog', () => {
  it('themes the portaled surface, its buttons and the backdrop', async () => {
    const wrapper = mount(GhostAlertDialog, {
      attachTo: document.body,
      props: { ...texts, defaultOpen: true },
      attrs: { class: 'mine' },
    })
    await nextTick()
    expect([...(surface()?.classList ?? [])].sort()).toEqual([
      'ghost-alert-dialog-content',
      'ghost-dialog-content',
      'ghost-themed-scope',
      'mine',
    ])
    expect(surface()?.dataset['themed']).toBe('')
    expect(surface()?.querySelectorAll('.ghost-button')).toHaveLength(2)
    expect(
      document
        .querySelector('.ghost-alert-dialog-overlay')
        ?.getAttribute('data-themed'),
    ).toBe('')

    // Danger is the default, so it has no attribute.
    expect(surface()?.dataset['tone']).toBeUndefined()
    await wrapper.setProps({ tone: 'accent' })
    expect(surface()?.dataset['tone']).toBe('accent')
    wrapper.unmount()
  })

  it('forwards the slots, the model and cancel', async () => {
    const wrapper = mount(GhostAlertDialog, {
      attachTo: document.body,
      props: texts,
      slots: {
        trigger: ({ open }: { open: boolean }) =>
          h(GhostDialogTrigger, () => `Open: ${String(open)}`),
        default: ({ pending }: { pending: boolean }) =>
          h('p', { id: 'body' }, `Pending: ${String(pending)}`),
      },
    })
    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.text()).toBe('Open: false')
    await trigger.trigger('click')
    expect(trigger.text()).toBe('Open: true')
    expect(document.querySelector('#body')?.textContent).toBe('Pending: false')
    surface()?.querySelector<HTMLElement>('[data-part="cancel"]')?.click()
    await nextTick()
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.emitted('update:open')).toEqual([[true], [false]])
    wrapper.unmount()
  })
})
