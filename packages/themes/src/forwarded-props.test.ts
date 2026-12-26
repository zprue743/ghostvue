import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, type Component, type SetupContext } from 'vue'

import * as Headless from '@ghostvue/vue'

import * as Themed from './components'

/*
 * A themed component passes every prop of its headless component on. Nothing
 * else notices one that is declared, documented and then dropped: the types
 * accept it and the component quietly uses its default.
 *
 * Each headless component is replaced by a probe that records what it gets, so
 * parts mount without their root.
 */

interface Definition {
  props?: Record<string, { type?: unknown; default?: unknown } | null>
  setup?: unknown
  render?: unknown
}

/** Props the themed component decides itself, with what replaces them. */
const replaced: Record<string, string> = {
  'GhostCard.effects': 'interactive="spotlight"',
}

const headless = Headless as unknown as Record<string, Definition>
const themed = Themed as unknown as Record<string, Definition>

const wrappers = Object.keys(themed).filter(
  (name) =>
    /^Ghost[A-Z]/.test(name) &&
    headless[name]?.setup !== undefined &&
    headless[name] !== themed[name],
)

let received: Record<string, unknown> | undefined
for (const name of wrappers) {
  const definition = headless[name]
  if (!definition) continue
  definition.setup = (
    props: Record<string, unknown>,
    { expose }: SetupContext,
  ) => {
    received = props
    expose({})
    return () => null
  }
  delete definition.render
}

/** A value of the declared type that differs from the default. */
function probeValue(option: { type?: unknown; default?: unknown } | null) {
  const types = [option?.type].flat()
  if (types.includes(Boolean)) return option?.default !== true
  if (types.includes(Function)) return () => 'probe'
  if (types.includes(Number)) return 7
  if (types.includes(String)) return 'probe'
  return types.includes(Array) ? ['probe'] : { probe: true }
}

describe('themed components', () => {
  it('finds the wrappers', () => {
    expect(wrappers.length).toBeGreaterThan(150)
  })

  it.each(wrappers)('%s passes on every headless prop', (name) => {
    const dropped: string[] = []
    for (const [prop, option] of Object.entries(headless[name]?.props ?? {})) {
      if (`${name}.${prop}` in replaced) continue
      const value = probeValue(option)
      received = undefined
      const wrapper = mount(
        defineComponent({
          render: () => h(themed[name] as Component, { [prop]: value }),
        }),
        { global: { config: { warnHandler: () => undefined } } },
      )
      try {
        expect(received?.[prop]).toEqual(value)
      } catch {
        dropped.push(prop)
      }
      wrapper.unmount()
    }
    expect(dropped).toEqual([])
  })
})
