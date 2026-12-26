/** @vitest-environment node */

import { Linter, RuleTester } from 'eslint'
import vueParser from 'vue-eslint-parser'
import { describe, expect, it } from 'vitest'

import plugin, { rules } from './index.js'
import { closestName } from './corrections.js'

// RuleTester drives its own describe/it; route them through Vitest.
RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const languageOptions = {
  parser: vueParser,
  ecmaVersion: 'latest',
  sourceType: 'module',
} as const
const ruleTester = new RuleTester({ languageOptions })

const filename = 'Fixture.vue'

/** A `<script setup>` SFC with the given imports and template body. */
function sfc(imports: string, template: string): string {
  return `<script setup>\n${imports}\n</script>\n<template>\n${template}\n</template>\n`
}

const button = "import { GhostButton } from '@ghostvue/themes'"
const headlessButton = "import { GhostButton } from '@ghostvue/vue'"
const dialog = "import { GhostDialog } from '@ghostvue/themes'"
const select = "import { GhostSelect } from '@ghostvue/themes'"
const card = "import { GhostCard } from '@ghostvue/themes'"

/** One reported problem whose editor suggestion turns `before` into `after`. */
function suggests(
  imports: string,
  before: string,
  after: string,
  messageId: string,
  suggestion = 'rename',
) {
  return {
    filename,
    code: sfc(imports, before),
    // A suggestion waits for a person, so `eslint --fix` changes nothing.
    output: null,
    errors: [
      {
        messageId,
        suggestions: [
          { messageId: suggestion, output: sfc(imports, after) },
        ] as [{ messageId: string; output: string }],
      },
    ],
  }
}

/** One reported problem that offers no correction. */
function offersNothing(imports: string, code: string, messageId: string) {
  return {
    filename,
    code: sfc(imports, code),
    output: null,
    errors: [{ messageId }],
  }
}

/** One reported problem that `eslint --fix` corrects. */
function fixes(
  imports: string,
  before: string,
  after: string,
  messageId: string,
) {
  return {
    filename,
    code: sfc(imports, before),
    output: sfc(imports, after),
    errors: [{ messageId }],
  }
}

describe('closestName', () => {
  it.each([
    ['varient', ['tone', 'variant'], 'variant'],
    ['max-vlaue', ['maxValue', 'minValue'], 'maxValue'],
    ['MODELVALUE', ['modelValue'], 'modelValue'],
    // Too far away to be the same word.
    ['colour', ['tone', 'size'], undefined],
    ['on', ['as', 'size'], undefined],
    // Two names are equally close.
    ['valu', ['value', 'valus'], undefined],
    ['anything', [], undefined],
  ])('%s of %j is %s', (written, names, expected) => {
    expect(closestName(written, names)).toBe(expected)
  })
})

ruleTester.run('no-unknown-props corrections', rules['no-unknown-props'], {
  valid: [],
  invalid: [
    suggests(
      button,
      '<GhostButton varient="soft" />',
      '<GhostButton variant="soft" />',
      'unknownProp',
    ),
    // The value and the way the name is written stay.
    suggests(
      button,
      '<GhostButton :lodaing="a ? b : c" />',
      '<GhostButton :loading="a ? b : c" />',
      'unknownProp',
    ),
    suggests(
      "import { GhostCalendar } from '@ghostvue/vue'",
      '<GhostCalendar v-bind:max-vaule="limit" />',
      '<GhostCalendar v-bind:max-value="limit" />',
      'unknownProp',
    ),
    // `:lodaing` alone reads the variable `lodaing`, which has to stay.
    suggests(
      button,
      '<GhostButton :lodaing />',
      '<GhostButton :loading="lodaing" />',
      'unknownProp',
    ),
    // Modifiers belong to the name, so the value goes after them.
    suggests(
      button,
      '<GhostButton :lodaing.camel />',
      '<GhostButton :loading.camel="lodaing" />',
      'unknownProp',
    ),
    // The element has the right prop too, so this one is not a typo of it.
    offersNothing(
      button,
      '<GhostButton varient="soft" variant="solid" />',
      'unknownProp',
    ),
    offersNothing(button, '<GhostButton colour="red" />', 'unknownProp'),
    // `v-model` sets the prop as well.
    offersNothing(
      dialog,
      '<GhostDialog v-model:open="a" :opne="b" />',
      'unknownProp',
    ),
  ],
})

