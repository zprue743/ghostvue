import {
  GhostHoverCard,
  GhostHoverCardContent,
  GhostHoverCardTrigger,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipTrigger,
} from '@ghostvue/vue'
import { createApp, h, type Component } from 'vue'

/*
 * Measurement fixture for `pnpm bench:hover-triggers`
 * (docs/components/hover-card-spec.md, "Mount cost"). Each run mounts one case
 * with its surface closed, forces layout, and returns milliseconds; the script
 * repeats, throttles and compares.
 */

const LINKS = Array.from({ length: 286 }, (_, index) => `link-${String(index)}`)

interface Parts {
  root: Component
  trigger: Component
  content: Component
}

const card: Parts = {
  root: GhostHoverCard,
  trigger: GhostHoverCardTrigger,
  content: GhostHoverCardContent,
}
const tooltip: Parts = {
  root: GhostTooltip,
  trigger: GhostTooltipTrigger,
  content: GhostTooltipContent,
}

function rootPerTrigger({ root, trigger, content }: Parts): Component {
  return () =>
    LINKS.map((id) =>
      h(root, { key: id }, () => [
        h(trigger, { as: 'a', href: `#${id}` }, () => id),
        h(content, () => id),
      ]),
    )
}

function shared({ root, trigger, content }: Parts): Component {
  return () =>
    h(root, () => [
      ...LINKS.map((id) =>
        h(
          trigger,
          { key: id, as: 'a', href: `#${id}`, triggerValue: id },
          () => id,
        ),
      ),
      h(
        content,
        { key: 'content' },
        { default: ({ value }: { value: string | undefined }) => value },
      ),
    ])
}

const cases = {
  cardPerTrigger: rootPerTrigger(card),
  cardShared: shared(card),
  tooltipPerTrigger: rootPerTrigger(tooltip),
  tooltipShared: shared(tooltip),
  links: () => LINKS.map((id) => h('a', { key: id, href: `#${id}` }, id)),
} satisfies Record<string, Component>

export type HoverTriggersBenchCase = keyof typeof cases

declare global {
  interface Window {
    hoverTriggersBench?: { mount: (name: HoverTriggersBenchCase) => number }
  }
}

export function installHoverTriggersBench(host: HTMLElement): void {
  window.hoverTriggersBench = {
    mount(name) {
      const element = document.createElement('div')
      host.append(element)
      const app = createApp(cases[name])
      const start = performance.now()
      app.mount(element)
      element.getBoundingClientRect()
      const duration = performance.now() - start
      app.unmount()
      element.remove()
      return duration
    },
  }
}
