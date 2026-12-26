import type { Rule } from 'eslint'

import { componentDocsUrl } from '../component-index.js'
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
    schema: [],
    messages: {
      unknownEvent:
        "{{component}} from {{packageName}} does not emit '{{name}}', and it is not a native event. Declared events: {{events}}. See {{docs}}",
      nativeEventCase:
        "'{{name}}' never fires, because native event names are lowercase. Listen for '{{native}}'.",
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
      for (const attribute of element.startTag.attributes) {
        if (!attribute.directive || attribute.key.name.name !== 'on') continue
        const name = staticArgument(attribute)
        if (typeof name !== 'string') continue
        // Vue matches `value-change` and `valueChange` to the same event.
        if (declared.has(camelize(name))) continue
        if (isNativeEvent(name) || VNODE_HOOK.test(name)) continue

        const native = name.replaceAll('-', '').toLowerCase()
        if (isNativeEvent(native)) {
          context.report({
            loc: attribute.key.loc,
            messageId: 'nativeEventCase',
            data: { name, native },
          })
          continue
        }
        context.report({
          loc: attribute.key.loc,
          messageId: 'unknownEvent',
          data: {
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
