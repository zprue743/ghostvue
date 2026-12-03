import { describe, expect, it } from 'vitest'

import * as headless from '../../packages/vue/src/index'
import * as themed from '../../packages/themes/src/index'

// Getting started promises that a themed part has the same name, props, and
// accessibility behavior as its headless part. Swapping the import between
// `@ghostvue/vue` and `@ghostvue/themes` must therefore not change the
// element a part renders when `as` is omitted.

const NOT_DECLARED = Symbol('as not declared')

/** Reads the declared default of a component's `as` prop. */
function asDefault(component: unknown): unknown {
  if (typeof component !== 'object' || component === null) return NOT_DECLARED
  const props: unknown = Reflect.get(component, 'props')
  if (typeof props !== 'object' || props === null || !('as' in props)) {
    return NOT_DECLARED
  }
  const as: unknown = Reflect.get(props, 'as')
  return typeof as === 'object' && as !== null
    ? Reflect.get(as, 'default')
    : undefined
}

function describeDefault(value: unknown): string {
  if (value === NOT_DECLARED) return 'not declared'
  if (typeof value === 'string') return `'${value}'`
  return String(value)
}

describe('themed wrapper `as` defaults', () => {
  const pairs = Object.entries(themed).flatMap(([name, component]) => {
    const counterpart: unknown = Reflect.get(headless, name)
    const themedDefault = asDefault(component)
    // A themed part that does not declare `as` forwards it through attrs, so
    // the headless default applies unchanged.
    if (counterpart === undefined || themedDefault === NOT_DECLARED) return []
    return [{ name, themedDefault, headlessDefault: asDefault(counterpart) }]
  })

  it('finds themed wrappers that declare `as`', () => {
    expect(pairs.length).toBeGreaterThan(50)
    expect(pairs.map(({ name }) => name)).toContain('GhostContextMenuTrigger')
  })

  it('matches the headless default for every themed wrapper', () => {
    const mismatches = pairs
      .filter(
        ({ themedDefault, headlessDefault }) =>
          themedDefault !== headlessDefault,
      )
      .map(
        ({ name, themedDefault, headlessDefault }) =>
          `${name}: themed ${describeDefault(themedDefault)}, headless ${describeDefault(headlessDefault)}`,
      )
    expect(mismatches).toEqual([])
  })
})
