<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onMounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { getFormErrorBridge } from './control-error-bridge'
import { logGhostCode } from './dev-codes'
import type {
  GhostFieldsetErrorSlotProps,
  GhostFieldsetExposed,
  GhostFieldsetSlotProps,
} from './ghost-fieldset'
import { ghostFormContextKey } from './ghost-form'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useFocusLeave } from './use-focus-leave'
import {
  fieldPartHostHasContent,
  fieldPartSlotHasRenderableContent,
} from './use-ghost-field-part-content'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      id?: string | undefined
      name?: string | undefined
      disabled?: boolean
      invalid?: boolean | undefined
    } & /* @vue-ignore */ GhostHostAttributes<
      'fieldset',
      'id' | 'name' | 'disabled'
    >
  >(),
  {
    id: undefined,
    name: undefined,
    disabled: false,
    invalid: undefined,
  },
)

const slots = defineSlots<{
  legend?(): unknown
  description?(): unknown
  error?(props: GhostFieldsetErrorSlotProps): unknown
  default?(props: GhostFieldsetSlotProps): unknown
}>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLFieldSetElement>('element')
const legend = useTemplateRef<HTMLLegendElement>('legend')
const fieldsetId = useGhostId(undefined, () => props.id)
const descriptionId = computed(() => `${fieldsetId.value}-description`)
const errorId = computed(() => `${fieldsetId.value}-error`)

const formContext = inject(ghostFormContextKey, null)
const groupName = computed(() =>
  formContext && props.name ? props.name : undefined,
)

watch(
  groupName,
  (name, _previous, onCleanup) => {
    if (!formContext || !name) return
    const unregister = formContext.registerField(name)
    const unregisterHandle = getFormErrorBridge(formContext)?.registerField(
      name,
      {
        element: () => element.value,
        controlId: () => fieldsetId.value,
        disabled: () => props.disabled,
        hidesErrors: () => props.invalid === false,
      },
    )
    onCleanup(() => {
      unregister()
      unregisterHandle?.()
    })
  },
  { immediate: true, flush: 'sync' },
)

const handleFocusout = useFocusLeave(
  () => element.value,
  () => groupName.value,
  (name) => {
    formContext?.blurField(name)
  },
)

const errors = computed<readonly string[]>(() =>
  formContext && groupName.value && props.invalid !== false
    ? formContext.getFieldErrors(groupName.value)
    : [],
)
const error = computed(() => errors.value[0])
const isInvalid = computed(() => props.invalid ?? errors.value.length > 0)

// The next functions run slots, so they are called from the template and are
// not computed. One render then knows every message, also on the server.
function hasDescription(): boolean {
  return fieldPartSlotHasRenderableContent([slots.description?.()] as never)
}

function hasError(): boolean {
  if (!slots.error) return Boolean(error.value?.trim())
  return fieldPartSlotHasRenderableContent([
    slots.error({ message: error.value, errors: errors.value }),
  ] as never)
}

function buildHostProps(
  showsDescription: boolean,
  showsError: boolean,
): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...attrs }
  const describedBy = rest['aria-describedby']
  delete rest['aria-describedby']
  delete rest['aria-invalid']
  const ids = new Set(
    typeof describedBy === 'string'
      ? describedBy.split(/\s+/).filter(Boolean)
      : [],
  )
  // An ID of a message that is not there would point at nothing.
  ids.delete(descriptionId.value)
  ids.delete(errorId.value)
  if (showsDescription) ids.add(descriptionId.value)
  if (showsError) ids.add(errorId.value)
  return { ...rest, 'aria-describedby': [...ids].join(' ') || undefined }
}

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    // As in GhostButton: a parent's mounted hook can still change the content.
    await nextTick()
    await nextTick()
    if (
      element.value &&
      !fieldPartHostHasContent(legend.value) &&
      !element.value.getAttribute('aria-label')?.trim() &&
      !element.value.getAttribute('aria-labelledby')?.trim()
    ) {
      logGhostCode('GHOST172', { id: fieldsetId.value })
    }
  })
}

defineExpose<GhostFieldsetExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <fieldset
    :id="fieldsetId"
    ref="element"
    class="ghost-fieldset"
    v-bind="buildHostProps(hasDescription(), hasError())"
    :disabled="disabled || undefined"
    :aria-invalid="isInvalid ? 'true' : undefined"
    data-part="root"
    :data-state="isInvalid ? 'invalid' : undefined"
    @focusout="handleFocusout"
  >
    <legend ref="legend" data-part="legend"><slot name="legend" /></legend>
    <div v-if="hasDescription()" :id="descriptionId" data-part="description">
      <slot name="description" />
    </div>
    <div v-if="hasError()" :id="errorId" role="alert" data-part="error">
      <slot name="error" :message="error" :errors="errors">{{ error }}</slot>
    </div>
    <slot :invalid="isInvalid" :error="error" :errors="errors" />
  </fieldset>
</template>
