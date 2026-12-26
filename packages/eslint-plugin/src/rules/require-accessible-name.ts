import type { Rule } from 'eslint'
import type { AST } from 'vue-eslint-parser'

import { componentDocsUrl } from '../component-index.js'
import { camelize } from '../native-attributes.js'
import {
  createGhostTemplateVisitor,
  hasUnresolvedAttributes,
  type ResolvedGhostComponent,
  staticArgument,
  staticAttributeName,
  staticAttributeValue,
} from '../template.js'
import { ruleDocsUrl } from './docs-url.js'

/**
 * Components that only an attribute on their own tag can name. Each one logs a
 * development warning when it has none (docs/warnings.md).
 */
export const NAMED_BY_ATTRIBUTE: ReadonlySet<string> = new Set([
  'GhostAvatarGroup',
  'GhostBoard',
  'GhostCarousel',
  'GhostDataGrid',
  'GhostGantt',
  'GhostListbox',
  'GhostMeter',
  'GhostQueryBuilder',
  'GhostScheduler',
  'GhostSplitterHandle',
  'GhostTagGroup',
])

type Resolve = (element: AST.VElement) => ResolvedGhostComponent | undefined

/** Value of an attribute, or `undefined` when the element does not set it. */
function attributeValue(
  element: AST.VElement,
  name: string,
): { readonly value: ReturnType<typeof staticAttributeValue> } | undefined {
  for (const attribute of element.startTag.attributes) {
    const own = staticAttributeName(attribute)
    if (own !== undefined && camelize(own) === camelize(name)) {
      return { value: staticAttributeValue(attribute) }
    }
  }
  return undefined
}

/** Whether one of the attributes holds text, or a value that may be text. */
function mayHaveText(element: AST.VElement, names: readonly string[]): boolean {
  return names.some((name) => {
    const attribute = attributeValue(element, name)
    if (!attribute) return false
    return typeof attribute.value !== 'string' || attribute.value.trim() !== ''
  })
}

const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby', 'title']

function isHidden(element: AST.VElement): boolean {
  const hidden = attributeValue(element, 'aria-hidden')
  return hidden !== undefined && String(hidden.value) !== 'false'
}

/** Elements whose text is never part of a name. */
const NAMELESS_ELEMENTS = new Set(['style', 'script', 'desc'])

/** Built-in tags that render content the template does not show. */
const OPAQUE_ELEMENTS = new Set(['component', 'slot'])

/**
 * Whether `node` could give the button around it a name. Everything that the
 * template does not settle counts: expressions, slots, `v-html`, spreads and
 * components other than `GhostIcon`, which draws a decorative icon.
 */
function mayName(
  node: AST.VElement | AST.VText | AST.VExpressionContainer,
  resolve: Resolve,
): boolean {
  if (node.type === 'VText') return node.value.trim() !== ''
  if (node.type === 'VExpressionContainer') return true
  if (isHidden(node) || NAMELESS_ELEMENTS.has(node.rawName)) return false
  const isNative = /^[a-z][a-zA-Z0-9]*$/u.test(node.rawName)
  if (!isNative && resolve(node)?.name !== 'GhostIcon') return true
  return (
    OPAQUE_ELEMENTS.has(node.rawName) ||
    mayHaveText(node, NAME_ATTRIBUTES) ||
    (node.rawName === 'img' && mayHaveText(node, ['alt'])) ||
    hasUnresolvedAttributes(node) ||
    setsContent(node) ||
    node.children.some((child) => mayName(child, resolve))
  )
}

/** DOM properties that Vue sets on the element, like `v-text` and `v-html`. */
const CONTENT_PROPERTIES = new Set(['textContent', 'innerText', 'innerHTML'])

function setsContent(element: AST.VElement): boolean {
  return element.startTag.attributes.some((attribute) => {
    if (!attribute.directive) {
      return CONTENT_PROPERTIES.has(camelize(attribute.key.rawName))
    }
    const directive = attribute.key.name.name
    if (directive === 'html' || directive === 'text') return true
    const name = directive === 'bind' ? staticArgument(attribute) : undefined
    return typeof name === 'string' && CONTENT_PROPERTIES.has(camelize(name))
  })
}

/** Whether an element around `element` names it as a label or hides it. */
function isLabelledOrHidden(element: AST.VElement, resolve: Resolve): boolean {
  let parent = element.parent
  while (parent.type === 'VElement') {
    if (
      parent.rawName === 'label' ||
      resolve(parent)?.contract.host?.element === 'label' ||
      isHidden(parent)
    ) {
      return true
    }
    parent = parent.parent
  }
  return false
}

/** Buttons that show only what the template puts in them. */
function isButtonNamedByContent(
  element: AST.VElement,
  component: ResolvedGhostComponent,
): boolean {
  if (component.name === 'GhostButton') return true
  if (component.name !== 'GhostCopyButton') return false
  // Without `icon-only` it renders its own "Copy" text.
  const iconOnly = attributeValue(element, 'icon-only')
  return (
    iconOnly !== undefined &&
    [true, '', 'icon-only'].some((value) => value === iconOnly.value)
  )
}

/**
 * Reports a button without text or a naming attribute, such as an icon-only
 * button, and a component that needs `aria-label` or `aria-labelledby` and has
 * neither. It stays silent when a spread, a slot, an expression or another
 * component could supply the name.
 */
export const requireAccessibleName: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Require an accessible name on GhostVue buttons and on components that cannot name themselves',
      recommended: true,
      url: ruleDocsUrl('require-accessible-name'),
    },
    schema: [],
    messages: {
      unnamedButton:
        '{{component}} from {{packageName}} has no accessible name. Add text, or give an icon-only button an aria-label. See {{docs}}',
      unnamedComponent:
        '{{component}} from {{packageName}} has no accessible name. Add aria-label, or aria-labelledby with the id of visible text. See {{docs}}',
    },
  },
  create(context) {
    return createGhostTemplateVisitor(
      context,
      (element, component, resolve) => {
        const isButton = isButtonNamedByContent(element, component)
        if (!isButton && !NAMED_BY_ATTRIBUTE.has(component.name)) return
        if (
          mayHaveText(element, NAME_ATTRIBUTES) ||
          hasUnresolvedAttributes(element) ||
          isHidden(element) ||
          isLabelledOrHidden(element, resolve)
        ) {
          return
        }
        if (
          isButton &&
          // A `<label for>` can point to the button from anywhere.
          (attributeValue(element, 'id') !== undefined ||
            setsContent(element) ||
            element.children.some((child) => mayName(child, resolve)))
        ) {
          return
        }
        context.report({
          loc: element.startTag.loc,
          messageId: isButton ? 'unnamedButton' : 'unnamedComponent',
          data: {
            component: component.name,
            packageName: component.packageName,
            docs: componentDocsUrl(component.contract),
          },
        })
      },
    )
  },
}
