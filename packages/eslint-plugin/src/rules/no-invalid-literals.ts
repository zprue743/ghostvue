import type { Rule } from 'eslint'
import type { AST } from 'vue-eslint-parser'

import { componentDocsUrl } from '../component-index.js'
import { closestName, didYouMean, quotedLike } from '../corrections.js'
import { camelize, hyphenate } from '../native-attributes.js'
import {
  boundPropName,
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

/** A value that means the same in the template with and without `:`. */
const PLAIN_LITERAL = /^(?:true|false|-?(?:0|[1-9]\d*)(?:\.\d+)?)$/u

/** Position of the string that an attribute passes, with its quotes. */
function stringRange(
  attribute: AST.VAttribute | AST.VDirective,
): AST.OffsetRange | undefined {
  return attribute.directive
    ? attribute.value?.expression?.range
    : attribute.value?.range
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
    fixable: 'code',
    hasSuggestions: true,
    schema: [],
    messages: {
      invalidLiteral:
        "{{component}} from {{packageName}} does not accept {{value}} for '{{name}}'.{{hint}} Accepted: {{values}}. See {{docs}}",
      stringLiteral:
        '{{name}}="{{value}}" passes a string, but \'{{name}}\' of {{component}} from {{packageName}} takes {{values}}. Bind it: :{{name}}="{{value}}". See {{docs}}',
      useValue: "Use '{{value}}'.",
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const { values } = component.contract
      const { attributes } = element.startTag
      for (const attribute of attributes) {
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
        const unbound = intended !== undefined && accepts(accepted, intended)
        const meant =
          typeof value === 'string' && value !== '' && !unbound
            ? closestName(
                value,
                accepted.flatMap((entry) => /^'(.*)'$/u.exec(entry)?.[1] ?? []),
              )
            : undefined
        const range = stringRange(attribute)
        const bindable =
          unbound &&
          !attribute.directive &&
          PLAIN_LITERAL.test(String(value)) &&
          !attributes.some(
            (other) => other !== attribute && boundPropName(other) === prop,
          )
        context.report({
          loc: attribute.loc,
          messageId: unbound ? 'stringLiteral' : 'invalidLiteral',
          fix: bindable
            ? (fixer) => fixer.insertTextBeforeRange(attribute.range, ':')
            : null,
          suggest:
            meant === undefined || !range
              ? []
              : [
                  {
                    messageId: 'useValue',
                    data: { value: meant },
                    fix: (fixer) =>
                      fixer.replaceTextRange(
                        range,
                        quotedLike(
                          context.sourceCode.text.slice(...range),
                          meant,
                        ),
                      ),
                  },
                ],
          data: {
            name,
            hint: didYouMean(meant),
            value: unbound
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