const themedOnly = (before: string, after: string, tag = 'GhostButton') => ({
  filename,
  code: sfc(before, `<${tag} variant="soft" />`),
  output: null,
  errors: [
    {
      messageId: 'themedOnlyProp',
      suggestions: [
        {
          messageId: 'importThemed',
          output: sfc(after, `<${tag} variant="soft" />`),
        },
      ] as [{ messageId: string; output: string }],
    },
  ],
})

ruleTester.run('wrong package layer', rules['no-unknown-props'], {
  valid: [],
  invalid: [
    themedOnly(headlessButton, button),
    themedOnly(
      'import { GhostButton } from "@ghostvue/vue";',
      'import { GhostButton } from "@ghostvue/themes";',
    ),
    // The other names of the import stay where they are.
    themedOnly(
      "import { GhostButton, useGhostToast } from '@ghostvue/vue'",
      "import { GhostButton } from '@ghostvue/themes'\nimport { useGhostToast } from '@ghostvue/vue'",
    ),
    themedOnly(
      "import {\n  GhostPortal,\n  GhostButton as Btn,\n} from '@ghostvue/vue'",
      "import { GhostButton as Btn } from '@ghostvue/themes'\nimport {\n  GhostPortal,\n} from '@ghostvue/vue'",
      'Btn',
    ),
    // An import of the themed package is reused.
    themedOnly(
      "import { GhostButton } from '@ghostvue/vue'\nimport { GhostCard } from '@ghostvue/themes'",
      "import { GhostCard, GhostButton } from '@ghostvue/themes'",
    ),
    themedOnly(
      "import { GhostCard } from '@ghostvue/themes/components'\nimport { GhostPortal, GhostButton } from '@ghostvue/vue'",
      "import { GhostCard, GhostButton } from '@ghostvue/themes/components'\nimport { GhostPortal } from '@ghostvue/vue'",
    ),
    // A namespace has no single name to move.
    {
      filename,
      code: sfc(
        "import * as G from '@ghostvue/vue'",
        '<G.GhostButton variant="soft" />',
      ),
      output: null,
      errors: [{ messageId: 'themedOnlyProp' }],
    },
  ],
})

ruleTester.run('no-unknown-slots corrections', rules['no-unknown-slots'], {
  valid: [],
  invalid: [
    suggests(
      card,
      '<GhostCard><template #haeder>A</template></GhostCard>',
      '<GhostCard><template #header>A</template></GhostCard>',
      'unknownSlot',
    ),
    suggests(
      card,
      '<GhostCard><template v-slot:foter="{ a }">A</template></GhostCard>',
      '<GhostCard><template v-slot:footer="{ a }">A</template></GhostCard>',
      'unknownSlot',
    ),
    // The slot is already filled.
    offersNothing(
      card,
      '<GhostCard><template #header>A</template><template #haeder>B</template></GhostCard>',
      'unknownSlot',
    ),
    suggests(
      card,
      '<GhostCard #defaut>Body</GhostCard>',
      '<GhostCard #default>Body</GhostCard>',
      'unknownSlot',
    ),
    // Content without a template fills the default slot.
    offersNothing(
      card,
      '<GhostCard>Body<template #defaut>B</template></GhostCard>',
      'unknownSlot',
    ),
    suggests(
      card,
      '<GhostCard>\n  <template #defaut>B</template>\n</GhostCard>',
      '<GhostCard>\n  <template #default>B</template>\n</GhostCard>',
      'unknownSlot',
    ),
    offersNothing(
      card,
      '<GhostCard><template #sidebar>A</template></GhostCard>',
      'unknownSlot',
    ),
  ],
})

