import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, watch } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GhostInput } from '@ghostvue/vue'

import { waitForFormResetDeferral } from '../../packages/vue/src/form-reset'
import { expectSsrHydration } from '../support/ssr-hydration'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('GhostInput type="date"', () => {
  it('shows and emits ISO dates', async () => {
    const wrapper = mount(GhostInput, {
      props: { type: 'date', modelValue: '2026-03-15' },
    })
    const input = wrapper.get('input')
    expect(input.element.type).toBe('date')
    expect(input.element.value).toBe('2026-03-15')

    await input.setValue('2026-03-20')
    expect(wrapper.emitted('update:modelValue')).toEqual([['2026-03-20']])

    await wrapper.setProps({ modelValue: '2027-11-05' })
    expect(input.element.value).toBe('2027-11-05')
    await wrapper.setProps({ modelValue: '' })
    expect(input.element.value).toBe('')
  })

  it('shows the date again when the parent refuses a change', async () => {
    const wrapper = mount(GhostInput, {
      attachTo: document.body,
      props: { type: 'date', modelValue: '2026-03-15' },
    })
    const input = wrapper.get('input')
    input.element.value = ''
    await input.trigger('input')
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toEqual([['']])
    expect(input.element.value).toBe('2026-03-15')
  })

  // Firefox drops the parts of a half-typed date when the attribute changes.
  it('leaves the value attribute and an unchanged value alone on every render', async () => {
    const wrapper = mount(GhostInput, {
      props: {
        type: 'date' as const,
        modelValue: '2026-03-15',
        'onUpdate:modelValue': (modelValue: string) =>
          wrapper.setProps({ modelValue }),
      },
    })
    const input = wrapper.get('input')
    const setAttribute = vi.spyOn(input.element, 'setAttribute')
    const setValue = vi.spyOn(input.element, 'value', 'set')

    input.element.value = ''
    setValue.mockClear()
    await input.trigger('input')
    await wrapper.setProps({ invalid: true })
    await nextTick()

    expect(wrapper.props('modelValue')).toBe('')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(setAttribute.mock.calls.map(([name]) => name)).not.toContain('value')
    expect(setValue).not.toHaveBeenCalled()
  })

  it('does not write a model that is no ISO date over an empty field', async () => {
    const wrapper = mount(GhostInput, {
      props: { type: 'date', modelValue: '2026-03-15T00:00:00Z' },
    })
    const input = wrapper.get('input')
    expect(input.element.value).toBe('')
    const setValue = vi.spyOn(input.element, 'value', 'set')
    await wrapper.setProps({ invalid: true })
    expect(setValue).not.toHaveBeenCalled()

    // It still replaces a date that is on screen.
    await wrapper.setProps({ modelValue: '2026-03-15' })
    expect(input.element.value).toBe('2026-03-15')
    await wrapper.setProps({ modelValue: 'soon' })
    expect(input.element.value).toBe('')
  })

  it('has the new date in the field when a post-flush watcher runs', async () => {
    const model = ref('2026-03-15')
    const seen: string[] = []
    const wrapper = mount(
      defineComponent(() => {
        watch(
          model,
          () => {
            seen.push(wrapper.get('input').element.value)
          },
          { flush: 'post' },
        )
        return () => h(GhostInput, { type: 'date', modelValue: model.value })
      }),
    )
    model.value = '2027-11-05'
    await nextTick()
    expect(seen).toEqual(['2027-11-05'])
  })

  it('renders the date on the server and hydrates without a warning', async () => {
    await expectSsrHydration(
      defineComponent(
        () => () =>
          h('div', [
            h(GhostInput, { type: 'date', modelValue: '2026-03-15' }),
            h(GhostInput, { type: 'date', defaultValue: '2026-04-20' }),
          ]),
      ),
      {
        assertServerHtml: (html) => {
          expect(html).toContain(' value="2026-03-15"')
          expect(html).toContain(' value="2026-04-20"')
        },
        assertHydrated: (container) => {
          const values = [...container.querySelectorAll('input')].map(
            (input) => input.value,
          )
          expect(values).toEqual(['2026-03-15', '2026-04-20'])
        },
      },
    )
  })

  it.each([
    ['uncontrolled', undefined],
    ['controlled', '2026-05-01'],
  ])('a form reset returns to the default date, %s', async (_, start) => {
    const model = ref(start)
    const wrapper = mount(
      () =>
        h('form', [
          h(GhostInput, {
            type: 'date',
            defaultValue: '2026-03-15',
            ...(model.value === undefined ? {} : { modelValue: model.value }),
            'onUpdate:modelValue': (next: string) => {
              if (model.value !== undefined) model.value = next
            },
          }),
        ]),
      { attachTo: document.body },
    )
    const input = wrapper.get('input')
    await input.setValue('2026-06-02')
    expect(input.element.value).toBe('2026-06-02')

    wrapper.get('form').element.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(input.element.value).toBe('2026-03-15')
    if (start !== undefined) expect(model.value).toBe('2026-03-15')
    wrapper.unmount()
  })

  it('keeps the model on screen when the type changes', async () => {
    const wrapper = mount(GhostInput, {
      props: {
        type: 'text',
        defaultValue: '2026-03-15',
      },
    })
    const input = wrapper.get('input')
    await input.setValue('2026-06-02')

    await wrapper.setProps({ type: 'date' })
    expect(input.element.value).toBe('2026-06-02')
    await input.setValue('2026-07-04')
    await wrapper.setProps({ type: 'text' })
    expect(input.element.value).toBe('2026-07-04')
  })
})
