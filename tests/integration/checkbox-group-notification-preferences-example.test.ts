import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NotificationPreferences from '../../examples/checkbox-group/notification-preferences.vue'

type Wrapper = VueWrapper<InstanceType<typeof NotificationPreferences>>

function checkboxNamed(wrapper: Wrapper, name: string): HTMLInputElement {
  const label = wrapper
    .findAll('label')
    .find((candidate) => candidate.text() === name)
  if (!label) throw new Error(`No label named ${name}`)
  const id = label.attributes('for')
  if (!id) throw new Error(`Label ${name} is not associated`)
  const input = wrapper.find(`input[id="${id}"]`)
  if (!input.exists()) throw new Error(`No checkbox for ${name}`)
  return input.element as HTMLInputElement
}

async function mountPreferences(): Promise<Wrapper> {
  const wrapper = mount(NotificationPreferences, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

async function toggle(input: HTMLInputElement): Promise<void> {
  input.click()
  await flushPromises()
}

describe('checkbox-group/notification-preferences example', () => {
  it('starts with a mixed select-all derived from enabled options and a locked security alert', async () => {
    const wrapper = await mountPreferences()
    const all = checkboxNamed(wrapper, 'All project activity')
    expect(all.indeterminate).toBe(true)
    expect(all.checked).toBe(false)
    expect(all.dataset['state']).toBe('indeterminate')
    expect(wrapper.text()).toContain('2 of 3 on')

    const security = checkboxNamed(wrapper, 'Security alerts')
    expect(security.checked).toBe(true)
    expect(security.disabled).toBe(true)
    wrapper.unmount()
  })

  it('submits FormData.getAll("notifications") in DOM order excluding disabled options and restores defaults', async () => {
    const wrapper = await mountPreferences()
    const form = wrapper.get('form').element
    const all = checkboxNamed(wrapper, 'All project activity')
    const billing = checkboxNamed(wrapper, 'Billing receipts')

    await toggle(all)
    expect(all.checked).toBe(true)
    expect(all.indeterminate).toBe(false)

    await toggle(billing)
    await wrapper.get('form').trigger('submit')
    expect(new FormData(form).getAll('notifications')).toEqual([
      'mentions',
      'assignments',
      'digest',
      'billing',
    ])
    expect(wrapper.get('[role="status"]').text()).toBe('Saved 4 preferences.')

    const restore = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Restore defaults')
    await restore?.trigger('click')
    await flushPromises()
    expect(billing.checked).toBe(false)
    expect(checkboxNamed(wrapper, 'Weekly digest').checked).toBe(false)
    expect(all.indeterminate).toBe(true)
    wrapper.unmount()
  })
})
