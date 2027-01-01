import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, reactive, type PropType } from 'vue'

import { defineChartFeatures, type ChartFeature } from './chart-features'

type Feature = ChartFeature<'GhostGantt'>

const { create, use } = defineChartFeatures<
  'GhostGantt',
  string,
  { readonly text: string }
>('GhostGantt')

/** Stands for a composable such as `useGhostGanttPlanning`. */
function useNote(name: string, text = name) {
  const log: string[] = []
  return create(name, { log }, (chart) => {
    log.push(chart)
    return { text }
  })
}

const Chart = defineComponent({
  props: {
    id: { type: String, required: true },
    features: {
      type: Array as PropType<readonly Feature[]>,
      default: () => [],
    },
  },
  setup(props) {
    const hooks = use(props.features, props.id)
    return () => h('p', hooks.map(({ text }) => text).join(' '))
  },
})

describe('chart features', () => {
  const warn = vi.spyOn(console, 'warn')
  beforeEach(() => {
    warn.mockReset()
  })
  afterEach(() => {
    expect(warn).not.toHaveBeenCalled()
  })

  const expectWarning = (text: string) => {
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain(text)
    warn.mockReset()
  }

  it('hands each feature the chart, in any order, and keeps its public object', () => {
    const plan = useNote('usePlan')
    const table = useNote('useTable')
    const chart = mount(Chart, {
      props: { id: 'a', features: [table, plan] },
    })
    expect(chart.text()).toBe('useTable usePlan')
    expect(plan.log).toEqual(['a'])
    expect(Object.keys(plan)).toEqual(['log'])
    expect(mount(Chart, { props: { id: 'b' } }).text()).toBe('')
  })

  it('reads the features once', async () => {
    const chart = mount(Chart, {
      props: { id: 'a', features: [useNote('usePlan')] },
    })
    const late = useNote('useTable')
    await chart.setProps({ features: [late] })
    expect(chart.text()).toBe('usePlan')
    expect(late.log).toEqual([])
  })

  it('reads features from a reactive array', () => {
    const features = reactive([useNote('usePlan')]) as Feature[]
    expect(mount(Chart, { props: { id: 'a', features } }).text()).toBe(
      'usePlan',
    )
  })

  it('leaves out a second feature of a kind', () => {
    const features = [useNote('usePlan', 'first'), useNote('usePlan', 'second')]
    expect(mount(Chart, { props: { id: 'a', features } }).text()).toBe('first')
    expectWarning('GhostGantt leaves out the second usePlan')
  })

  it('leaves out a feature that another chart uses, until that chart is gone', () => {
    const features = [useNote('usePlan')]
    const first = mount(Chart, { props: { id: 'a', features } })
    expect(mount(Chart, { props: { id: 'b', features } }).text()).toBe('')
    expectWarning('because another chart uses it')
    first.unmount()
    expect(mount(Chart, { props: { id: 'c', features } }).text()).toBe(
      'usePlan',
    )
  })

  it('goes on with the same feature when the key of the chart changes', async () => {
    const plan = useNote('usePlan')
    const Host = defineComponent({
      props: { id: { type: String, required: true } },
      setup: (props) => () =>
        h('div', [h(Chart, { key: props.id, id: props.id, features: [plan] })]),
    })
    const host = mount(Host, { props: { id: 'a' } })
    await host.setProps({ id: 'b' })
    expect(host.text()).toBe('usePlan')
    expect(plan.log).toEqual(['a', 'b'])
  })
})
