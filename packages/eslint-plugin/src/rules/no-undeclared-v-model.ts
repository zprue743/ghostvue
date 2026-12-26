import type { Rule } from 'eslint'

import { componentDocsUrl } from '../component-index.js'
import { closestName, didYouMean, writtenLike } from '../corrections.js'
import { camelize } from '../native-attributes.js'
import {
  boundPropName,
  createGhostTemplateVisitor,
  formatNames,
  staticArgument,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/**
 * Reports `v-model` / `v-model:name` on a resolved GhostVue component when the
 * manifest declares no model for that prop. Dynamic arguments
 * (`v-model:[name]`) are skipped; modifiers and value types are not checked.
 */
export const noUndeclaredVModel: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow v-model bindings that a GhostVue component does not declare',
      recommended: true,
      url: ruleDocsUrl('no-undeclared-v-model'),
    },
    hasSuggestions: true,
    schema: [],
    messages: {
      undeclaredModel:
        "{{component}} from {{packageName}} does not declare {{directive}} (model prop '{{prop}}').{{hint}} Declared models: {{models}}. See {{docs}}",
      useModel: "Use '{{directive}}'.",
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const models = new Set(component.contract.models)
      const { attributes } = element.startTag
      const bound = new Set(attributes.map(boundPropName))
      for (const attribute of attributes) {
        if (!attribute.directive || attribute.key.name.name !== 'model') {
          continue
        }
        const argument = staticArgument(attribute)
        if (argument === undefined) continue
        // Vue camelizes the v-model argument when matching it to a prop.
        const prop = argument === null ? 'modelValue' : camelize(argument)
        if (models.has(prop)) continue

        // A component with one model leaves no doubt which one is meant.
        const model =
          closestName(prop, models) ??
          (models.size === 1 ? [...models][0] : undefined)
        const suffix =
          model === undefined || model === 'modelValue'
            ? ''
            : `:${writtenLike(argument ?? '', model)}`
        const meant =
          model === undefined || bound.has(model)
            ? undefined
            : `v-model${suffix}`
        const { name: directive, argument: written } = attribute.key
        context.report({
          loc: attribute.key.loc,
          messageId: 'undeclaredModel',
          suggest:
            meant === undefined
              ? []
              : [
                  {
                    messageId: 'useModel',
                    data: { directive: meant },
                    fix: (fixer) =>
                      fixer.replaceTextRange(
                        [
                          directive.range[0],
                          written?.range[1] ?? directive.range[1],
                        ],
                        meant,
                      ),
                  },
                ],
          data: {
            hint: didYouMean(meant),
            component: component.name,
            packageName: component.packageName,
            directive: argument === null ? 'v-model' : `v-model:${argument}`,
            prop,
            models: formatNames(component.contract.models),
            docs: componentDocsUrl(component.contract),
          },
        })
      }
    })
  },
}
