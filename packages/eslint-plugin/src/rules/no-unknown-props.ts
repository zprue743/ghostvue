import type { Rule } from 'eslint'

import {
  componentDocsUrl,
  lookupComponentContract,
} from '../component-index.js'
import {
  closestName,
  didYouMean,
  importThemedFix,
  renameAttributeSuggestion,
  writtenLike,
} from '../corrections.js'
import { defaultHostContract, resolveHost } from '../host.js'
import {
  camelize,
  isAllowedNonPropAttribute,
  isKnownElement,
} from '../native-attributes.js'
import {
  boundPropName,
  createGhostTemplateVisitor,
  formatNames,
  staticAttributeName,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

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
    hasSuggestions: true,
    schema: [],
    messages: {
      unknownProp:
        "'{{name}}' is not a prop of {{component}} from {{packageName}} and is not a native, ARIA, or data attribute.{{hint}} Declared props: {{props}}. See {{docs}}",
      wrongElement:
        "'{{name}}' is not a prop of {{component}} from {{packageName}}, and the <{{element}}> it renders has no '{{name}}' attribute. Declared props: {{props}}. See {{docs}}",
      themedOnlyProp:
        "'{{name}}' is not a prop of {{component}} from {{packageName}}, but {{component}} from @ghostvue/themes has it. Import the themed component, or remove '{{name}}'. See {{docs}}",
      rename: "Replace '{{written}}' with '{{name}}'.",
      importThemed: 'Import {{component}} from @ghostvue/themes.',
    },
  },
  create(context) {
    return createGhostTemplateVisitor(context, (element, component) => {
      const props = new Set(component.contract.props)
      const host = resolveHost(element, component.contract)
      if (host.kind === 'component') return
      for (const name of defaultHostContract(component)?.props ?? []) {
        props.add(name)
      }
      const rendered =
        host.kind === 'element' && isKnownElement(host.element)
          ? host.element
          : undefined
      const themedProps =
        component.packageName === '@ghostvue/vue'
          ? lookupComponentContract('@ghostvue/themes', component.name)?.props
          : undefined
      const { attributes } = element.startTag
      const written = new Set(attributes.map(boundPropName))
      for (const attribute of attributes) {
        const name = staticAttributeName(attribute)
        if (name === undefined) continue

        // Vue normalizes `max-value` and `maxValue` to the same prop key.
        if (props.has(name) || props.has(camelize(name))) continue
        if (isAllowedNonPropAttribute(name, rendered)) continue

        const messageId = themedProps?.includes(camelize(name))
          ? 'themedOnlyProp'
          : rendered && isAllowedNonPropAttribute(name)
            ? 'wrongElement'
            : 'unknownProp'
        const closest =
          messageId === 'unknownProp' ? closestName(name, props) : undefined
        const meant =
          closest === undefined || written.has(closest)
            ? undefined
            : writtenLike(name, closest)
        const importThemed =
          messageId === 'themedOnlyProp' && component.imported
            ? importThemedFix(context, component.imported)
            : undefined
        context.report({
          loc: attribute.key.loc,
          messageId,
          suggest: importThemed
            ? [
                {
                  messageId: 'importThemed',
                  data: { component: component.name },
                  fix: importThemed,
                },
              ]
            : renameAttributeSuggestion(attribute, name, meant),
          data: {
            name,
            hint: didYouMean(meant),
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