ruleTester.run(
  'no-undeclared-v-model corrections',
  rules['no-undeclared-v-model'],
  {
    valid: [],
    invalid: [
      suggests(
        dialog,
        '<GhostDialog v-model:opne="shown" />',
        '<GhostDialog v-model:open="shown" />',
        'undeclaredModel',
        'useModel',
      ),
      // It has one model, so no other can be meant.
      suggests(
        dialog,
        '<GhostDialog v-model="shown" />',
        '<GhostDialog v-model:open="shown" />',
        'undeclaredModel',
        'useModel',
      ),
      suggests(
        "import { GhostInput } from '@ghostvue/themes'",
        '<GhostInput v-model:value.trim="name" />',
        '<GhostInput v-model.trim="name" />',
        'undeclaredModel',
        'useModel',
      ),
      // It has several, and the name is close to none.
      offersNothing(
        select,
        '<GhostSelect v-model:choice="plan" />',
        'undeclaredModel',
      ),
      offersNothing(
        dialog,
        '<GhostDialog v-model:open="a" v-model="b" />',
        'undeclaredModel',
      ),
    ],
  },
)

ruleTester.run('no-unknown-events corrections', rules['no-unknown-events'], {
  valid: [],
  invalid: [
    suggests(
      dialog,
      '<GhostDialog @update:opne.once="go" />',
      '<GhostDialog @update:open.once="go" />',
      'unknownEvent',
    ),
    // Native names have one right spelling, so this is safe to apply.
    fixes(
      button,
      '<GhostButton @keyDown.enter="go" />',
      '<GhostButton @keydown.enter="go" />',
      'nativeEventCase',
    ),
    // Two listeners for one event are left to a person.
    offersNothing(
      button,
      '<GhostButton @keydown="a" @keyDown="b" />',
      'nativeEventCase',
    ),
    // Correcting both would write the same listener twice.
    {
      filename,
      code: sfc(button, '<GhostButton @keyDown="a" @key-down="b" />'),
      output: null,
      errors: [
        { messageId: 'nativeEventCase' },
        { messageId: 'nativeEventCase' },
      ],
    },
  ],
})

ruleTester.run(
  'no-invalid-literals corrections',
  rules['no-invalid-literals'],
  {
    valid: [],
    invalid: [
      suggests(
        button,
        '<GhostButton variant="sloid" />',
        '<GhostButton variant="solid" />',
        'invalidLiteral',
        'useValue',
      ),
      suggests(
        button,
        `<GhostButton :variant="'sotf'" />`,
        `<GhostButton :variant="'soft'" />`,
        'invalidLiteral',
        'useValue',
      ),
      offersNothing(
        button,
        '<GhostButton variant="danger" />',
        'invalidLiteral',
      ),
      fixes(
        button,
        '<GhostButton loading="false" />',
        '<GhostButton :loading="false" />',
        'stringLiteral',
      ),
      fixes(
        button,
        '<GhostButton loading=true />',
        '<GhostButton :loading=true />',
        'stringLiteral',
      ),
      // `010` is not a number that a template may contain.
      offersNothing(
        "import { GhostTextarea } from '@ghostvue/vue'",
        '<GhostTextarea max-rows="010" />',
        'stringLiteral',
      ),
    ],
  },
)

describe('applying corrections', () => {
  const linter = new Linter({ configType: 'flat' })
  const config: Linter.Config = {
    files: ['**/*.vue'],
    languageOptions,
    plugins: { ghostvue: plugin },
    rules: Object.fromEntries(
      Object.keys(rules).map((name) => [`ghostvue/${name}`, 'error']),
    ),
  }
  const broken = sfc(
    "import { GhostButton } from '@ghostvue/vue'",
    '<GhostButton loading="true" @keyDown="go(\'keyDown\')" varient="loading">Save</GhostButton>',
  )

  it('fixes only what has one answer, and does nothing the second time', () => {
    const first = linter.verifyAndFix(broken, config, { filename })
    expect(first.output).toBe(
      sfc(
        "import { GhostButton } from '@ghostvue/vue'",
        '<GhostButton :loading="true" @keydown="go(\'keyDown\')" varient="loading">Save</GhostButton>',
      ),
    )
    const second = linter.verifyAndFix(first.output, config, { filename })
    expect(second.fixed).toBe(false)
    expect(second.output).toBe(first.output)
  })

  it('names the correction in the message, for tools that show only text', () => {
    const [problem] = linter.verify(
      sfc(button, '<GhostButton varient="soft">Save</GhostButton>'),
      config,
      { filename },
    )
    expect(problem?.message).toContain("Did you mean 'variant'?")
  })
})
