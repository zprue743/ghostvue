import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { logGhostCode, warnGhostDeprecation } from './dev-codes'
import {
  type GhostDiagnostic,
  ghostDiagnosticSubscriptions,
  onGhostDiagnostic,
} from './ghost-diagnostic'
import GhostButton from './GhostButton.vue'

const stops: (() => void)[] = []

/** Subscribes until the end of the test. */
function subscribe(listener: (diagnostic: GhostDiagnostic) => void) {
  const stop = onGhostDiagnostic(listener)
  stops.push(stop)
  return stop
}

const warn = vi.spyOn(console, 'warn')
const error = vi.spyOn(console, 'error')

beforeEach(() => {
  warn.mockReset().mockImplementation(() => undefined)
  error.mockReset().mockImplementation(() => undefined)
})

afterEach(() => {
  for (const stop of stops.splice(0)) stop()
  vi.unstubAllEnvs()
  vi.useRealTimers()
})

const logChange = () => {
  logGhostCode('GHOST001', { from: 'controlled', to: 'uncontrolled' })
}

describe('onGhostDiagnostic', () => {
  it('delivers the code, the filled in text and the link of a warning', () => {
    const received: GhostDiagnostic[] = []
    subscribe((diagnostic) => received.push(diagnostic))
    logChange()

    expect(received).toEqual([
      {
        code: 'GHOST001',
        level: 'warn',
        message:
          'A component switched from controlled to uncontrolled. Pass the value prop for the lifetime of the instance, or omit it and use default*.',
        url: 'https://ghostvue.dev/warnings#ghost001',
      },
    ])
    expect(Object.isFrozen(received[0])).toBe(true)
  })

  it('delivers what a mounted component logs, after the console', async () => {
    const order: string[] = []
    warn.mockImplementation((text: string) => order.push(text))
    subscribe(({ code, message, url }) => {
      order.push(`[ghostvue ${code}] ${message} See ${url}`)
    })
    const wrapper = mount(GhostButton)
    await flushPromises()
    wrapper.unmount()

    expect(order).toHaveLength(2)
    expect(order[0]).toContain('GHOST161')
    expect(order[1]).toBe(order[0])
  })

  it('calls listeners in the order they were added and replays nothing', () => {
    logChange()
    const calls: string[] = []
    subscribe(() => calls.push('first'))
    subscribe(() => calls.push('second'))
    expect(calls).toEqual([])
    logChange()
    expect(calls).toEqual(['first', 'second'])
  })

  it('delivers a deprecation once, like the console', () => {
    const listener = vi.fn()
    subscribe(listener)
    const deprecation = {
      api: 'GhostDiagnosticFixture',
      since: '0.9.0',
      removal: '0.10.0',
      migration: 'Remove it.',
    }
    warnGhostDeprecation(deprecation)
    warnGhostDeprecation(deprecation)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  describe('unsubscribing', () => {
    it('ends one subscription, also when it is called twice', () => {
      const listener = vi.fn()
      const stopFirst = subscribe(listener)
      subscribe(listener)
      logChange()
      expect(listener).toHaveBeenCalledTimes(2)

      stopFirst()
      stopFirst()
      logChange()
      expect(listener).toHaveBeenCalledTimes(3)

      stops.at(-1)?.()
      expect(ghostDiagnosticSubscriptions.size).toBe(0)
    })

    it('lets a listener remove itself while it runs', () => {
      const next = vi.fn()
      const once = vi.fn(() => {
        stop()
      })
      const stop = subscribe(once)
      subscribe(next)
      logChange()
      logChange()
      expect(once).toHaveBeenCalledTimes(1)
      expect(next).toHaveBeenCalledTimes(2)
    })

    it('does not call a listener that an earlier one removed', () => {
      const removed = vi.fn()
      subscribe(() => {
        stop()
      })
      const stop = subscribe(removed)
      logChange()
      expect(removed).not.toHaveBeenCalled()
    })

    it('gives a listener that is added while another runs only what follows', () => {
      const late = vi.fn()
      const stop = subscribe(() => {
        stop()
        subscribe(late)
      })
      logChange()
      expect(late).not.toHaveBeenCalled()
      logChange()
      expect(late).toHaveBeenCalledTimes(1)
    })
  })

  it('goes on when a listener throws, and reports its error once', () => {
    vi.useFakeTimers()
    const failure = new Error('listener failed')
    const working = vi.fn()
    subscribe(() => {
      throw failure
    })
    subscribe(working)

    const Consumer = defineComponent({
      setup() {
        logChange()
        return () => h('p', 'Invoices')
      },
    })
    const wrapper = mount(Consumer)
    expect(wrapper.text()).toBe('Invoices')
    wrapper.unmount()
    expect(working).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(1)
    expect(() => vi.runAllTimers()).toThrow(failure)
  })

  it('logs what a listener causes and does not deliver it', () => {
    const codes: string[] = []
    subscribe(({ code }) => {
      codes.push(code)
      logGhostCode('GHOST002')
    })
    logChange()
    logChange()
    expect(codes).toEqual(['GHOST001', 'GHOST001'])
    expect(warn).toHaveBeenCalledTimes(4)
  })

  it('delivers on the server and leaves the markup alone', async () => {
    const render = () =>
      renderToString(createSSRApp({ render: () => h(GhostButton) }))
    const markup = await render()
    const listener = vi.fn()
    subscribe(listener)
    const Warning = defineComponent({
      setup() {
        logChange()
        return () => h(GhostButton)
      },
    })
    expect(await renderToString(createSSRApp(Warning))).toBe(markup)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('does nothing in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const listener = vi.fn()
    const stop = subscribe(listener)
    // Library code removes its own calls in production. Logging here shows
    // that nothing was added.
    logChange()
    expect(listener).not.toHaveBeenCalled()
    expect(ghostDiagnosticSubscriptions.size).toBe(0)
    expect(stop).not.toThrow()
  })
})
