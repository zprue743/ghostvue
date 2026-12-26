/**
 * Public entry point for `@ghostvue/eslint-plugin`: manifest-based usage rules
 * for GhostVue components in Vue templates.
 */
import type { ESLint, Linter, Rule } from 'eslint'

import { noDeprecated } from './rules/no-deprecated.js'
import { noInvalidLiterals } from './rules/no-invalid-literals.js'
import { noUndeclaredVModel } from './rules/no-undeclared-v-model.js'
import { noUnknownEvents } from './rules/no-unknown-events.js'
import { noUnknownProps } from './rules/no-unknown-props.js'
import { noUnknownSlots } from './rules/no-unknown-slots.js'
import { requireAccessibleName } from './rules/require-accessible-name.js'

/** Rules keyed by name, without the plugin namespace. */
export const rules = {
  'no-unknown-props': noUnknownProps,
  'no-unknown-slots': noUnknownSlots,
  'no-undeclared-v-model': noUndeclaredVModel,
  'no-unknown-events': noUnknownEvents,
  'no-invalid-literals': noInvalidLiterals,
  'no-deprecated': noDeprecated,
  'require-accessible-name': requireAccessibleName,
} satisfies Record<string, Rule.RuleModule>

/**
 * The plugin object for flat config. Register it under the `ghostvue`
 * namespace (`plugins: { ghostvue }`) so rule ids match the docs and the
 * recommended config.
 */
export interface GhostVueEslintPlugin extends ESLint.Plugin {
  meta: { name: string }
  rules: typeof rules
  configs: {
    /**
     * Enables every rule for `**\/*.vue`, as an error except `no-deprecated`,
     * which warns: deprecated API still works. Does not set a parser:
     * combine it with eslint-plugin-vue's flat configs, which install
     * vue-eslint-parser for `.vue` files.
     */
    recommended: Linter.Config
  }
}

const recommended: Linter.Config = {
  name: 'ghostvue/recommended',
  files: ['**/*.vue'],
  rules: {
    'ghostvue/no-unknown-props': 'error',
    'ghostvue/no-unknown-slots': 'error',
    'ghostvue/no-undeclared-v-model': 'error',
    'ghostvue/no-unknown-events': 'error',
    'ghostvue/no-invalid-literals': 'error',
    'ghostvue/no-deprecated': 'warn',
    'ghostvue/require-accessible-name': 'error',
  },
}

const plugin: GhostVueEslintPlugin = {
  meta: { name: '@ghostvue/eslint-plugin' },
  rules,
  configs: { recommended },
}

// The recommended config references the plugin object itself, so it is
// attached after construction instead of in the literal above.
recommended.plugins = { ghostvue: plugin }

export default plugin
