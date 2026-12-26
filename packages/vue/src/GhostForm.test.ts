import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, reactive, ref } from 'vue'

import { waitForFormResetDeferral } from './form-reset'
import type {
  GhostFormExposed,
  GhostFormSubmitPayload,
  StandardSchemaV1,
} from './ghost-form'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostForm from './GhostForm.vue'
import GhostInput from './GhostInput.vue'
import GhostNumberInput from './GhostNumberInput.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { useFocusScope } from './use-focus-scope'

interface ProfileInput {
  displayName: string
  supportEmail: string
  seatLimit: string
}

interface ProfileOutput {
  displayName: string
  supportEmail: string
  seatLimit: number
}

const profileSchema: StandardSchemaV1<ProfileInput, ProfileOutput> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate(raw) {
      const data = raw as ProfileInput
      const issues: StandardSchemaV1.Issue[] = []
      const displayName = data.displayName.trim()
      if (!displayName) {
        issues.push({
          message: 'Enter a display name.',
          path: ['displayName'],
        })
      }
      const supportEmail = data.supportEmail.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) {
        issues.push({
          message: 'Enter a valid support email.',
          path: ['supportEmail'],
        })
      }
      const seatLimit = Number(data.seatLimit.trim())
      if (!Number.isInteger(seatLimit) || seatLimit < 1) {
        issues.push({
          message: 'Enter a positive seat count.',
          path: ['seatLimit'],
        })
      }
      if (seatLimit > 100) {
        issues.push({
          message: 'Enterprise approval required above 100 seats.',
        })
      }
      if (issues.length > 0) {
        return { issues }
      }
      return { value: { displayName, supportEmail, seatLimit } }
    },
  },
}

