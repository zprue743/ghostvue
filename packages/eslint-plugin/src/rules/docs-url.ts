const RULE_DOCS_BASE_URL = 'https://ghostvue.dev/tooling/eslint-plugin'

/** Rule documentation anchor on the public ESLint plugin page. */
export function ruleDocsUrl(ruleName: string): string {
  return `${RULE_DOCS_BASE_URL}#${ruleName}`
}
