import type { Rule } from 'eslint'
import type { AST } from 'vue-eslint-parser'

import {
  componentDocsUrl,
  type GhostComponentContract,
  lookupComponentContract,
} from '../component-index.js'
import {
  camelize,
  isAllowedNonPropAttribute,
  isKnownElement,
} from '../native-attributes.js'
import { createGhostTemplateVisitor, formatNames } from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/**
 * Component that a polymorphic part renders when `as` is omitted. The part
 * passes its attributes on, so the props of that component are valid too.
 */
const DEFAULT_HOSTS: Readonly<Record<string, string>> = {
  GhostMentionInput: 'GhostTextarea',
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
function resolveHost(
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

/**
 * Reports a static attribute or `v-bind:name` on a resolved GhostVue component
 * when the name is neither a manifest prop nor an attribute of the element the
 * component renders. When that element is not known, a name that any element
 * has is accepted. Object spreads (`v-bind="attrs"`), dynamic arguments
 * (`:[name]`), and `.prop`/`.attr` bindings are skipped because they carry no
 * static prop name, and so is an element whose `as` renders a component.
 * Value types are left to vue-tsc.
 */
export const noUnknownProps: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow attributes on GhostVue components that are neither declared props nor ARIA, data, or native attributes of the rendered element',
      recommended: true,
      url: ruleDocsUrl('no-unknown-props'),
    },
    schema: [],
    messages: {
      unknownProp:
        "'{{name}}' is not a prop of {{component}} from {{packageName}} and is not a native, ARIA, or data attribute. Declared props: {{props}}. See {{docs}}",
      wrongElement:
        "'{{name}}' is not a prop of {{component}} from {{packageName}}, and the <{{element}}> it renders has no '{{name}}' attribute. Declared props: {{props}}. See {{docs}}",
      themedOnlyProp:
        "'{{name}}' is not a prop of {{component}} from {{packageName}}, but {{component}} from @ghostvue/themes has it. Import the themed component, or remove '{{name}}'. See {{docs}}",
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const props = new Set(component.contract.props)
      const host = resolveHost(element, component.contract)
      if (host.kind === 'component') return
      const defaultHost = DEFAULT_HOSTS[component.name]
      if (defaultHost) {
        const contract = lookupComponentContract(
          component.packageName,
          defaultHost,
        )
        for (const name of contract?.props ?? []) props.add(name)
      }
      const rendered =
        host.kind === 'element' && isKnownElement(host.element)
          ? host.element
          : undefined
      const themedProps =
        component.packageName === '@ghostvue/vue'
          ? lookupComponentContract('@ghostvue/themes', component.name)?.props
          : undefined
      for (const attribute of element.startTag.attributes) {
        let name: string
        if (attribute.directive) {
          const key = attribute.key
          if (key.name.name !== 'bind') continue
          if (key.argument?.type !== 'VIdentifier') continue
          if (
            key.modifiers.some(
              (modifier) =>
                modifier.name === 'prop' || modifier.name === 'attr',
            )
          ) {
            continue
          }
          name = key.argument.rawName
        } else {
          name = attribute.key.rawName
        }

        // Vue normalizes `max-value` and `maxValue` to the same prop key.
        if (props.has(name) || props.has(camelize(name))) continue
        if (isAllowedNonPropAttribute(name, rendered)) continue

        context.report({
          loc: attribute.key.loc,
          messageId: themedProps?.includes(camelize(name))
            ? 'themedOnlyProp'
            : rendered && isAllowedNonPropAttribute(name)
              ? 'wrongElement'
              : 'unknownProp',
          data: {
            name,
            element: rendered ?? '',
            component: component.name,
            packageName: component.packageName,
            props: formatNames([...props]),
            docs: componentDocsUrl(component.contract),
          },
        })
      }
    })
  },
}
