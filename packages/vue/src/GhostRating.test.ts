import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostRatingExposed } from './ghost-rating'
import GhostRating from './GhostRating.vue'

type Props = InstanceType<typeof GhostRating>['$props']

interface Host {
  readonly element: Element
}

const radios = (host: Host) =>
  Array.from(
    host.element.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  )
const checked = (host: Host) =>
  radios(host)
    .filter((radio) => radio.checked)
    .map((radio) => radio.value)
const fills = (host: Host) =>
  Array.from(
    host.element.querySelectorAll<HTMLElement>('[data-part="item"]'),
    (item) => item.style.getPropertyValue('--ghost-rating-fill'),
  )
/** A click the way a browser does it, on a control that is in the document. */
const click = async (host: Host, step: number) => {
  radios(host)[step - 1]?.click()
  await nextTick()
}

describe('GhostRating', () => {
  const warn = vi.fn<(message: string) => void>()
  beforeEach(() => {
    warn.mockClear()
    vi.spyOn(console, 'warn').mockImplementation(warn)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })
  const render = (props: Props = {}, slots = {}) =>
    mount(GhostRating, { props, slots, attachTo: document.body })

  it('renders one named native radio per step in a named group', () => {
    const wrapper = render({
      id: 'score',
      class: 'mine',
      'aria-label': 'Service',
      'aria-describedby': 'hint',
      defaultValue: 2,
      required: true,
      invalid: true,
      form: 'external',
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'score',
      class: 'mine ghost-rating',
      role: 'radiogroup',
      'aria-label': 'Service',
      'aria-describedby': 'hint',
      'aria-required': 'true',
      'aria-invalid': 'true',
      'data-state': 'invalid',
    })
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(
      radios(wrapper).map((radio) => radio.getAttribute('aria-label')),
    ).toEqual([1, 2, 3, 4, 5].map((step) => `${String(step)} out of 5`))
    for (const radio of radios(wrapper)) {
      expect(radio.required).toBe(true)
      expect(radio.getAttribute('form')).toBe('external')
    }
    expect(new Set(radios(wrapper).map((radio) => radio.name)).size).toBe(1)
    expect(checked(wrapper)).toEqual(['2'])
    expect(fills(wrapper)).toEqual(['1', '1', '0', '0', '0'])
  })

  it('emits once per change and not when the score stays the same', async () => {
    const wrapper = render()
    await click(wrapper, 3)
    await click(wrapper, 3)
    await click(wrapper, 4)
    expect(wrapper.emitted('update:modelValue')).toEqual([[3], [4]])
    expect(checked(wrapper)).toEqual(['4'])
  })

  it('returns to the value of a parent that refuses the change', async () => {
    const wrapper = render({ modelValue: 2, clearable: true })
    await click(wrapper, 5)
    expect(wrapper.emitted('update:modelValue')).toEqual([[5]])
    expect(checked(wrapper)).toEqual(['2'])
    await click(wrapper, 2)
    expect(wrapper.emitted('update:modelValue')).toEqual([[5], [null]])
    expect(checked(wrapper)).toEqual(['2'])
    expect(fills(wrapper)).toEqual(['1', '1', '0', '0', '0'])
  })

  it('previews the hovered step without a commit, and not for touch', async () => {
    const wrapper = render(
      { defaultValue: 1 },
      { item: '<template #item="{ preview }">{{ preview }}</template>' },
    )
    const items = wrapper.findAll('[data-part="item"]')
    await items[3]?.trigger('pointerenter', { pointerType: 'touch' })
    expect(wrapper.attributes('data-preview')).toBeUndefined()
    await items[3]?.trigger('pointerenter', { pointerType: 'mouse' })
    expect(wrapper.attributes('data-preview')).toBe('')
    expect(fills(wrapper)).toEqual(['1', '1', '1', '1', '0'])
    expect(wrapper.text()).toContain('true')
    expect(checked(wrapper)).toEqual(['1'])
    await wrapper.trigger('pointerleave')
    expect(fills(wrapper)).toEqual(['1', '0', '0', '0', '0'])
    expect(wrapper.text()).not.toContain('true')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ disabled: true })
    await items[3]?.trigger('pointerenter', { pointerType: 'mouse' })
    expect(wrapper.attributes('data-preview')).toBeUndefined()
  })

  it('clears by click, Space, Delete and Backspace only with clearable', async () => {
    const wrapper = render({ defaultValue: 3 })
    const third = wrapper.get('input[value="3"]')
    const press = async (key: string, options = {}) => {
      await third.trigger('keydown', { key, ...options })
      await third.trigger('keyup', { key, ...options })
    }
    await click(wrapper, 3)
    for (const key of [' ', 'Delete', 'Backspace']) await press(key)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await wrapper.setProps({ clearable: true })
    await press('Delete', { ctrlKey: true })
    expect(checked(wrapper)).toEqual(['3'])
    const clears: (() => Promise<void>)[] = [
      () => click(wrapper, 3),
      () => press(' '),
      () => press('Delete'),
      () => press('Backspace'),
    ]
    for (const clear of clears) {
      await clear()
      expect(checked(wrapper)).toEqual([])
      expect(fills(wrapper)).toEqual(['0', '0', '0', '0', '0'])
      await press('Delete')
      await click(wrapper, 3)
      expect(checked(wrapper)).toEqual(['3'])
    }
    // One null and one 3 for each way, and none for Delete without a score.
    expect(wrapper.emitted('update:modelValue')).toEqual(
      clears.flatMap(() => [[null], [3]]),
    )
  })

  it('shows a read-only score as one image, fractions included', async () => {
    const wrapper = render({
      modelValue: 3.7,
      readonly: true,
      name: 'score',
      'aria-label': 'Average rating',
    })
    expect(wrapper.attributes()).toMatchObject({
      role: 'img',
      tabindex: '-1',
      'aria-label': 'Average rating, 3.7 out of 5',
      'data-state': 'readonly',
    })
    expect(fills(wrapper)).toEqual(['1', '1', '1', '0.7', '0'])
    expect(radios(wrapper)).toHaveLength(0)
    const hidden = wrapper.get<HTMLInputElement>('input[type="hidden"]')
    expect(hidden.attributes()).toMatchObject({ name: 'score', value: '3.7' })

    await wrapper.setProps({ modelValue: 3.6666 })
    expect(wrapper.attributes('aria-label')).toBe(
      'Average rating, 3.7 out of 5',
    )
    expect(hidden.element.value).toBe('3.6666')
    await wrapper.setProps({ modelValue: 9 })
    expect(fills(wrapper)).toEqual(['1', '1', '1', '1', '1'])
    await wrapper.setProps({ modelValue: -1 })
    expect(fills(wrapper)).toEqual(['0', '0', '0', '0', '0'])
    await wrapper.setProps({ modelValue: null, 'aria-label': undefined })
    expect(wrapper.attributes('aria-label')).toBe('Not rated')
    expect(hidden.element.disabled).toBe(true)
    expect(warn).not.toHaveBeenCalled()

    await wrapper.setProps({ modelValue: 4, 'aria-labelledby': 'heading' })
    const ids = wrapper.attributes('aria-labelledby')?.split(' ') ?? []
    expect(ids[0]).toBe('heading')
    expect(document.getElementById(ids[1] ?? '')?.textContent).toBe(
      '4 out of 5',
    )
    expect(wrapper.attributes('aria-label')).toBeUndefined()
  })

  it('shows and submits no score that has no step, and warns', async () => {
    const wrapper = render({ modelValue: null })
    let calls = 0
    for (const value of [3.5, 0, 6, -1, Number.NaN, Infinity]) {
      await wrapper.setProps({ modelValue: value })
      expect(checked(wrapper)).toEqual([])
      expect(fills(wrapper)).toEqual(['0', '0', '0', '0', '0'])
      calls += 1
      expect(warn).toHaveBeenCalledTimes(calls)
      expect(warn.mock.lastCall?.[0]).toContain('GHOST193')
    }
    await wrapper.setProps({ readonly: true })
    expect(wrapper.attributes('aria-label')).toBe('Not rated')
    expect(warn).toHaveBeenCalledTimes(calls + 1)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('follows max, and uses 5 with a warning for an unusable one', async () => {
    const wrapper = render({ defaultValue: 3, max: 10 })
    expect(radios(wrapper)).toHaveLength(10)
    await wrapper.setProps({ max: 2 })
    expect(checked(wrapper)).toEqual([])
    await wrapper.setProps({ max: 3 })
    expect(checked(wrapper)).toEqual(['3'])
    warn.mockClear()
    for (const max of [0, 11, 2.5, Number.NaN]) {
      await wrapper.setProps({ max })
      expect(radios(wrapper)).toHaveLength(5)
      expect(warn.mock.lastCall?.[0]).toContain('GHOST192')
    }
    expect(warn).toHaveBeenCalledTimes(4)
  })

  it('disables every radio, and keeps a disabled read-only score visible', async () => {
    const wrapper = render({ defaultValue: 3, disabled: true, name: 'score' })
    expect(radios(wrapper).every((radio) => radio.disabled)).toBe(true)
    expect(wrapper.attributes('data-state')).toBe('disabled')
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    await wrapper.setProps({ readonly: true })
    expect(wrapper.attributes('data-state')).toBe('disabled')
    expect(fills(wrapper)).toEqual(['1', '1', '1', '0', '0'])
    expect(wrapper.get('input').element.disabled).toBe(true)
  })

  it('submits the score and returns to the captured default on reset', async () => {
    const form = document.createElement('form')
    document.body.append(form)
    const value = ref<number | null>(1)
    const initial = ref(2)
    const wrapper = mount(
      defineComponent({
        setup: () => () => [
          h(GhostRating, { name: 'free', defaultValue: initial.value }),
          h(GhostRating, {
            name: 'bound',
            modelValue: value.value,
            'onUpdate:modelValue': (next: number | null) => {
              value.value = next
            },
          }),
        ],
      }),
      { attachTo: form },
    )
    const data = () =>
      [...new FormData(form)].map(
        ([name, value]) => `${name}=${value as string}`,
      )
    const all = wrapper.findAllComponents(GhostRating)
    const [free, bound] = all
    if (!free || !bound) throw new Error('Two ratings expected')
    expect(data()).toEqual(['free=2', 'bound=1'])
    await click(free, 5)
    await click(bound, 4)
    initial.value = 3
    await nextTick()
    expect(data()).toEqual(['free=5', 'bound=4'])

    const cancel = (event: Event) => {
      event.preventDefault()
    }
    form.addEventListener('reset', cancel)
    form.reset()
    await waitForFormResetDeferral()
    expect(data()).toEqual(['free=5', 'bound=4'])

    form.removeEventListener('reset', cancel)
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(data()).toEqual(['free=2'])
    expect(value.value).toBeNull()
    wrapper.unmount()
  })

  it('moves focus to the read-only root when a focused radio goes away', async () => {
    const wrapper = render({ defaultValue: 4 })
    const exposed = wrapper.vm as unknown as GhostRatingExposed
    exposed.focus()
    expect(document.activeElement).toBe(radios(wrapper)[3])
    await wrapper.setProps({ readonly: true })
    await nextTick()
    expect(document.activeElement).toBe(wrapper.element)
    expect(exposed.element).toBe(wrapper.element)

    // Without focus inside, nothing is taken.
    ;(document.activeElement as HTMLElement).blur()
    await wrapper.setProps({ readonly: false })
    await wrapper.setProps({ readonly: true })
    await nextTick()
    expect(document.activeElement).toBe(document.body)
    exposed.focus()
    expect(document.activeElement).toBe(document.body)
  })

  it('focuses the first radio without a score, and blurs', () => {
    const wrapper = render()
    const exposed = wrapper.vm as unknown as GhostRatingExposed
    exposed.focus()
    expect(document.activeElement).toBe(radios(wrapper)[0])
    exposed.blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('renders the same markup on the server and hydrates', async () => {
    const App = () =>
      h('div', [
        h(GhostRating, { defaultValue: 2, 'aria-label': 'Service' }),
        h(GhostRating, { modelValue: 3.5, readonly: true }),
      ])
    const html = await renderToString(createSSRApp(App))
    expect(html.match(/ checked/g)).toHaveLength(1)
    const container = document.createElement('div')
    container.innerHTML = html
    document.body.append(container)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    createSSRApp(App).mount(container)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
    expect(container.querySelector<HTMLInputElement>(':checked')?.value).toBe(
      '2',
    )
  })
})
