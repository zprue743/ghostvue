import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, ref, type Ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostStepper from './GhostStepper.vue'
import type {
  GhostStepperExposed,
  GhostStepperStep,
  GhostStepperStepContext,
} from './ghost-stepper'

const booking = (
  completed: readonly string[] = [],
  extra: Partial<Record<string, Partial<GhostStepperStep>>> = {},
): GhostStepperStep[] =>
  [
    { value: 'dates', label: 'Dates', description: 'Check-in and check-out' },
    { value: 'guests', label: 'Guests' },
    { value: 'room', label: 'Room' },
    { value: 'contact', label: 'Contact' },
    { value: 'review', label: 'Review' },
  ].map((step) => ({
    ...step,
    completed: completed.includes(step.value),
    ...extra[step.value],
  }))

/** Accessible name from the trigger's own text, the way browsers join it. */
const names = (wrapper: Pick<VueWrapper, 'findAll'>) =>
  wrapper.findAll('[data-part="trigger"]').map((trigger) => trigger.text())

const triggerAt = (wrapper: Pick<VueWrapper, 'findAll'>, index: number) => {
  const trigger = wrapper.findAll('[data-part="trigger"]')[index]
  if (!trigger) throw new Error(`no trigger ${String(index)}`)
  return trigger
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('GhostStepper', () => {
  it('renders nav > ol > li > button with root hooks', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps: booking(), modelValue: 'dates' },
    })
    const nav = wrapper.get('nav')
    expect(nav.attributes()).toMatchObject({
      'aria-label': 'Steps',
      class: 'ghost-stepper',
      'data-ghost-stepper': '',
      'data-part': 'root',
      'data-orientation': 'horizontal',
      'data-navigation': 'linear',
    })
    expect(nav.attributes('data-disabled')).toBeUndefined()
    const list = nav.get(':scope > ol')
    expect(list.attributes('aria-label')).toBeUndefined()
    expect(list.findAll(':scope > li')).toHaveLength(5)
    for (const item of list.findAll(':scope > li')) {
      const trigger = item.get(':scope > button')
      expect(trigger.attributes('type')).toBe('button')
    }
  })

  it('builds accessible names from position, label and status text', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates', 'guests'], { guests: { invalid: true } }),
        modelValue: 'room',
        ariaLabel: 'Booking steps',
      },
    })
    expect(names(wrapper)).toEqual([
      '✓Step 1 of 5, Dates, Completed',
      '!Step 2 of 5, Guests, Has errors',
      '3Step 3 of 5, Room',
      '4Step 4 of 5, Contact',
      '5Step 5 of 5, Review',
    ])
    // The indicator is decoration, outside the accessibility tree.
    for (const indicator of wrapper.findAll('[data-part="indicator"]')) {
      expect(indicator.attributes('aria-hidden')).toBe('true')
    }
    const hidden = wrapper.findAll(
      '[data-part="position"], [data-part="status"]',
    )
    for (const part of hidden) {
      expect(part.attributes('style')).toContain('clip-path: inset(50%)')
    }
  })

  it('announces an invalid current step and uses custom labels', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates'], { dates: { invalid: true } }),
        modelValue: 'dates',
        getPositionLabel: (position: number, count: number) =>
          `Étape ${String(position)} sur ${String(count)}`,
        completeLabel: 'Terminé',
        invalidLabel: 'Contient des erreurs',
      },
    })
    expect(names(wrapper)[0]).toBe(
      '!Étape 1 sur 5, Dates, Contient des erreurs',
    )

    const complete = mount(GhostStepper, {
      props: {
        steps: booking(['dates']),
        modelValue: 'guests',
        completeLabel: 'Terminé',
      },
    })
    expect(names(complete).slice(0, 2)).toEqual([
      '✓Step 1 of 5, Dates, Terminé',
      '2Step 2 of 5, Guests',
    ])
  })

  it('marks only the current step and disables unreachable steps natively', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps: booking(['dates']), modelValue: 'dates' },
    })
    const triggers = wrapper.findAll('[data-part="trigger"]')
    expect(triggers.map((t) => t.attributes('aria-current'))).toEqual([
      'step',
      undefined,
      undefined,
      undefined,
      undefined,
    ])
    expect(triggers.map((t) => t.attributes('disabled'))).toEqual([
      undefined,
      undefined,
      '',
      '',
      '',
    ])
    expect(triggers.map((t) => t.attributes('aria-disabled'))).toEqual(
      Array(5).fill(undefined),
    )
  })

  it('renders state hooks on items and triggers', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates', 'guests'], {
          guests: { invalid: true },
          review: { disabled: true },
        }),
        modelValue: 'dates',
      },
    })
    const items = wrapper.findAll('li')
    expect(items.map((item) => item.attributes('data-state'))).toEqual([
      'current',
      'complete',
      'incomplete',
      'incomplete',
      'incomplete',
    ])
    expect(items[0]?.attributes('data-completed')).toBe('')
    expect(items[1]?.attributes('data-invalid')).toBe('')
    expect(items[4]?.attributes('data-disabled')).toBe('')
    expect(items.map((item) => item.attributes('data-navigable'))).toEqual([
      '',
      '',
      '',
      undefined,
      undefined,
    ])
    expect(triggerAt(wrapper, 1).attributes('data-invalid')).toBe('')
    expect(triggerAt(wrapper, 0).attributes('data-state')).toBe('current')
  })

  it('links the description with aria-describedby and omits empty ones', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps: booking(), modelValue: 'dates' },
    })
    const description = wrapper.get('[data-part="description"]')
    expect(wrapper.findAll('[data-part="description"]')).toHaveLength(1)
    expect(description.text()).toBe('Check-in and check-out')
    expect(description.element.parentElement?.tagName).toBe('LI')
    expect(triggerAt(wrapper, 0).attributes('aria-describedby')).toBe(
      description.attributes('id'),
    )
    expect(triggerAt(wrapper, 1).attributes('aria-describedby')).toBeUndefined()
  })

  it('renders separators between items only', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps: booking(), modelValue: 'dates' },
      slots: { separator: () => h('i', 'line') },
    })
    const items = wrapper.findAll('li')
    expect(
      items.map((item) => item.find('[data-part="separator"]').exists()),
    ).toEqual([true, true, true, true, false])
    expect(
      wrapper.get('[data-part="separator"]').attributes('aria-hidden'),
    ).toBe('true')
    expect(wrapper.get('[data-part="separator"]').text()).toBe('line')

    const single = mount(GhostStepper, {
      props: { steps: [{ value: 'only', label: 'Only' }] },
    })
    expect(names(single)).toEqual(['1Step 1 of 1, Only'])
    expect(single.find('[data-part="separator"]').exists()).toBe(false)
  })

  it('passes the typed context to slots, including extra fields', () => {
    const steps = [
      { value: 'a', label: 'Alpha', icon: 'α', completed: true },
      { value: 'b', label: 'Beta', icon: 'β' },
    ]
    type Context = GhostStepperStepContext<(typeof steps)[number]>
    const wrapper = mount(GhostStepper<(typeof steps)[number]>, {
      props: { steps, modelValue: 'b' },
      slots: {
        indicator: (context: Context) =>
          `${context.step.icon}:${context.state}`,
        label: (context: Context) =>
          `${context.step.label} (${String(context.position)}/${String(context.count)})`,
        description: (context: Context) =>
          context.navigable ? 'open' : 'locked',
      },
    })
    expect(
      wrapper.findAll('[data-part="indicator"]').map((part) => part.text()),
    ).toEqual(['α:complete', 'β:current'])
    expect(
      wrapper.findAll('[data-part="label"]').map((part) => part.text()),
    ).toEqual(['Alpha (1/2)', 'Beta (2/2)'])
    expect(
      wrapper.findAll('[data-part="description"]').map((part) => part.text()),
    ).toEqual(['open', 'open'])
  })

  it('emits once on activation and changes state only when uncontrolled', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(),
        navigation: 'free',
        'onUpdate:modelValue': onUpdate,
      },
    })
    expect(onUpdate).not.toHaveBeenCalled()
    await triggerAt(wrapper, 2).trigger('click')
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith('room')
    expect(triggerAt(wrapper, 2).attributes('aria-current')).toBe('step')

    // Activating the current step does nothing.
    await triggerAt(wrapper, 2).trigger('click')
    expect(onUpdate).toHaveBeenCalledTimes(1)
  })

  it('waits for the parent in controlled mode and stays put when it rejects', async () => {
    const current = ref('dates')
    const accept = ref(false)
    const onUpdate = vi.fn((value: string) => {
      if (accept.value) current.value = value
    })
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostStepper, {
            steps: booking(['dates']),
            modelValue: current.value,
            'onUpdate:modelValue': onUpdate,
          }),
      }),
    )
    await triggerAt(wrapper, 1).trigger('click')
    expect(onUpdate).toHaveBeenCalledExactlyOnceWith('guests')
    expect(triggerAt(wrapper, 0).attributes('aria-current')).toBe('step')

    accept.value = true
    await triggerAt(wrapper, 1).trigger('click')
    expect(triggerAt(wrapper, 1).attributes('aria-current')).toBe('step')
    expect(onUpdate).toHaveBeenCalledTimes(2)
  })

  it('never emits for prop changes, including a programmatic move to a disabled step', async () => {
    const onUpdate = vi.fn()
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(),
        modelValue: 'dates',
        'onUpdate:modelValue': onUpdate,
      },
    })
    await wrapper.setProps({
      modelValue: 'review',
      steps: booking([], { review: { disabled: true } }),
    })
    expect(triggerAt(wrapper, 4).attributes('aria-current')).toBe('step')
    expect(triggerAt(wrapper, 4).attributes('disabled')).toBe('')
    await wrapper.setProps({ navigation: 'free', disabled: true })
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('follows steps updates: insert, remove, reorder, replace and reactive mutation', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const steps = reactive(booking(['dates']))
    const wrapper = mount(GhostStepper, {
      props: { steps, modelValue: 'guests' },
    })
    const labels = () =>
      wrapper.findAll('[data-part="label"]').map((label) => label.text())

    steps.splice(1, 0, { value: 'extras', label: 'Extras' })
    await nextTick()
    expect(labels()).toEqual([
      'Dates',
      'Extras',
      'Guests',
      'Room',
      'Contact',
      'Review',
    ])
    expect(names(wrapper)[2]).toBe('3Step 3 of 6, Guests')
    // Extras is the new frontier; Guests stays reachable as an earlier step.
    expect(triggerAt(wrapper, 1).attributes('disabled')).toBeUndefined()

    steps.reverse()
    await nextTick()
    expect(labels()[0]).toBe('Review')
    expect(triggerAt(wrapper, 3).attributes('aria-current')).toBe('step')

    // Removing the current step leaves no step current, with no repair emit.
    const guests = steps.findIndex((step) => step.value === 'guests')
    steps.splice(guests, 1)
    await nextTick()
    expect(wrapper.find('[aria-current]').exists()).toBe(false)

    await wrapper.setProps({ steps: booking(), modelValue: 'dates' })
    expect(names(wrapper)[0]).toBe('1Step 1 of 5, Dates')

    const fresh = reactive(booking())
    await wrapper.setProps({ steps: fresh })
    const first = fresh[0] as { completed?: boolean; invalid?: boolean }
    first.invalid = true
    await nextTick()
    expect(names(wrapper)[0]).toBe('!Step 1 of 5, Dates, Has errors')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('renders a disabled root with states and aria-current intact', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates']),
        modelValue: 'guests',
        disabled: true,
      },
    })
    expect(wrapper.get('nav').attributes('data-disabled')).toBe('')
    const triggers = wrapper.findAll('[data-part="trigger"]')
    expect(triggers.every((t) => t.attributes('disabled') === '')).toBe(true)
    expect(triggerAt(wrapper, 1).attributes('aria-current')).toBe('step')
    expect(names(wrapper)[0]).toBe('✓Step 1 of 5, Dates, Completed')
  })

  it('renders a status display with nothing focusable when navigation is none', () => {
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates']),
        modelValue: 'guests',
        navigation: 'none',
        ariaLabel: 'Checkout progress',
      },
    })
    expect(wrapper.find('nav').exists()).toBe(false)
    const root = wrapper.get('div[data-ghost-stepper]')
    expect(root.attributes('aria-label')).toBeUndefined()
    expect(root.attributes('data-navigation')).toBe('none')
    const list = root.get(':scope > ol')
    expect(list.attributes('aria-label')).toBe('Checkout progress')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('[tabindex]').exists()).toBe(false)
    const triggers = wrapper.findAll('[data-part="trigger"]')
    expect(triggers.map((t) => t.element.tagName)).toEqual(
      Array(5).fill('SPAN'),
    )
    expect(triggers.map((t) => t.attributes('role'))).toEqual(
      Array(5).fill(undefined),
    )
    expect(triggerAt(wrapper, 1).attributes('aria-current')).toBe('step')
    expect(wrapper.find('[aria-describedby]').exists()).toBe(false)
    const description = wrapper.get('[data-part="description"]')
    expect(description.attributes('id')).toBeUndefined()
    expect(description.text()).toBe('Check-in and check-out')
    expect(names(wrapper)[0]).toBe('✓Step 1 of 5, Dates, Completed')
  })

  it('merges consumer class and style and passes attributes to the root', () => {
    const wrapper = mount(GhostStepper, {
      props: { steps: booking(), modelValue: 'dates' },
      attrs: { class: 'mine', style: 'margin: 4px', 'data-testid': 'stepper' },
    })
    const nav = wrapper.get('nav')
    expect(nav.classes()).toEqual(['ghost-stepper', 'mine'])
    expect(nav.attributes('style')).toBe('margin: 4px;')
    expect(nav.attributes('data-testid')).toBe('stepper')
  })

  describe('exposed API', () => {
    it('exposes element, focus() on the current or first enabled trigger, and blur()', async () => {
      const wrapper = mount(GhostStepper, {
        props: { steps: booking(['dates']), modelValue: 'guests' },
        attachTo: document.body,
      })
      const exposed = wrapper.vm as unknown as GhostStepperExposed
      expect(exposed.element).toBe(wrapper.get('nav').element)

      exposed.focus()
      expect(document.activeElement).toBe(triggerAt(wrapper, 1).element)
      exposed.blur()
      expect(document.activeElement).toBe(document.body)

      await wrapper.setProps({
        steps: booking(['dates'], { guests: { disabled: true } }),
      })
      exposed.focus()
      expect(document.activeElement).toBe(triggerAt(wrapper, 0).element)

      await wrapper.setProps({ navigation: 'none' })
      document.body.focus()
      exposed.focus()
      expect(document.activeElement).toBe(document.body)
      wrapper.unmount()
    })
  })

  describe('focus repair', () => {
    function mountFocused(steps: Ref<GhostStepperStep[]>, current: string) {
      return mount(
        defineComponent({
          setup: () => () =>
            h(GhostStepper, { steps: steps.value, modelValue: current }),
        }),
        { attachTo: document.body },
      )
    }

    it('moves focus to the current trigger when the focused trigger becomes disabled', async () => {
      const steps = ref(booking(['dates', 'guests']))
      const wrapper = mountFocused(steps, 'dates')
      ;(triggerAt(wrapper, 2).element as HTMLElement).focus()
      expect(document.activeElement).toBe(triggerAt(wrapper, 2).element)

      steps.value = booking(['dates'])
      await nextTick()
      expect(triggerAt(wrapper, 2).attributes('disabled')).toBe('')
      expect(document.activeElement).toBe(triggerAt(wrapper, 0).element)
      wrapper.unmount()
    })

    it('moves focus to the first enabled trigger when the focused trigger is removed and the current one is disabled', async () => {
      const steps = ref(
        booking(['guests', 'room'], { dates: { disabled: true } }),
      )
      const wrapper = mountFocused(steps, 'dates')
      ;(triggerAt(wrapper, 2).element as HTMLElement).focus()

      steps.value = steps.value.filter((step) => step.value !== 'room')
      await nextTick()
      expect(document.activeElement).toBe(triggerAt(wrapper, 1).element)
      wrapper.unmount()
    })

    it('leaves focus outside the stepper alone', async () => {
      const outside = document.createElement('button')
      document.body.append(outside)
      const steps = ref(booking(['dates', 'guests']))
      const wrapper = mountFocused(steps, 'dates')
      outside.focus()
      steps.value = booking()
      await nextTick()
      expect(document.activeElement).toBe(outside)
      wrapper.unmount()
    })
  })
})

describe('GhostStepper with no current step', () => {
  it('marks no step current and says which are completed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostStepper, {
      props: {
        steps: booking(['dates', 'guests', 'room', 'contact', 'review']),
        modelValue: 'review',
        navigation: 'none' as const,
      },
    })
    await wrapper.setProps({ modelValue: null })
    expect(wrapper.find('[aria-current]').exists()).toBe(false)
    expect(wrapper.find('[data-state="current"]').exists()).toBe(false)
    expect(names(wrapper).at(-1)).toBe('✓Step 5 of 5, Review, Completed')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(warn).not.toHaveBeenCalled()
  })
})
