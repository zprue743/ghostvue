import { setupDevtoolsPlugin } from '@vue/devtools-api'
import type { App, ComponentInternalInstance } from 'vue'

import type { GhostDiagnostic } from './ghost-diagnostic'
import {
  componentDiagnostics,
  describePart,
  tokenText,
  type GhostXrayPart,
} from './xray-describe'
import { findParts, partComponents, partLabel } from './xray-measure'

const GROUP = 'GhostVue'

/** One part in the group. `tokens` and `rules` are the token list of X-Ray. */
interface PartState extends Pick<GhostXrayPart, 'element' | 'states' | 'aria'> {
  /** How often the component renders this part, when more than once. */
  count?: number
  /** Resolved values by token name, or "not set" or "missing" as in X-Ray. */
  tokens: Record<string, string>
  /** Selectors of the rules that use a token, by its name. */
  rules: Record<string, string[]>
  /** Stylesheets that the browser did not let it read, when there are any. */
  unreadableSheets?: number
}

/**
 * Adds a "GhostVue" group to the state that Vue DevTools shows for a component
 * of `app`: its parts, their theme tokens, and its warnings. For development;
 * a production build and a page without Vue DevTools do nothing.
 *
 * Needs `@vue/devtools-api` in the application.
 *
 * @experimental
 */
export function connectGhostDevtools(app: App): void {
  if (process.env.NODE_ENV !== 'production') {
    if (typeof document === 'undefined') return
    setupDevtoolsPlugin({ id: 'ghostvue', label: GROUP, app }, (api) => {
      api.on.inspectComponent((payload) => {
        // DevTools asks the plugins of every application on the page.
        if (payload.app !== app) return
        const { state } = payload.instanceData
        // DevTools can run this setup again when it is opened, and keeps both.
        if (state.some(({ type }) => type === GROUP)) return
        const component = payload.componentInstance as ComponentInternalInstance
        const group = describeComponent(component)
        for (const [key, value] of Object.entries(group)) {
          state.push({ type: GROUP, key, value, editable: false })
        }
      })
    })
  }
}

function describeComponent(
  component: ComponentInternalInstance,
): Record<string, PartState | readonly GhostDiagnostic[]> {
  // A list renders one part many times, and reading the tokens takes a while.
  const parts = new Map<string, { first: Element; count: number }>()
  const owners = new Set([component])
  for (const element of findParts().parts) {
    const components = partComponents(element)
    if (!components.has(component)) continue
    for (const owner of components) owners.add(owner)
    const label = partLabel(element)
    const { first = element, count = 0 } = parts.get(label) ?? {}
    parts.set(label, { first, count: count + 1 })
  }

  const group: Record<string, PartState | readonly GhostDiagnostic[]> = {}
  for (const [label, { first, count }] of parts) {
    const part = describePart(first)
    if (part) group[label] = partState(part, count)
  }
  const warnings = componentDiagnostics(owners)
  if (warnings.length > 0) group['warnings'] = warnings
  return group
}

function partState(
  { element, states, aria, tokens, unreadableSheets }: GhostXrayPart,
  count: number,
): PartState {
  const values: PartState['tokens'] = {}
  const rules: PartState['rules'] = {}
  for (const token of tokens) {
    const { name, rule } = token
    const value = tokenText(token)
    // A pseudo-element can have its own value for a token.
    const key =
      name in values && values[name] !== value ? `${name} (${rule})` : name
    values[key] = value
    ;(rules[key] ??= []).push(rule)
  }
  return {
    element,
    ...(count > 1 && { count }),
    states,
    aria,
    tokens: values,
    rules,
    ...(unreadableSheets > 0 && { unreadableSheets }),
  }
}
