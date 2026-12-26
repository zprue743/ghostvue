import type { AST } from 'vue-eslint-parser'

import {
  type GhostComponentContract,
  lookupComponentContract,
} from './component-index.js'
import type { ResolvedGhostComponent } from './template.js'

/**
 * Component that a polymorphic part renders when `as` is omitted. The part
 * passes its attributes on, so the props of that component are valid too.
 */
const DEFAULT_HOSTS: Readonly<Record<string, string>> = {
  GhostMentionInput: 'GhostTextarea',
}

/** Contract of that component, whose props and events are accepted as well. */
export function defaultHostContract({
  name,
  packageName,
}: ResolvedGhostComponent): GhostComponentContract | undefined {
  const host = DEFAULT_HOSTS[name]
  return host === undefined
    ? undefined
    : lookupComponentContract(packageName, host)
}

/** What a template says about the element a component renders. */
type RenderedHost =
  /** `as` renders another component, which may take any name as its prop. */
  | { readonly kind: 'component' }
  | { readonly kind: 'element'; readonly element: string }
  | { readonly kind: 'unknown' }

const UNKNOWN_HOST: RenderedHost = { kind: 'unknown' }

/**
 * Resolves the host from the manifest record and the `as` prop. A dynamic,
 * bound or unrecorded host stays unknown: only a static tag name, or the
 * recorded element of a component without any `as`, is evidence.
 */
export function resolveHost(
  element: AST.VElement,
  contract: GhostComponentContract,
): RenderedHost {
  const { host, props } = contract
  let staticAs: string | undefined
  let mayBindAs = false
  if (props.includes('as')) {
    for (const attribute of element.startTag.attributes) {
      if (!attribute.directive) {
        if (attribute.key.rawName === 'as') staticAs = attribute.value?.value
      } else if (attribute.key.name.name === 'bind') {
        const argument = attribute.key.argument
        if (argument?.type === 'VIdentifier') {
          if (argument.rawName === 'as') return { kind: 'component' }
        } else {
          // `v-bind="attrs"` and `:[name]` can both set `as`.
          mayBindAs = true
        }
      }
    }
    // Vue resolves any other name as a component or a custom element.
    if (staticAs !== undefined && !/^[a-z][a-z0-9]*$/.test(staticAs)) {
      return { kind: 'component' }
    }
  }
  if (!host) return UNKNOWN_HOST
  if (!host.polymorphic) return { kind: 'element', element: host.element }
  if (mayBindAs) return UNKNOWN_HOST
  return { kind: 'element', element: staticAs ?? host.element }
}
