import {
  Comment,
  createApp,
  h,
  transformVNodeArgs,
  type Component,
  type ComponentInternalInstance,
  type VNode,
} from 'vue'

import * as themed from '../../packages/themes/src/components'
import * as headless from '../../packages/vue/src/index'
import GhostSegmentedControlIndicator from '../../packages/vue/src/GhostSegmentedControlIndicator.vue'

import { exampleModules } from '../../examples/load'

import { giveLongListALayout } from './long-list-layout'

/** What one mounted instance rendered, seen from outside the component. */
export interface HostObservation {
  /** Example or mount that rendered it. */
  source: string
  /** The `as` prop: a tag name, `component` for anything else, or not set. */
  as: string | undefined
  /** Tag of the root element, or of the one that took the attributes. */
  element: string
  /** Whether native attributes landed on the root element. */
  onRoot: boolean
  /** `data-part` of the element that took them. */
  part: string | undefined
}

/** The `host` record of a component manifest. */
export interface HostRecord {
  kind: 'native' | 'polymorphic' | 'dynamic' | 'renderless'
  element?: string
  attributesPart?: string
}

/**
 * Attribute that no component handles, so it lands where others would. It is
 * not a `data-*` one, because `GhostEditable` keeps those on its root.
 */
const PROBE = 'host-probe'

/** Headless components with a manifest, one of which is not a public export. */
export const headlessComponents: Readonly<Record<string, unknown>> = {
  ...headless,
  GhostSegmentedControlIndicator,
}

/** Manifest key of a component, by the object that an example renders. */
export const componentKeys = new Map<unknown, string>()
for (const [packageName, exported] of [
  ['@ghostvue/vue', headlessComponents],
  ['@ghostvue/themes', themed],
] as const) {
  for (const [name, value] of Object.entries<unknown>({
    ...exported,
  })) {
    // The themes package also passes headless components through unchanged.
    if (
      /^Ghost[A-Z]/.test(name) &&
      typeof value === 'object' &&
      !componentKeys.has(value)
    )
      componentKeys.set(value, `${packageName}:${name}`)
  }
}

const probeName = (name: string) =>
  `${PROBE}-${name.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`

const isVNode = (value: unknown): value is VNode =>
  typeof value === 'object' && value !== null && '__v_isVNode' in value

/** The single element a vnode renders, if it does not render several nodes. */
function rootElement(vnode: VNode, target: Element): Element | undefined {
  if (vnode.component) return rootElement(vnode.component.subTree, target)
  if (typeof vnode.type === 'string') {
    const element = vnode.el as Element
    // The scope element that a themed wrapper puts around its component is not
    // the host, unless the wrapper gives it the attributes.
    if (element === target || !element.classList.contains('ghost-themed-scope'))
      return element
    if (!Array.isArray(vnode.children)) return undefined
    const [child] = vnode.children
    return isVNode(child) ? rootElement(child, target) : undefined
  }
  if (typeof vnode.type !== 'symbol' || !Array.isArray(vnode.children))
    return undefined
  // Vue keeps comments beside a single root while developing.
  const rendered = vnode.children.filter(
    (child) => isVNode(child) && child.type !== Comment,
  )
  return rendered.length === 1 && isVNode(rendered[0])
    ? rootElement(rendered[0], target)
    : undefined
}

/** First element under a vnode that has the attribute, portals included. */
function findTarget(vnode: VNode, attribute: string): Element | undefined {
  if (vnode.component) return findTarget(vnode.component.subTree, attribute)
  if (typeof vnode.type === 'string' && vnode.el instanceof Element) {
    if (vnode.el.hasAttribute(attribute)) return vnode.el
  }
  if (!Array.isArray(vnode.children)) return undefined
  for (const child of vnode.children) {
    const found = isVNode(child) ? findTarget(child, attribute) : undefined
    if (found) return found
  }
  return undefined
}

const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0)
  })

/** Overlays, submenus and panels that only render once they are open. */
async function openEverything(
  source: string,
  onChange: () => void,
): Promise<void> {
  for (const trigger of document.querySelectorAll('[data-part="trigger"]')) {
    trigger.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    )
  }
  await settle()
  onChange()
  const selector = source.startsWith('toast/')
    ? 'button'
    : '[aria-expanded="false"], [aria-haspopup]'
  for (const control of [
    ...document.querySelectorAll<HTMLElement>(selector),
  ].slice(0, 8)) {
    control.focus()
    control.click()
    await settle()
    onChange()
  }
}

