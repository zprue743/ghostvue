import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { GhostProgress } from '../../packages/themes/src/ghost-progress'

describe('themed GhostProgress', () => {
  it('scopes recipe CSS without changing progressbar semantics', () => {
    const wrapper = mount(GhostProgress, {
      props: {
        value: 40,
        label: 'Uploading report',
        size: 'sm',
        tone: 'neutral',
      },
    })
    const scope = wrapper.get('span')
    const root = wrapper.get('[role="progressbar"]')

    expect(scope.classes()).toContain('ghost-themed-scope')
    expect(root.classes()).toContain('ghost-progress')
    expect(root.attributes('aria-valuenow')).toBe('40')
    expect(root.attributes('aria-label')).toBe('Uploading report')
    expect(root.attributes('data-size')).toBe('sm')
    expect(root.attributes('data-tone')).toBe('neutral')
  })

  it('passes the slot and the share of the range through', () => {
    const wrapper = mount(GhostProgress, {
      props: { value: 12, max: 48, label: 'Uploading photos' },
      attrs: { 'data-shape': 'ring' },
      slots: {
        default: ({ percent }: { percent: number | null }) =>
          `${String(percent)}%`,
      },
    })
    const root = wrapper.get('[role="progressbar"]')

    expect(root.attributes('data-shape')).toBe('ring')
    expect(root.attributes('style')).toContain('--ghost-progress-value: 0.25')
    expect(root.get('[data-part="value"]').text()).toBe('25%')
  })

  it('omits default size and tone hooks', () => {
    const wrapper = mount(GhostProgress, {
      props: { value: 10, label: 'Export' },
    })
    const root = wrapper.get('[role="progressbar"]')

    expect(root.attributes('data-size')).toBeUndefined()
    expect(root.attributes('data-tone')).toBeUndefined()
  })

  it('forwards null value as the indeterminate fallback', () => {
    const wrapper = mount(GhostProgress, {
      props: { value: null, label: 'Preparing export' },
    })
    const root = wrapper.get('[role="progressbar"]')

    expect(root.attributes('data-state')).toBe('indeterminate')
    expect(root.attributes('aria-valuenow')).toBeUndefined()
  })

  it.each(['success', 'warning'] as const)(
    'renders data-tone="%s" without changing progressbar semantics',
    (tone) => {
      const wrapper = mount(GhostProgress, {
        props: { value: 40, label: 'Nightly backup', valueText: '40%', tone },
      })
      const root = wrapper.get('[role="progressbar"]')

      expect(root.attributes('data-tone')).toBe(tone)
      expect(root.attributes('aria-valuetext')).toBe('40%')
      expect(root.attributes('aria-label')).toBe('Nightly backup')
      expect(root.attributes('data-state')).toBeUndefined()
    },
  )

  it('keeps a status-toned indeterminate bar on the fallback', () => {
    const wrapper = mount(GhostProgress, {
      props: { value: null, label: 'Syncing files, retrying', tone: 'warning' },
    })
    const root = wrapper.get('[role="progressbar"]')

    expect(root.attributes('data-tone')).toBe('warning')
    expect(root.attributes('data-state')).toBe('indeterminate')
    expect(root.attributes('aria-valuetext')).toBeUndefined()
  })

  it('omits data-tone for an explicit accent tone', () => {
    const wrapper = mount(GhostProgress, {
      props: { value: 10, label: 'Export', tone: 'accent' },
    })

    expect(
      wrapper.get('[role="progressbar"]').attributes('data-tone'),
    ).toBeUndefined()
  })

  it('marks an active determinate bar without changing its value or ARIA', () => {
    const props = { value: 40, label: 'Building images', valueText: 'Step 2' }
    const still = mount(GhostProgress, { props })
    const moving = mount(GhostProgress, { props: { ...props, active: true } })
    const attributesOf = (wrapper: typeof still) =>
      wrapper.get('[role="progressbar"]').attributes()

    expect(attributesOf(still)).not.toHaveProperty('data-active')
    expect(attributesOf(moving)).toEqual({
      ...attributesOf(still),
      'data-active': '',
    })
    expect(moving.get('[data-part="indicator"]').attributes('style')).toBe(
      still.get('[data-part="indicator"]').attributes('style'),
    )
  })

  it.each([
    ['unknown', { value: null }],
    ['omitted', {}],
    ['not finite', { value: Number.NaN }],
    ['at max', { value: 4, max: 4 }],
    ['above max', { value: 9, max: 4 }],
    ['at the fallback for an invalid max', { value: 100, max: 0 }],
  ])('omits the active hook while the value is %s', (_, value) => {
    const wrapper = mount(GhostProgress, {
      props: { label: 'Export', active: true, ...value },
    })

    expect(wrapper.get('[role="progressbar"]').attributes()).not.toHaveProperty(
      'data-active',
    )
  })

  it('drops the active hook when the value reaches max', async () => {
    const wrapper = mount(GhostProgress, {
      props: { label: 'Export', active: true, value: 3, max: 4 },
    })
    const root = wrapper.get('[role="progressbar"]')

    expect(root.attributes()).toHaveProperty('data-active')
    await wrapper.setProps({ value: 4 })
    expect(root.attributes()).not.toHaveProperty('data-active')
  })
})
