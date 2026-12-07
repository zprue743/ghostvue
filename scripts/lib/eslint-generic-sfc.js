/**
 * Detects Vue SFCs whose `<script setup>` declares a `generic` attribute and
 * wraps an ESLint rule so it skips exactly those files.
 *
 * vue-eslint-parser types SFC generics as their constraints, so type-aware
 * rules can report false positives that only occur in these files. Wrapping
 * the rule keeps it active for every other `.vue` file, and new generic SFCs
 * are covered without a hand-maintained file list.
 */

/**
 * @param {import('eslint').Rule.RuleContext} context
 * @returns {boolean}
 */
export function isGenericScriptSetupSfc(context) {
  const services = context.sourceCode.parserServices
  // Outside vue-eslint-parser (for example a `.ts` file) there is no SFC
  // document, so the wrapped rule runs normally.
  const fragment =
    typeof services?.getDocumentFragment === 'function'
      ? services.getDocumentFragment()
      : null
  if (!fragment) return false
  return fragment.children.some(
    (node) =>
      node.type === 'VElement' &&
      node.name === 'script' &&
      node.startTag.attributes.some(isGenericAttribute),
  )
}

/**
 * vue-eslint-parser parses `generic="..."` as a directive whose value is a
 * type-parameter list, so its key is a `VDirectiveKey`. A plain attribute key
 * is accepted too in case a parser version treats it as ordinary markup.
 *
 * @param {{ key: { type: string, name: string | { name: string } } }} attribute
 * @returns {boolean}
 */
function isGenericAttribute(attribute) {
  const { key } = attribute
  if (key.type === 'VDirectiveKey' && typeof key.name === 'object') {
    return key.name.name === 'generic'
  }
  return key.name === 'generic'
}

/**
 * Returns a copy of `rule` that reports nothing in generic `<script setup>`
 * SFCs and behaves exactly like `rule` everywhere else.
 *
 * @param {import('eslint').Rule.RuleModule} rule
 * @returns {import('eslint').Rule.RuleModule}
 */
export function skipInGenericSfc(rule) {
  return {
    ...rule,
    create(context) {
      if (isGenericScriptSetupSfc(context)) return {}
      return rule.create(context)
    },
  }
}