/**
 * Mounts every example and the given extra components, with a probe attribute
 * on each Ghost component, and reports where the attribute landed.
 * Keys are `<package>:<name>`. Components that dropped it have an empty list.
 */
export async function observeHosts(
  extra: Readonly<Record<string, Component>> = {},
): Promise<Map<string, HostObservation[]>> {
  const observed = new Map<string, HostObservation[]>()
  let live: { name: string; instance: ComponentInternalInstance }[] = []

  transformVNodeArgs((args) => {
    const name = componentKeys.get(args[0])
    if (!name) return args
    const [type, props, ...rest] = args
    const previous = props?.onVnodeMounted
    return [
      type,
      {
        ...props,
        // The name keeps a component apart from one that renders it.
        [probeName(name)]: '',
        onVnodeMounted: [
          ...(Array.isArray(previous)
            ? (previous as (() => void)[])
            : [previous as () => void]),
          ({ component }: VNode) => {
            if (component) live.push({ name, instance: component })
          },
        ].filter(Boolean),
      },
      ...rest,
    ]
  })

  const record = (source: string) => {
    for (const { name, instance } of live) {
      if (instance.isUnmounted) continue
      const list = observed.get(name) ?? []
      observed.set(name, list)
      const { vnode } = instance
      const target = findTarget(instance.subTree, probeName(name))
      if (!target) continue
      const root = rootElement(vnode, target)
      const as = vnode.props?.['as'] as unknown
      const next: HostObservation = {
        source,
        as: !as ? undefined : typeof as === 'string' ? as : 'component',
        element: (root ?? target).localName,
        onRoot: !root || root === target,
        part: target.getAttribute('data-part') ?? undefined,
      }
      if (
        !list.some(
          (other) =>
            other.as === next.as &&
            other.element === next.element &&
            other.onRoot === next.onRoot &&
            other.part === next.part,
        )
      )
        list.push(next)
    }
  }

  try {
    await visitExamples(extra, {
      beforeMount: () => {
        live = []
      },
      onChange: record,
    })
  } finally {
    transformVNodeArgs()
  }
  return observed
}

/**
 * Mounts every example and the given extra components one after the other,
 * opens what they can open, and calls `onChange` after every step.
 */
export async function visitExamples(
  extra: Readonly<Record<string, Component>>,
  {
    beforeMount,
    open,
    onChange,
  }: {
    beforeMount?: () => void
    /** Selector of buttons to press first, such as one that opens an editor. */
    open?: string
    onChange: (source: string) => void
  },
): Promise<void> {
  const visit = async (source: string, component: Component) => {
    const host = document.createElement('div')
    document.body.append(host)
    beforeMount?.()
    const removeLayout = giveLongListALayout(source)
    const app = createApp({ render: () => h(component) })
    app.mount(host)
    await settle()
    onChange(source)
    const opener = open && document.querySelector<HTMLElement>(open)
    if (opener) {
      opener.click()
      await settle()
      onChange(source)
    }
    // One overlay often closes another, so look after every step.
    await openEverything(source, () => {
      onChange(source)
    })
    app.unmount()
    removeLayout()
    document.body.replaceChildren()
  }

  for (const [file, load] of Object.entries(exampleModules))
    await visit(file.slice(2, -4), (await load()).default)
  for (const [name, component] of Object.entries(extra))
    await visit(name, component)
}

/** Differences between a `host` record and what was rendered. */
export function hostViolations(
  host: HostRecord,
  observations: readonly HostObservation[],
): string[] {
  if (host.kind === 'renderless') {
    return observations.map(
      ({ element, source }) =>
        `takes native attributes on <${element}> in ${source}, so it is not renderless`,
    )
  }
  if (observations.length === 0)
    return ['rendered no element that takes native attributes']
  if (
    host.kind === 'dynamic' &&
    new Set(observations.map(({ element }) => element)).size < 2
  )
    return ['rendered one element only, so nothing shows that it is dynamic']

  return observations.flatMap(({ as, element, onRoot, part, source }) => {
    // A component passed as `as` decides the element itself.
    if (as === 'component') return []
    const violations: string[] = []
    const expected = host.kind === 'polymorphic' && as ? as : host.element
    if (host.kind !== 'dynamic' && element !== expected)
      violations.push(
        `renders <${element}> in ${source}, not <${String(expected)}>`,
      )
    if (host.attributesPart ? part !== host.attributesPart : !onRoot)
      violations.push(
        `puts native attributes on the part "${String(part)}" in ${source}, not on ${host.attributesPart ? `the part "${host.attributesPart}"` : 'the root element'}`,
      )
    return violations
  })
}