describe('GhostForm', () => {
  it('wires GhostField invalid, aria-invalid, role=alert error, and aria-describedby and cleans up on repair', async () => {
    const submitted = ref<ProfileOutput | null>(null)
    const values = reactive<ProfileInput>({
      displayName: 'Ada',
      supportEmail: 'bad',
      seatLimit: '12',
    })

    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldDescription,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostInput,
        },
        setup() {
          function onSubmit({
            output,
          }: GhostFormSubmitPayload<ProfileOutput, ProfileInput>) {
            submitted.value = output
          }
          return { profileSchema, values, onSubmit }
        },
        template: `
          <GhostForm
            v-slot="{ formErrors, isInvalid }"
            :schema="profileSchema"
            :values="values"
            @submit="onSubmit"
          >
            <div v-if="formErrors.length" role="alert" data-test="form-alert">
              {{ formErrors[0] }}
            </div>
            <GhostField name="supportEmail" data-test="email-field">
              <GhostFieldLabel>Support email</GhostFieldLabel>
              <GhostFieldDescription>Billing receipts go here.</GhostFieldDescription>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" v-model="values.supportEmail" data-test="email-input" />
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <GhostField disabled data-test="org-field">
              <GhostFieldLabel>Organization ID</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" model-value="org_123" />
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <span data-test="invalid-flag">{{ isInvalid }}</span>
            <button type="submit">Save</button>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )

    await flushPromises()
    const emailInput = wrapper.get('[data-test="email-input"]')
    const description = wrapper.get('[data-part="description"]')
    const descId = description.attributes('id') ?? ''
    expect(descId).not.toBe('')
    expect(emailInput.attributes('aria-invalid')).toBeUndefined()
    expect(emailInput.attributes('aria-describedby')).toBe(descId)

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(submitted.value).toBeNull()
    expect(
      wrapper.get('[data-test="email-field"]').attributes('data-state'),
    ).toBe('invalid')
    expect(emailInput.attributes('aria-invalid')).toBe('true')
    const errorEl = wrapper.get('[data-test="email-field"] [data-part="error"]')
    expect(errorEl.attributes('role')).toBe('alert')
    expect(errorEl.attributes('hidden')).toBeUndefined()
    expect(errorEl.text()).toBe('Enter a valid support email.')
    const errorId = errorEl.attributes('id') ?? ''
    expect(errorId).not.toBe('')
    expect(emailInput.attributes('aria-describedby')).toBe(
      `${descId} ${errorId}`,
    )
    expect(document.activeElement).toBe(emailInput.element)

    // Un-named field inside GhostForm stays prop-driven and disabled.
    expect(
      wrapper.get('[data-test="org-field"]').attributes('data-state'),
    ).toBe('disabled')

    // Repair the value: revalidateOn="change" clears error while preserving descriptionId.
    await emailInput.setValue('ada@example.com')
    await flushPromises()
    expect(emailInput.attributes('aria-invalid')).toBeUndefined()
    expect(errorEl.attributes('hidden')).toBeDefined()
    expect(errorEl.attributes('role')).toBeUndefined()
    expect(emailInput.attributes('aria-describedby')).toBe(descId)

    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(submitted.value).toEqual({
      displayName: 'Ada',
      supportEmail: 'ada@example.com',
      seatLimit: 12,
    })
    wrapper.unmount()
  })

  it('preserves standalone GhostField, explicit invalid override, and scoped slot props', async () => {
    const warnings: string[] = []
    const values = reactive({ supportEmail: 'bad' })
    const standalone = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostInput,
        },
        template: `
          <GhostField :invalid="true">
            <GhostFieldLabel>Standalone</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput v-bind="field" data-test="standalone-input" />
            </GhostFieldControl>
            <GhostFieldError>Manual message</GhostFieldError>
          </GhostField>
        `,
      }),
      {
        global: {
          config: {
            warnHandler: (msg) => warnings.push(msg),
          },
        },
      },
    )
    await flushPromises()
    expect(
      standalone
        .get('[data-test="standalone-input"]')
        .attributes('aria-invalid'),
    ).toBe('true')
    expect(standalone.get('[data-part="error"]').text()).toBe('Manual message')
    standalone.unmount()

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

    const inForm = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostInput,
        },
        setup() {
          return { formRef, schema, values }
        },
        template: `
          <GhostForm ref="formRef" :schema="schema" :values="values">
            <GhostField name="supportEmail" :invalid="false" data-test="override-field">
              <template #default="{ invalid, error }">
                <GhostFieldLabel>Override</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostInput v-bind="field" data-test="override-input" />
                </GhostFieldControl>
                <GhostFieldError />
                <span data-test="override-slot">{{ invalid }}:{{ error ?? 'none' }}</span>
              </template>
            </GhostField>
            <GhostField name="supportEmail" data-test="scoped-field">
              <template #default="{ invalid, error }">
                <GhostFieldLabel>Scoped</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostInput v-bind="field" data-test="scoped-input" />
                </GhostFieldControl>
                <GhostFieldError v-slot="{ message }">
                  Wrapped: {{ message }}
                </GhostFieldError>
                <span data-test="scoped-slot">{{ invalid }}:{{ error }}</span>
              </template>
            </GhostField>
          </GhostForm>
        `,
      }),
      {
        global: {
          config: {
            warnHandler: (msg) => warnings.push(msg),
          },
        },
      },
    )

    await formRef.value?.validate()
    await flushPromises()

    expect(
      inForm.get('[data-test="override-input"]').attributes('aria-invalid'),
    ).toBeUndefined()
    expect(inForm.get('[data-test="override-slot"]').text()).toBe('false:none')
    expect(
      inForm.get('[data-test="scoped-input"]').attributes('aria-invalid'),
    ).toBe('true')
    expect(inForm.get('[data-test="scoped-slot"]').text()).toBe(
      'true:Schema email error',
    )
    expect(
      inForm.get('[data-test="scoped-field"] [data-part="error"]').text(),
    ).toBe('Wrapped: Schema email error')
    expect(warnings).toEqual([])
    inForm.unmount()
  })

  it('tracks waitUntil async submit state, aria-busy, data-state, and does not yank focus from an external modal trap', async () => {
    const saveDeferred = createDeferred()
    const validateDeferred = createDeferred()
    const secondValidate = createDeferred()
    const values = reactive({ name: 'Ada' })
    let validateCall = 0

    const schema: StandardSchemaV1<{ name: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: () => {
          validateCall += 1
          return validateCall === 1
            ? validateDeferred.promise
            : secondValidate.promise
        },
      },
    }

    const modalOpen = ref(false)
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
        setup() {
          const modalEl = ref<HTMLElement | null>(null)
          useFocusScope(modalEl, { trapped: () => modalOpen.value })
          function onSubmit({
            waitUntil,
          }: GhostFormSubmitPayload<{ name: string }, { name: string }>) {
            waitUntil(saveDeferred.promise)
          }
          return { schema, values, onSubmit, modalOpen, modalEl }
        },
        template: `
          <div>
            <GhostForm :schema="schema" :values="values" class="custom-form" @submit="onSubmit">
              <GhostField name="name">
                <GhostFieldLabel>Name</GhostFieldLabel>
                <GhostFieldControl v-slot="field">
                  <GhostInput v-bind="field" v-model="values.name" data-test="name-input" />
                </GhostFieldControl>
                <GhostFieldError />
              </GhostField>
              <button type="submit">Submit</button>
            </GhostForm>
            <div v-if="modalOpen" ref="modalEl" tabindex="-1" data-test="modal">
              <button type="button" data-test="modal-btn">Inside modal</button>
            </div>
          </div>
        `,
      }),
      { attachTo: document.body },
    )

    const form = wrapper.get('form')
    expect(form.classes()).toContain('ghost-form')
    expect(form.classes()).toContain('custom-form')
    expect(form.attributes('data-state')).toBeUndefined()

    await form.trigger('submit')
    expect(form.attributes('data-state')).toBe('submitting')
    expect(form.attributes('aria-busy')).toBe('true')

    validateDeferred.resolve({ value: { name: 'Ada' } })
    await flushPromises()
    expect(form.attributes('data-state')).toBe('submitting')
    expect(form.attributes('aria-busy')).toBe('true')

    saveDeferred.resolve()
    await flushPromises()
    expect(form.attributes('data-state')).toBeUndefined()
    expect(form.attributes('aria-busy')).toBeUndefined()

    // While an async invalid submit is pending, open an external trapped modal.
    await form.trigger('submit')
    modalOpen.value = true
    await flushPromises()
    const modalBtn = wrapper.get('[data-test="modal-btn"]')
    ;(modalBtn.element as HTMLElement).focus()
    expect(document.activeElement).toBe(modalBtn.element)

    secondValidate.resolve({
      issues: [{ message: 'Invalid name', path: ['name'] }],
    })
    await flushPromises()
    expect(document.activeElement).toBe(modalBtn.element)
    wrapper.unmount()
  })

  it.each([
    ['with a schema', true, undefined, true],
    ['without a schema', false, undefined, false],
    ['with a schema and novalidate="false"', true, false, false],
    ['without a schema and with novalidate', false, true, true],
  ])('sets novalidate %s', (_name, hasSchema, novalidate, expected) => {
    const wrapper = mount(GhostForm, {
      props: {
        values: { displayName: '', supportEmail: '', seatLimit: '' },
        ...(hasSchema ? { schema: profileSchema } : {}),
        ...(novalidate === undefined ? {} : { novalidate }),
      },
    })
    expect(wrapper.attributes('novalidate') !== undefined).toBe(expected)
    wrapper.unmount()
  })

  it('focuses the first enabled radio inside an invalid GhostRadioGroup', async () => {
    const schema: StandardSchemaV1<{ plan: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: () => ({
          issues: [{ message: 'Choose a plan', path: ['plan'] }],
        }),
      },
    }
    const values = reactive({ plan: '' })
    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostRadioGroup,
          GhostRadioGroupItem,
        },
        setup: () => ({ schema, values }),
        template: `
          <GhostForm :schema="schema" :values="values">
            <GhostField name="plan">
              <GhostFieldLabel>Plan</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostRadioGroup v-bind="field" v-model="values.plan">
                  <GhostRadioGroupItem value="pro" data-test="radio-pro" />
                  <GhostRadioGroupItem value="team" data-test="radio-team" />
                </GhostRadioGroup>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <button type="submit">Continue</button>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(document.activeElement).toBe(
      wrapper.get('[data-test="radio-pro"]').element,
    )
    wrapper.unmount()
  })

  it('keeps the values that a reset handler writes, after every control went back to its default', async () => {
    const validate = vi.fn((raw: unknown) => ({ value: raw as object }))
    const schema: StandardSchemaV1 = {
      '~standard': { version: 1, vendor: 'test', validate },
    }
    const saved = () => ({ name: 'Ada', seats: 25 as number | null })
    const values = reactive(saved())
    const seen: string[] = []
    const wrapper = mount(
      defineComponent({
        components: { GhostForm, GhostInput, GhostNumberInput },
        setup: () => ({
          schema,
          values,
          onReset: () => {
            seen.push(JSON.stringify(values))
            Object.assign(values, saved())
          },
        }),
        template: `
          <GhostForm v-slot="{ isDirty }" :schema="schema" :values="values" validate-on="change" @reset="onReset">
            <GhostInput v-model="values.name" data-test="name" />
            <GhostNumberInput v-model="values.seats" aria-label="Seats" />
            <span data-test="dirty">{{ isDirty }}</span>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )
    await wrapper.get('[data-test="name"]').setValue('Bob')
    await flushPromises()
    validate.mockClear()

    ;(wrapper.get('form').element as HTMLFormElement).reset()
    await waitForFormResetDeferral()
    await flushPromises()

    // Neither control has a default value, so both were empty first.
    expect(seen).toEqual(['{"name":"","seats":null}'])
    expect(values).toEqual(saved())
    expect(
      wrapper.get<HTMLInputElement>('[data-test="name"]').element.value,
    ).toBe('Ada')
    expect(wrapper.get('[data-test="dirty"]').text()).toBe('false')
    expect(validate).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('cooperates with native reset for uncontrolled and controlled GhostInput without false dirty or validation', async () => {
    const validateSpy = vi.fn((raw: unknown) => {
      const data = raw as { displayName: string }
      if (!data.displayName.trim()) {
        return {
          issues: [{ message: 'Required', path: ['displayName'] }],
        }
      }
      return { value: data }
    })
    const schema: StandardSchemaV1<{ displayName: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: validateSpy,
      },
    }

    // Regression 1: controlled GhostInput differing from default-value seed restores cleanly on native reset.
    const values = reactive({ displayName: 'Ada' })
    const formRef = ref<GhostFormExposed | null>(null)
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
        setup: () => ({ schema, values, formRef }),
        template: `
          <GhostForm ref="formRef" v-slot="{ isDirty, isFieldDirty, fieldErrors }" :schema="schema" :values="values" validate-on="change">
            <GhostField name="displayName">
              <GhostFieldLabel>Display name</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" v-model="values.displayName" default-value="Ada" data-test="input" />
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <span data-test="dirty">{{ isDirty }}:{{ isFieldDirty('displayName') }}</span>
            <span data-test="errors">{{ JSON.stringify(fieldErrors) }}</span>
            <button type="reset" data-test="reset">Reset</button>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )

    await flushPromises()
    await wrapper.get('[data-test="input"]').setValue('Bob')
    await flushPromises()
    expect(wrapper.get('[data-test="dirty"]').text()).toBe('true:true')
    expect(validateSpy).toHaveBeenCalledTimes(1)

    validateSpy.mockClear()
    const formEl = wrapper.get('form').element as HTMLFormElement
    formEl.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(values.displayName).toBe('Ada')
    expect(wrapper.get('[data-test="dirty"]').text()).toBe('false:false')
    expect(wrapper.get('[data-test="errors"]').text()).toBe('{}')
    expect(validateSpy).not.toHaveBeenCalled()

    // Regression 2: native reset handler invoking imperative form.reset() still keeps native hold active until child restores.
    await wrapper.get('[data-test="input"]').setValue('Bob')
    await flushPromises()
    validateSpy.mockClear()

    const wrapper2 = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldLabel,
          GhostForm,
          GhostInput,
        },
        setup() {
          const vals = reactive({ displayName: 'Ada' })
          const fRef = ref<GhostFormExposed | null>(null)
          function onReset(event: Event | null) {
            if (event !== null) {
              fRef.value?.reset()
            }
          }
          return { schema, vals, fRef, onReset }
        },
        template: `
          <GhostForm ref="fRef" v-slot="{ isDirty, isFieldDirty, fieldErrors }" :schema="schema" :values="vals" validate-on="change" @reset="onReset">
            <GhostField name="displayName">
              <GhostFieldLabel>Display name</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" v-model="vals.displayName" default-value="Ada" data-test="input2" />
              </GhostFieldControl>
            </GhostField>
            <span data-test="dirty2">{{ isDirty }}:{{ isFieldDirty('displayName') }}</span>
            <span data-test="errors2">{{ JSON.stringify(fieldErrors) }}</span>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )

    await flushPromises()
    await wrapper2.get('[data-test="input2"]').setValue('Bob')
    await flushPromises()
    validateSpy.mockClear()

    ;(wrapper2.get('form').element as HTMLFormElement).reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(wrapper2.get('[data-test="dirty2"]').text()).toBe('false:false')
    expect(wrapper2.get('[data-test="errors2"]').text()).toBe('{}')
    expect(validateSpy).not.toHaveBeenCalled()

    wrapper.unmount()
    wrapper2.unmount()
  })

  it('defers blur validation while focus moves from GhostSelectTrigger into its portaled listbox', async () => {
    const validateSpy = vi.fn((raw: unknown) => {
      const data = raw as { role: string }
      return data.role
        ? { value: data }
        : { issues: [{ message: 'Select a role', path: ['role'] }] }
    })
    const schema: StandardSchemaV1<{ role: string }> = {
      '~standard': { version: 1, vendor: 'test', validate: validateSpy },
    }
    const values = reactive({ role: '' })

    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostSelect,
          GhostSelectContent,
          GhostSelectOption,
          GhostSelectTrigger,
          GhostSelectValue,
        },
        setup: () => ({ schema, values }),
        template: `
          <GhostForm :schema="schema" :values="values" validate-on="blur">
            <GhostField name="role">
              <GhostFieldLabel>Role</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostSelect v-model="values.role">
                  <GhostSelectTrigger v-bind="field" data-test="trigger">
                    <GhostSelectValue placeholder="Choose" />
                  </GhostSelectTrigger>
                  <GhostSelectContent>
                    <GhostSelectOption value="admin">Admin</GhostSelectOption>
                  </GhostSelectContent>
                </GhostSelect>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <input type="text" data-test="outside" />
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )

    await flushPromises()
    const trigger = wrapper.get('[data-test="trigger"]')
    await trigger.trigger('click')
    await flushPromises()

    const listbox = document.querySelector<HTMLElement>('[role="listbox"]')
    expect(listbox).not.toBeNull()
    if (!listbox) {
      throw new Error('Expected listbox element to be rendered')
    }

    await trigger.trigger('focusout', { relatedTarget: listbox })
    await flushPromises()
    expect(validateSpy).not.toHaveBeenCalled()

    const outside = wrapper.get('[data-test="outside"]').element as HTMLElement
    listbox.dispatchEvent(
      new FocusEvent('focusout', { relatedTarget: outside }),
    )
    await flushPromises()
    expect(validateSpy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })
})

