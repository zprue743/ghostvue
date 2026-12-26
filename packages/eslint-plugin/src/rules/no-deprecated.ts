import type { Rule } from 'eslint'

import { componentDocsUrl } from '../component-index.js'
import { camelize } from '../native-attributes.js'
import {
  createGhostTemplateVisitor,
  staticArgument,
  staticAttributeName,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/**
 * Reports a component whose manifest status is `deprecated`, and a prop that
 * its manifest marks as deprecated, set as an attribute, with `v-bind:name` or
 * with `v-model:name`. The message quotes the description, which names the
 * replacement (docs/standards/component-stability.md#deprecation).
 */
export const noDeprecated: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Disallow deprecated GhostVue components and props',
      recommended: true,
      url: ruleDocsUrl('no-deprecated'),
    },
    schema: [],
    messages: {
      deprecatedComponent:
        '{{component}} from {{packageName}} is deprecated. {{note}} See {{docs}}',
      deprecatedProp:
        "'{{name}}' of {{component}} from {{packageName}} is deprecated. {{note}} See {{docs}}",
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const { deprecated } = component.contract
      if (!deprecated) return
      const data = {
        component: component.name,
        packageName: component.packageName,
        docs: componentDocsUrl(component.contract),
      }
      if (deprecated.component !== null) {
        context.report({
          loc: element.startTag.loc,
          messageId: 'deprecatedComponent',
          data: { ...data, note: deprecated.component },
        })
      }
      for (const attribute of element.startTag.attributes) {
        const name =
          attribute.directive && attribute.key.name.name === 'model'
            ? (staticArgument(attribute) ??
              (attribute.key.argument === null ? 'modelValue' : undefined))
            : staticAttributeName(attribute)
        if (name === undefined) continue
        const prop = camelize(name)
        if (!Object.hasOwn(deprecated.props, prop)) continue
        context.report({
          loc: attribute.key.loc,
          messageId: 'deprecatedProp',
          data: { ...data, name, note: deprecated.props[prop] ?? '' },
        })
      }
    })
  },
}
