/** @vitest-environment node */

import { ESLint, Linter, type Rule } from 'eslint'
import vue from 'eslint-plugin-vue'
import { describe, expect, it } from 'vitest'

import { skipInGenericSfc } from '../../scripts/lib/eslint-generic-sfc.js'

// Reports every program so a skipped rule is distinguishable from a rule that
// ran and found nothing.
const probe: Rule.RuleModule = {
  meta: { type: 'problem', schema: [], messages: { ran: 'ran' } },
  create(context) {
    return {
      Program(node) {
        context.report({ node, messageId: 'ran' })
      },
    }
  },
}

function lint(code: string, filename: string): string[] {
  const linter = new Linter()
  return linter
    .verify(
      code,
      [
        ...vue.configs['flat/base'],
        {
          files: ['**/*.{vue,js}'],
          plugins: { test: { rules: { probe: skipInGenericSfc(probe) } } },
          rules: { 'test/probe': 'error' },
        },
      ],
      filename,
    )
    .map((message) => message.ruleId ?? message.message)
}

describe('skipInGenericSfc', () => {
  it('skips a <script setup> SFC that declares generics', () => {
    expect(
      lint(
        '<script setup lang="ts" generic="T extends string">\nconst a = 1\n</script>\n',
        'Generic.vue',
      ),
    ).toEqual([])
  })

  it('skips a multi-line generic attribute declared before setup', () => {
    expect(
      lint(
        '<script\n  lang="ts"\n  generic="\n    A extends string,\n    B = A\n  "\n  setup\n>\nconst a = 1\n</script>\n',
        'GenericMultiline.vue',
      ),
    ).toEqual([])
  })

  it('still runs in a <script setup> SFC without generics', () => {
    expect(
      lint('<script setup lang="ts">\nconst a = 1\n</script>\n', 'Plain.vue'),
    ).toEqual(['test/probe'])
  })

  it('still runs outside Vue files', () => {
    expect(lint('const a = 1\n', 'plain.js')).toEqual(['test/probe'])
  })
})

describe('repository ESLint config', () => {
  it('swaps no-unnecessary-type-arguments for the generic-aware copy in .vue files only', async () => {
    const eslint = new ESLint()
    const vueConfig = (await eslint.calculateConfigForFile(
      'packages/vue/src/GhostCheckbox.vue',
    )) as Linter.Config
    const tsConfig = (await eslint.calculateConfigForFile(
      'packages/vue/src/use-ghost-checkbox-group.ts',
    )) as Linter.Config

    expect(
      vueConfig.rules?.['@typescript-eslint/no-unnecessary-type-arguments'],
    ).toEqual([0])
    expect(vueConfig.rules?.['ghostvue/no-unnecessary-type-arguments']).toEqual(
      [2],
    )
    expect(
      tsConfig.rules?.['@typescript-eslint/no-unnecessary-type-arguments'],
    ).toEqual([2])
  })
})
