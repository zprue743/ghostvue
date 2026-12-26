import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostColorPicker,
  GhostColorPickerContent,
  GhostColorPickerPanel,
  GhostColorPickerTrigger,
  GhostDialog,
  GhostDialogContent,
  type GhostColorPickerPartExposed,
} from '../../packages/themes/src/index'

const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 20))
  await nextTick()
}

describe('themed GhostColorPicker', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('styles the field like a select, and the portaled content', async () => {
    const trigger = ref<GhostColorPickerPartExposed | null>(null)
    const content = ref<GhostColorPickerPartExposed | null>(null)
    const panel = ref<GhostColorPickerPartExposed | null>(null)
    const wrapper = mount(
      () =>
        h(GhostColorPicker, { defaultValue: '#0a0' }, () => [
          h(GhostColorPickerTrigger, {
            ref: trigger,
            class: 'mine',
            size: 'sm',
            block: true,
            'aria-label': 'Paint',
          }),
          h(GhostColorPickerContent, { ref: content, class: 'popup' }, () =>
            h(GhostColorPickerPanel, { ref: panel, class: 'controls' }),
          ),
        ]),
      { attachTo: document.body },
    )
    const field = wrapper.get<HTMLElement>('.ghost-select-trigger.mine')
    expect(field.classes()).toContain('ghost-color-picker-trigger')
    expect(field.attributes()).toMatchObject({
      'data-themed': '',
      'data-size': 'sm',
      'data-block': '',
    })
    expect(field.text()).toBe('#0a0')
    // The recipe of the swatch applies only inside a scope.
    expect(
      field.find('.ghost-color-swatch').element.closest('.ghost-themed-scope'),
    ).toBe(field.element)
    expect(trigger.value?.element).toBe(field.element)
    expect(content.value?.element).toBeNull()

    await field.trigger('click')
    await settle()
    const popup = document.querySelector<HTMLElement>(
      'body > .ghost-popover-content.ghost-color-picker-content.popup',
    )
    expect(content.value?.element).toBe(popup)
    expect(popup?.hasAttribute('data-themed')).toBe(true)
    expect(panel.value?.element).toBe(
      popup?.querySelector('.ghost-themed-scope > .controls'),
    )
    wrapper.unmount()
    expect(document.querySelector('.ghost-color-picker-content')).toBeNull()
  })

  it('closes before the dialog around it, and gives focus back', async () => {
    const wrapper = mount(
      () =>
        h(GhostDialog, { defaultOpen: true }, () =>
          h(GhostDialogContent, { 'aria-label': 'Edit label' }, () =>
            h(GhostColorPicker, null, () => [
              h(GhostColorPickerTrigger, { 'aria-label': 'Paint' }),
              h(GhostColorPickerContent, null, () => h(GhostColorPickerPanel)),
            ]),
          ),
        ),
      { attachTo: document.body },
    )
    await settle()
    const field = document.querySelector<HTMLElement>('[role="combobox"]')
    field?.click()
    await settle()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Hue')
    const escape = () =>
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      )
    escape()
    await settle()
    expect(document.querySelector('.ghost-color-picker-content')).toBeNull()
    expect(document.activeElement).toBe(field)
    escape()
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    wrapper.unmount()
  })
})
