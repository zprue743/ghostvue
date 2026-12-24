import { mount } from '@vue/test-utils'
import { defineComponent, h, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import {
  pushDismissableLayer,
  removeDismissableLayer,
  type DismissableLayerEntry,
} from './dismissable-layer-stack'
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor'
import { useFocusScope } from './use-focus-scope'

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  document.body.innerHTML = ''
})

function render(html: string): void {
  document.body.innerHTML = html
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id)
  if (!element) throw new Error(`missing #${id}`)
  return element
}

describe('getTriggerTabNeighbor', () => {
  it('returns the stops after and before the trigger, skipping surfaces', () => {
    render(`
      <button id="before">Before</button>
      <button id="trigger">Trigger</button>
      <button id="after">After</button>
      <div id="surface"><button id="inside">Inside</button></div>
    `)
    const trigger = byId('trigger')
    const surface = byId('surface')

    expect(getTriggerTabNeighbor(trigger, false, [surface])).toBe(byId('after'))
    expect(getTriggerTabNeighbor(trigger, true, [surface])).toBe(byId('before'))
    // The surface's own stops never count, even when it follows the trigger.
    expect(getTriggerTabNeighbor(byId('after'), false, [surface])).toBeNull()
  })

  it('returns null when the trigger is not a Tab stop', () => {
    render(`
      <button id="before">Before</button>
      <div id="trigger">Not a stop</div>
      <button id="after">After</button>
    `)
    expect(getTriggerTabNeighbor(byId('trigger'), false, [])).toBeNull()
  })

  it('finds the stops around a trigger that is not one, on request', () => {
    render(`
      <button id="late">Late</button>
      <button id="ordered" tabindex="1">First in the Tab order</button>
      <div id="trigger">
        Not a stop
        <a id="nested" href="#">Nested</a>
      </div>
      <button id="cell" tabindex="-1">Roving neighbor</button>
      <div id="surface"><button id="inside">Inside</button></div>
      <button id="after">After</button>
    `)
    const trigger = byId('trigger')
    const around = (backward: boolean) =>
      getTriggerTabNeighbor(trigger, backward, [byId('surface')], true)

    expect(around(false)).toBe(byId('after'))
    // The surface sits after the whole trigger, so its own stop comes before.
    expect(around(true)).toBe(byId('nested'))
    byId('nested').remove()
    expect(around(true)).toBe(byId('late'))
    byId('after').remove()
    expect(around(false)).toBeNull()
    byId('late').remove()
    expect(around(true)).toBeNull()
  })

  it('counts a named radio group as one stop', () => {
    render(`
      <button id="trigger">Trigger</button>
      <input type="radio" name="size" id="small" />
      <input type="radio" name="size" id="large" checked />
      <button id="after">After</button>
    `)
    expect(getTriggerTabNeighbor(byId('trigger'), false, [])).toBe(
      byId('large'),
    )
    expect(getTriggerTabNeighbor(byId('after'), true, [])).toBe(byId('large'))
  })

  it("measures inside the active focus trap and applies the trap's wrap rule", async () => {
    const outside = document.createElement('button')
    outside.textContent = 'Outside'
    document.body.append(outside)
    const loop = ref(true)
    const wrapper = mount(
      defineComponent({
        setup() {
          const root = ref<HTMLElement | null>(null)
          useFocusScope(root, { trapped: true, loop })
          return () =>
            h('div', { ref: root }, [
              h('button', { id: 'first' }, 'First'),
              h('button', { id: 'trigger' }, 'Trigger'),
            ])
        },
      }),
      { attachTo: document.body },
    )
    cleanups.push(() => {
      wrapper.unmount()
    })
    await wrapper.vm.$nextTick()

    const trigger = byId('trigger')
    expect(getTriggerTabNeighbor(trigger, false, [])).toBe(byId('first'))
    expect(getTriggerTabNeighbor(trigger, true, [])).toBe(byId('first'))

    loop.value = false
    await wrapper.vm.$nextTick()
    expect(getTriggerTabNeighbor(trigger, false, [])).toBeNull()
  })

  it("continues from an enclosing Tab-routed surface's exit when leaving it", () => {
    render(`
      <button id="outer-trigger">Outer</button>
      <button id="outer-after">After outer</button>
      <div id="outer">
        <button id="outer-first">First</button>
        <button id="inner-trigger">Inner</button>
      </div>
      <div id="inner"><button id="inner-stop">Inner stop</button></div>
    `)
    const exits: boolean[] = []
    const entry: DismissableLayerEntry = {
      id: Symbol('outer'),
      element: byId('outer'),
      tab: {
        resolve: () => null,
        exit: (backward, ignore) => {
          exits.push(backward)
          expect(ignore).toEqual([byId('inner')])
          return backward ? byId('outer-trigger') : byId('outer-after')
        },
      },
    }
    pushDismissableLayer(entry)
    cleanups.push(() => {
      removeDismissableLayer(entry)
    })

    const innerTrigger = byId('inner-trigger')
    const inner = byId('inner')
    // Last stop of the outer surface: the outer surface's own exit.
    expect(getTriggerTabNeighbor(innerTrigger, false, [inner])).toBe(
      byId('outer-after'),
    )
    // A neighbor still inside the outer surface wins.
    expect(getTriggerTabNeighbor(innerTrigger, true, [inner])).toBe(
      byId('outer-first'),
    )
    expect(exits).toEqual([false])
  })

  it('keeps nested surface exclusions through the enclosing exit', () => {
    // The outer trigger is the page's last stop; the inner portaled surface
    // follows it in the document and must not count as its next stop.
    render(`
      <button id="outer-trigger">Outer</button>
      <div id="outer"><button id="inner-trigger">Inner</button></div>
      <div id="inner">
        <button id="inner-first">Inner first</button>
        <button id="inner-last">Inner last</button>
      </div>
    `)
    const outer = byId('outer')
    const entry: DismissableLayerEntry = {
      id: Symbol('outer'),
      element: outer,
      tab: {
        resolve: () => null,
        exit: (backward, ignore) =>
          backward
            ? byId('outer-trigger')
            : getTriggerTabNeighbor(byId('outer-trigger'), false, [
                outer,
                ...ignore,
              ]),
      },
    }
    pushDismissableLayer(entry)
    cleanups.push(() => {
      removeDismissableLayer(entry)
    })

    expect(
      getTriggerTabNeighbor(byId('inner-trigger'), false, [byId('inner')]),
    ).toBeNull()
  })
})
