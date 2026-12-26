import type { Rule } from 'eslint'

import { componentDocsUrl } from '../component-index.js'
import { camelize, hyphenate } from '../native-attributes.js'
import {
  createGhostTemplateVisitor,
  staticAttributeName,
  staticAttributeValue,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/** Whether `accepted`, written as TypeScript union members, has `value`. */
function accepts(
  accepted: readonly string[],
  value: string | number | boolean,
): boolean {
  return (
    accepted.includes(typeof value) ||
    accepted.includes(typeof value === 'string' ? `'${value}'` : String(value))
  )
}

/** The value that `:name="text"` would pass, if it is one. */
function parseLiteral(text: string): number | boolean | undefined {
  if (text === 'true' || text === 'false') return text === 'true'
  return text.trim() === '' || Number.isNaN(Number(text))
    ? undefined
    : Number(text)
}

/**
 * Reports a literal value that the type of a prop excludes. Only props whose
 * type consists of literals, `boolean` and `number` are checked, and only when
 * the template holds the value itself: `size="lg"`, `:size="'lg'"`,
 * `:loading="true"`. Variables, conditions and spreads are left to vue-tsc.
 */
export const noInvalidLiterals: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow literal prop values that a GhostVue component does not accept',
      recommended: true,
      url: ruleDocsUrl('no-invalid-literals'),
    },
    schema: [],
    messages: {
      invalidLiteral:
        "{{component}} from {{packageName}} does not accept {{value}} for '{{name}}'. Accepted: {{values}}. See {{docs}}",
      stringLiteral:
        '{{name}}="{{value}}" passes a string, but \'{{name}}\' of {{component}} from {{packageName}} takes {{values}}. Bind it: :{{name}}="{{value}}". See {{docs}}',
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const { values } = component.contract
      for (const attribute of element.startTag.attributes) {
        const name = staticAttributeName(attribute)
        if (name === undefined) continue
        const prop = camelize(name)
        const accepted = Object.hasOwn(values, prop) ? values[prop] : undefined
        if (!accepted) continue
        const value = staticAttributeValue(attribute)
        if (value === undefined || accepts(accepted, value)) continue
        // Vue passes `true` for `disabled`, `disabled=""` and
        // `disabled="disabled"`.
        if (
          (value === '' || value === hyphenate(prop)) &&
          accepts(accepted, true)
        ) {
          continue
        }

        const intended =
          typeof value === 'string' ? parseLiteral(value) : undefined
        context.report({
          loc: attribute.loc,
          messageId:
            intended !== undefined && accepts(accepted, intended)
              ? 'stringLiteral'
              : 'invalidLiteral',
          data: {
            name,
            value:
              intended !== undefined && accepts(accepted, intended)
                ? String(value)
                : typeof value === 'string'
                  ? `'${value}'`
                  : String(value),
            component: component.name,
            packageName: component.packageName,
            values: accepted.join(' | '),
            docs: componentDocsUrl(component.contract),
          },
        })
      }
    })
  },
}