describe('GhostForm validateFields', () => {
  interface Step {
    email: string
    plan: string
    name: string
  }

  const stepSchema: StandardSchemaV1<Step> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate(raw) {
        const data = raw as Step
        const issues: StandardSchemaV1.Issue[] = []
        if (!data.email.includes('@')) {
          issues.push({ message: 'Enter an email.', path: ['email'] })
        }
        if (!data.plan)
          issues.push({ message: 'Choose a plan.', path: ['plan'] })
        if (!data.name.trim())
          issues.push({ message: 'Enter a name.', path: ['name'] })
        return issues.length > 0 ? { issues } : { value: data }
      },
    },
  }

  function mountStep(values: Step) {
    const formRef = ref<GhostFormExposed<typeof stepSchema, Step> | null>(null)
    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldError,
          GhostFieldLabel,
          GhostForm,
          GhostInput,
          GhostRadioGroup,
          GhostRadioGroupItem,
        },
        setup: () => ({ schema: stepSchema, values, formRef }),
        template: `
          <GhostForm ref="formRef" v-slot="{ validateFields }" :schema="schema" :values="values">
            <GhostField name="email">
              <GhostFieldLabel>Email</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" v-model="values.email" data-test="email" />
              </GhostFieldControl>
              <GhostFieldError data-test="email-error" />
            </GhostField>
            <GhostField name="plan">
              <GhostFieldLabel>Plan</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostRadioGroup v-bind="field" v-model="values.plan">
                  <GhostRadioGroupItem value="pro" data-test="radio-pro" />
                  <GhostRadioGroupItem value="team" data-test="radio-team" />
                </GhostRadioGroup>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
            <GhostField name="name">
              <GhostFieldLabel>Name</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput v-bind="field" v-model="values.name" data-test="name" />
              </GhostFieldControl>
              <GhostFieldError data-test="name-error" />
            </GhostField>
            <button type="button" data-test="next" @click="validateFields(['plan', 'name'], { focusInvalid: true })">Next</button>
          </GhostForm>
        `,
      }),
      { attachTo: document.body },
    )
    return { wrapper, formRef }
  }

  it('focuses the first invalid control of the step, not an older error elsewhere', async () => {
    const values = reactive<Step>({
      email: 'ada@example.com',
      plan: '',
      name: '',
    })
    const { wrapper, formRef } = mountStep(values)
    // An older server error earlier in the page.
    formRef.value?.setFieldErrors('email', ['Email is taken.'])
    await flushPromises()
    expect(wrapper.get('[data-test="email"]').attributes('aria-invalid')).toBe(
      'true',
    )

    const next = wrapper.get('[data-test="next"]')
    ;(next.element as HTMLElement).focus()
    await next.trigger('click')
    await flushPromises()

    // Plan is a radio group: its first enabled radio takes focus.
    expect(document.activeElement).toBe(
      wrapper.get('[data-test="radio-pro"]').element,
    )
    expect(wrapper.get('[data-test="email-error"]').text()).toBe(
      'Email is taken.',
    )

    values.plan = 'pro'
    await flushPromises()
    const result = await formRef.value?.validateFields(['plan', 'name'], {
      focusInvalid: true,
    })
    await flushPromises()
    expect(result?.status).toBe('invalid')
    const name = wrapper.get('[data-test="name"]')
    expect(document.activeElement).toBe(name.element)
    expect(name.attributes('aria-invalid')).toBe('true')
    const errorId =
      wrapper.get('[data-test="name-error"]').attributes('id') ?? ''
    expect(errorId).not.toBe('')
    expect(name.attributes('aria-describedby')).toContain(errorId)
    expect(wrapper.get('[data-test="name-error"]').text()).toBe('Enter a name.')
    wrapper.unmount()
  })

  it('keeps focus where it is without focusInvalid and when the step is valid', async () => {
    const values = reactive<Step>({ email: 'broken', plan: 'pro', name: '' })
    const { wrapper, formRef } = mountStep(values)
    const next = wrapper.get('[data-test="next"]')
    ;(next.element as HTMLElement).focus()

    expect((await formRef.value?.validateFields(['name']))?.status).toBe(
      'invalid',
    )
    await flushPromises()
    expect(document.activeElement).toBe(next.element)

    values.name = 'Ada'
    await flushPromises()
    expect(
      await formRef.value?.validateFields(['plan', 'name'], {
        focusInvalid: true,
      }),
    ).toEqual({ status: 'valid' })
    await flushPromises()
    expect(document.activeElement).toBe(next.element)
    // The email outside the step stays unrevealed.
    expect(
      wrapper.get('[data-test="email"]').attributes('aria-invalid'),
    ).toBeUndefined()
    wrapper.unmount()
  })

  it('does not move focus for a superseded check', async () => {
    const values = reactive<Step>({ email: '', plan: '', name: '' })
    const { wrapper, formRef } = mountStep(values)
    const next = wrapper.get('[data-test="next"]')
    ;(next.element as HTMLElement).focus()

    const pending = formRef.value?.validateFields(['name'], {
      focusInvalid: true,
    })
    const result = await pending
    // A synchronous schema answers at once; reset before the DOM update
    // supersedes the focus move.
    expect(result?.status).toBe('invalid')
    const late = formRef.value?.validateFields(['plan'], { focusInvalid: true })
    formRef.value?.reset()
    expect(await late).toEqual({ status: 'superseded' })
    await flushPromises()
    expect(document.activeElement).toBe(
      wrapper.get('[data-test="name"]').element,
    )
    wrapper.unmount()
  })
})

function createDeferred(): {
  promise: Promise<StandardSchemaV1.Result<{ name: string }>>
  resolve(value?: StandardSchemaV1.Result<{ name: string }>): void
} {
  let resolve!: (value: StandardSchemaV1.Result<{ name: string }>) => void
  const promise = new Promise<StandardSchemaV1.Result<{ name: string }>>(
    (res) => {
      resolve = res
    },
  )
  return {
    promise,
    resolve: (v) => {
      resolve(v ?? { value: { name: 'Ada' } })
    },
  }
}
