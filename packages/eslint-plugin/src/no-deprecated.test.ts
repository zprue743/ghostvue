/** @vitest-environment node */

import { RuleTester } from 'eslint'
import vueParser from 'vue-eslint-parser'
import { describe, it, vi } from 'vitest'

import type * as ComponentIndex from './component-index.js'
import { rules } from './index.js'

// No released component is deprecated yet, so this file marks two of them.
vi.mock('./component-index.js', async (importOriginal) => {
  const original = await importOriginal<typeof ComponentIndex>()
  return {
    ...original,
    lookupComponentContract: (
      ...args: Parameters<typeof original.lookupComponentContract>
    ): ComponentIndex.GhostComponentContract | undefined => {
      const contract = original.lookupComponentContract(...args)
      if (contract === undefined) return undefined
      const deprecated = {
        GhostDialog: {
          component: null,
          props: { open: 'Use `visible` instead.' },
        },
        GhostCard: { component: 'Use GhostPanel instead.', props: {} },
      }[args[1]]
      return deprecated ? { ...contract, deprecated } : contract
    },
  }
})

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const filename = 'Fixture.vue'

function sfc(template: string): string {
  return `<script setup>\nimport { GhostButton, GhostCard, GhostDialog } from '@ghostvue/vue'\n</script>\n<template>\n${template}\n</template>\n`
}

new RuleTester({
  languageOptions: {
    parser: vueParser,
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
}).run('no-deprecated', rules['no-deprecated'], {
  valid: [
    { filename, code: sfc('<GhostButton disabled>Go</GhostButton>') },
    // A spread and a dynamic argument may or may not set the prop.
    {
      filename,
      code: sfc(
        '<GhostDialog v-bind="attrs" :[name]="x" v-model:[name]="y" />',
      ),
    },
  ],
  invalid: [
    ...['open', ':open="x"', 'v-model:open="x"'].map((usage) => ({
      filename,
      code: sfc(`<GhostDialog ${usage} />`),
      errors: [
        {
          messageId: 'deprecatedProp',
          data: {
            name: 'open',
            component: 'GhostDialog',
            packageName: '@ghostvue/vue',
            note: 'Use `visible` instead.',
            docs: 'https://github.com/zprue743/ghostvue/blob/master/docs/components/dialog.md',
          },
        },
      ],
    })),
    {
      filename,
      code: sfc('<GhostCard>Text</GhostCard>'),
      errors: [{ messageId: 'deprecatedComponent' }],
    },
  ],
})
