<script
  setup
  lang="ts"
  generic="
    TOwn,
    TSchema extends StandardSchemaV1 = StandardSchemaV1<TOwn>,
    TValues = StandardSchemaV1.InferInput<TSchema>
  "
>
import { computed, useAttrs } from 'vue'

import type {
  GhostFormEmits,
  GhostFormExposed,
  GhostFormProps,
  GhostFormSlotProps,
  StandardSchemaV1,
} from './ghost-form'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostForm } from './use-ghost-form'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    // Without a schema, the type of the values comes from `values` itself.
    GhostFormProps<TSchema, TValues> & {
      values: TOwn
    } & /* @vue-ignore */ GhostHostAttributes<
        'form',
        'novalidate' | 'onInvalid' | 'onReset' | 'onSubmit'
      >
  >(),
  {
    validateOn: 'submit',
    revalidateOn: 'change',
    schema: undefined,
    novalidate: undefined,
    focusInvalidOnSubmit: true,
    initialIssues: undefined,
    schemaOptions: undefined,
  },
)

const emit = defineEmits<GhostFormEmits<TSchema, TValues>>()

defineSlots<{
  default?: (props: GhostFormSlotProps<TSchema, TValues>) => unknown
}>()

const attrs = useAttrs()

const form = useGhostForm<TSchema, TValues>({
  schema: () => props.schema,
  values: () => props.values,
  validateOn: () => props.validateOn,
  revalidateOn: () => props.revalidateOn,
  novalidate: () => props.novalidate,
  focusInvalidOnSubmit: () => props.focusInvalidOnSubmit,
  initialIssues: props.initialIssues,
  schemaOptions: () => props.schemaOptions,
  onSubmit: (payload) => {
    emit('submit', payload)
  },
  onInvalid: (payload) => {
    emit('invalid', payload)
  },
  onReset: (event) => {
    emit('reset', event)
  },
})

const slotProps = computed<GhostFormSlotProps<TSchema, TValues>>(() => ({
  fieldErrors: form.fieldErrors.value,
  formErrors: form.formErrors.value,
  issues: form.issues.value,
  isValid: form.isValid.value,
  isInvalid: form.isInvalid.value,
  isValidating: form.isValidating.value,
  isSubmitting: form.isSubmitting.value,
  isPending: form.isPending.value,
  isDirty: form.isDirty.value,
  hasSubmitted: form.hasSubmitted.value,
  submitCount: form.submitCount.value,
  getFieldError: form.getFieldError,
  getFieldErrors: form.getFieldErrors,
  getFieldIssues: form.getFieldIssues,
  isFieldInvalid: form.isFieldInvalid,
  isFieldTouched: form.isFieldTouched,
  isFieldDirty: form.isFieldDirty,
  fieldProps: form.fieldProps,
  validate: form.validate,
  validateField: form.validateField,
  validateFields: form.validateFields,
  submit: form.submit,
  reset: form.reset,
  clearErrors: form.clearErrors,
  setFieldErrors: form.setFieldErrors,
  setFormErrors: form.setFormErrors,
  touchField: form.touchField,
  blurField: form.blurField,
}))

const rootBindings = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'class' &&
      key !== 'style' &&
      key !== 'novalidate' &&
      key !== 'aria-busy'
    ) {
      rest[key] = value
    }
  }
  const base = form.formProps.value
  const hasExplicitBusy = Object.hasOwn(attrs, 'aria-busy')
  const explicitBusy = attrs['aria-busy']
  const ariaBusy: 'true' | 'false' | boolean | undefined =
    typeof explicitBusy === 'boolean' ||
    explicitBusy === 'true' ||
    explicitBusy === 'false'
      ? explicitBusy
      : undefined
  return {
    ...rest,
    ...base,
    class: ['ghost-form', attrs.class],
    ...(attrs.style !== undefined ? { style: attrs.style } : {}),
    'aria-busy': hasExplicitBusy ? ariaBusy : base['aria-busy'],
  }
})

defineExpose<GhostFormExposed<TSchema, TValues>>({
  get element() {
    return form.element.value
  },
  submit: form.submit,
  validate: form.validate,
  validateField: form.validateField,
  validateFields: form.validateFields,
  reset: form.reset,
  clearErrors: form.clearErrors,
  setFieldErrors: form.setFieldErrors,
  setFormErrors: form.setFormErrors,
})
</script>

<template>
  <form v-bind="rootBindings">
    <slot v-bind="slotProps" />
  </form>
</template>
