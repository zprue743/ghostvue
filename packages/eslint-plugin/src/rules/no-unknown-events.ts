import type { Rule } from 'eslint'

import { componentDocsUrl } from '../component-index.js'
import {
  closestName,
  didYouMean,
  renameSuggestion,
  writtenLike,
} from '../corrections.js'
import { defaultHostContract, resolveHost } from '../host.js'
import { camelize } from '../native-attributes.js'
import { isNativeEvent } from '../native-events.js'
import {
  createGhostTemplateVisitor,
  formatNames,
  hasUnresolvedAttributes,
  staticArgument,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/** Hooks that Vue calls on any component: `@vue:mounted`, `@vnode-mounted`. */
const VNODE_HOOK = /^(?:vue:|vnode)/u

/** The native spelling of an event name: `key-down` and `keyDown`. */
const lowercase = (name: string) => name.replaceAll('-', '').toLowerCase()

/**
 * Reports `@name` on a resolved GhostVue component when the component does not
 * emit that event and no browser sends it. A listener for an event that the
 * component does not declare is added to the element it renders, so every
 * native name is accepted. `v-on="object"` and dynamic arguments (`@[name]`)
 * are skipped, and so is an element whose `as` renders a component, or may do
 * so because a spread can set it.
 */
export const noUnknownEvents: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow listeners for events that a GhostVue component does not emit and no browser sends',
      recommended: true,
      url: ruleDocsUrl('no-unknown-events'),
    },
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    messages: {
      unknownEvent:
        "{{component}} from {{packageName}} does not emit '{{name}}', and it is not a native event.{{hint}} Declared events: {{events}}. See {{docs}}",
      nativeEventCase:
        "'{{name}}' never fires, because native event names are lowercase. Listen for '{{native}}'.",
      rename: "Replace '{{written}}' with '{{name}}'.",
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const { contract } = component
      if (
        resolveHost(element, contract).kind === 'component' ||
        (contract.props.includes('as') && hasUnresolvedAttributes(element))
      ) {
        return
      }
      const events = [
        ...component.contract.events,
        ...(defaultHostContract(component)?.events ?? []),
      ]
      const declared = new Set(events.map(camelize))
      const { attributes } = element.startTag
      const listeners = attributes.map((attribute) =>
        attribute.directive && attribute.key.name.name === 'on'
          ? (staticArgument(attribute) ?? '')
          : '',
      )
      const listened = new Set(listeners.map(camelize))
      for (const attribute of attributes) {
        if (!attribute.directive || attribute.key.name.name !== 'on') continue
        const name = staticArgument(attribute)
        if (typeof name !== 'string') continue
        // Vue matches `value-change` and `valueChange` to the same event.
        if (declared.has(camelize(name))) continue
        if (isNativeEvent(name) || VNODE_HOOK.test(name)) continue

        const native = lowercase(name)
        const range = attribute.key.argument?.range
        if (isNativeEvent(native)) {
          context.report({
            loc: attribute.key.loc,
            messageId: 'nativeEventCase',
            data: { name, native },
            // Never two listeners for one event: which one stays is a choice.
            // The others count as they would be after their own correction.
            fix:
              range &&
              listeners.filter((other) => lowercase(other) === native)
                .length === 1
                ? (fixer) => fixer.replaceTextRange(range, native)
                : null,
          })
          continue
        }
        const closest = closestName(name, events)
        const meant =
          closest === undefined || listened.has(camelize(closest))
            ? undefined
            : writtenLike(name, closest)
        context.report({
          loc: attribute.key.loc,
          messageId: 'unknownEvent',
          suggest: renameSuggestion(range, name, meant),
          data: {
            hint: didYouMean(meant),
            name,
            component: component.name,
            packageName: component.packageName,
            events: formatNames(events),
            docs: componentDocsUrl(component.contract),
          },
        })
      }
    })
  },
}
