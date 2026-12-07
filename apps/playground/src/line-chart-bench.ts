import { GhostLineChart } from '@ghostvue/vue'
import { createApp, h, nextTick, shallowRef, type App } from 'vue'

import {
  teamSeries,
  weeks,
} from '../../../packages/vue/test-fixtures/line-chart-weekly-closures'

/*
 * Measurement fixture for `pnpm bench:line-chart`
 * (docs/components/line-chart-spec.md, "Measurements and budgets"). Each
 * function performs one run of one measurement and returns milliseconds,
 * frames or an element count; the script repeats, throttles and aggregates.
 */

declare global {
  interface Window {
    lineChartBench?: LineChartBench
  }
}

export interface LineChartBench {
  render(): number
  renderToMeasured(): Promise<number>
  resize(width: number): Promise<number>
  keyboard(): Promise<number>
  keyboardFrames(): Promise<number>
  domSize(): Promise<{ closed: number; open: number }>
  reset(): void
}

/* Start times of animation frame callbacks, to time the chart's own frame. */
let lastFrameStart = 0
const nativeRequestAnimationFrame = window.requestAnimationFrame.bind(window)
window.requestAnimationFrame = (callback) =>
  nativeRequestAnimationFrame((time) => {
    lastFrameStart = performance.now()
    callback(time)
  })

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    nativeRequestAnimationFrame(() => {
      resolve()
    })
  })
}

function drawingWidth(root: Element): number {
  const viewBox = root
    .querySelector('svg[data-part="drawing"]')
    ?.getAttribute('viewBox')
  return Number(viewBox?.split(' ')[2] ?? 0)
}

/** Resolves with performance.now() once the drawing is laid out at `width`. */
function whenWidth(root: Element, width: number): Promise<number> {
  return new Promise((resolve) => {
    const check = (): boolean => {
      if (drawingWidth(root) !== width) return false
      root.getBoundingClientRect()
      resolve(performance.now())
      return true
    }
    if (check()) return
    const observer = new MutationObserver(() => {
      if (check()) observer.disconnect()
    })
    observer.observe(root, {
      attributes: true,
      subtree: true,
      attributeFilter: ['viewBox'],
    })
  })
}

export function installLineChartBench(host: HTMLElement | null): void {
  if (!host) throw new Error('Missing #host')
  const container = host
  let app: App | undefined
  const tableOpen = shallowRef(false)

  function unmount(): void {
    app?.unmount()
    app = undefined
    container.replaceChildren()
    container.style.width = '960px'
  }

  function mount(): HTMLElement {
    unmount()
    const series = teamSeries()
    app = createApp({
      render: () =>
        h(GhostLineChart, {
          label: 'Weekly issue closures by team',
          points: weeks,
          series,
          activatable: true,
          valuesTableOpen: tableOpen.value,
          'onUpdate:valuesTableOpen': (open: boolean) => {
            tableOpen.value = open
          },
        }),
    })
    app.mount(container)
    const root = container.querySelector<HTMLElement>('[data-part="root"]')
    if (!root) throw new Error('Chart did not render')
    return root
  }

  async function mounted(): Promise<HTMLElement> {
    const root = mount()
    await whenWidth(root, 960)
    return root
  }

  const bench: LineChartBench = {
    render() {
      unmount()
      const start = performance.now()
      const root = mount()
      root.getBoundingClientRect()
      return performance.now() - start
    },
    async renderToMeasured() {
      unmount()
      const start = performance.now()
      const root = mount()
      const end = await whenWidth(root, 960)
      return end - start
    },
    async resize(width) {
      const root =
        container.querySelector('[data-part="root"]') ?? (await mounted())
      const done = whenWidth(root, width)
      container.style.width = `${String(width)}px`
      const end = await done
      return end - lastFrameStart
    },
    async keyboard() {
      const root = await mounted()
      const first = root.querySelector<HTMLElement>(
        '[role="gridcell"][tabindex="0"]',
      )
      first?.focus()
      await nextTick()
      await nextFrame()
      const start = performance.now()
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          bubbles: true,
          cancelable: true,
        }),
      )
      await nextTick()
      root.getBoundingClientRect()
      const end = performance.now()
      const heading = root.querySelector(
        '[data-part="readout-heading"]',
      )?.textContent
      if (heading !== 'Week 2')
        throw new Error(`Readout shows ${String(heading)}`)
      return end - start
    },
    async keyboardFrames() {
      const root = await mounted()
      root
        .querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')
        ?.focus()
      await nextTick()
      await nextFrame()
      return new Promise((resolve) => {
        nativeRequestAnimationFrame(() => {
          document.activeElement?.dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowRight',
              bubbles: true,
              cancelable: true,
            }),
          )
          let frames = 0
          const tick = (): void => {
            frames += 1
            const heading = root.querySelector(
              '[data-part="readout-heading"]',
            )?.textContent
            if (heading === 'Week 2' || frames > 10) resolve(frames)
            else nativeRequestAnimationFrame(tick)
          }
          nativeRequestAnimationFrame(tick)
        })
      })
    },
    async domSize() {
      tableOpen.value = false
      const root = await mounted()
      const closed = root.querySelectorAll('*').length
      tableOpen.value = true
      await nextTick()
      const open = root.querySelectorAll('*').length
      tableOpen.value = false
      return { closed, open }
    },
    reset: unmount,
  }
  window.lineChartBench = bench
}
