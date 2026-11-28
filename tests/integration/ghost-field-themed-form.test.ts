import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, reactive, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '../../packages/themes/src/index'
import {
  GhostForm,
  type GhostFormExposed,
  type StandardSchemaV1,
} from '../../packages/vue/src/index'

describe('themed GhostField inside GhostForm', () => {
  it('forwards name and leaves invalid undefined by default so GhostForm state applies', async () => {
    const values = reactive({ supportEmail: 'bad' })
    const formRef = ref<GhostFormExposed | null>(null)
    const schema: StandardSchemaV1<{ supportEmail: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: () => ({
          issues: [{ message: 'Schema email error', path: ['supportEmail'] }],
        }),
      },
    }

    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostInput,
        },
        setup: () => ({ formRef, schema, values }),
        template: `
          <GhostForm ref="formRef" :schema="schema" :values="values">
            <GhostField name="supportEmail" data-test="themed-field">
              <template #default="{ invalid, error }">
                <GhostFieldLabel>Support email</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostInput v-bind="field" v-model="values.supportEmail" data-test="themed-input" />
                </GhostFieldControl>
                <GhostFieldError />
                <span data-test="themed-slot">{{ invalid }}:{{ error }}</span>
              </template>
            </GhostField>
          </GhostForm>
        `,
      }),
    )

    await formRef.value?.validate()
    await flushPromises()

    expect(
      wrapper.get('[data-test="themed-input"]').attributes('aria-invalid'),
    ).toBe('true')
    expect(wrapper.get('[data-test="themed-slot"]').text()).toBe(
      'true:Schema email error',
    )
    expect(
      wrapper.get('[data-test="themed-field"] [data-part="error"]').text(),
    ).toBe('Schema email error')

    wrapper.unmount()
  })
})
