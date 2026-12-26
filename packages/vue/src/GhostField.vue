<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  attachFieldErrorBridge,
  collectControlErrors,
  getFormErrorBridge,
  resolveFieldMessages,
  sameControlErrors,
  type GhostControlError,
  type GhostControlErrorSource,
  type GhostFieldErrorBridge,
} from './control-error-bridge'
import { logGhostCode } from './dev-codes'
import { getFieldPartCount } from './field-part-count'
import {
  ghostFieldContextKey,
  type GhostFieldContext,
  type GhostFieldExposed,
  type GhostFieldSlotProps,
} from './ghost-field'
import { ghostFormContextKey } from './ghost-form'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import {
  useFieldControlProps,
  useGhostField,
  type GhostFieldRootProps,
} from './use-ghost-field'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      /** Optional control id override for label association. */
      id?: string | undefined
      /** Canonical dot-path key associating this field with an ancestor `GhostForm`. */
      name?: string | undefined
      /** Label text, rendered in a `GhostFieldLabel` before the slot. */
      label?: string | undefined
      /** Hint text, rendered in a `GhostFieldDescription` after the label. */
      description?: string | undefined
      /** First message of the field, which makes it invalid while it is not empty. */
      error?: string | undefined
      /** Propagates disabled semantics to the control. */
      disabled?: boolean
      /** Propagates invalid semantics and root `data-state`; overrides form state when explicitly boolean. */
      invalid?: boolean | undefined
      /** Propagates required semantics to the control. */
      required?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'id'>
  >(),
  {
    id: undefined,
    name: undefined,
    label: undefined,
    description: undefined,
    error: undefined,
    disabled: false,
    invalid: undefined,
    required: false,
  },
)

defineSlots<{ default?: (props: GhostFieldSlotProps) => unknown }>()

const attrs = useAttrs()
const rootRef = useTemplateRef<HTMLElement>('root')
const formContext = inject(ghostFormContextKey, null)

const fieldName = computed(() =>
  typeof props.name === 'string' && props.name.length > 0
    ? props.name
    : undefined,
)

const formBridge = getFormErrorBridge(formContext)

// Errors that controls such as GhostDatePickerInput route into this field.
const controlSources = shallowRef<readonly GhostControlErrorSource[]>([])
const controlErrors = computed<readonly GhostControlError[]>((previous) => {
  const next = collectControlErrors(controlSources.value)
  return previous && sameControlErrors(previous, next) ? previous : next
})

// One aggregate source per field, so the form tracks control errors under the
// field's current name: a rename moves them, an unmount removes them.
const fieldControlSource: GhostControlErrorSource = {
  errors: () => controlErrors.value,
  markAttempted() {
    for (const source of controlSources.value) {
      source.markAttempted()
    }
  },
  clearAttempted() {
    for (const source of controlSources.value) {
      source.clearAttempted()
    }
  },
}

watch(
  fieldName,
  (next, _prev, onCleanup) => {
    if (!formContext || !next) {
      return
    }
    const unregister = formContext.registerField(next)
    const unregisterControls = formBridge?.register(next, fieldControlSource)
    onCleanup(() => {
      unregister()
      unregisterControls?.()
    })
  },
  // Sync so a rename or unmount moves or removes control errors in the same tick.
  { immediate: true, flush: 'sync' },
)

// With a bridged form the form already merges control errors per FE2 (its
// read APIs must agree with the field). Otherwise merge here: a field without
// a form or name, or under a consumer-provided form context.
const formMergesControls = computed(() =>
  Boolean(formBridge && formContext && fieldName.value),
)

const ownErrors = computed<readonly string[]>(() => {
  const name = fieldName.value
  if (formMergesControls.value && formContext && name) {
    return formContext.getFieldErrors(name)
  }
  const formMessages =
    formContext && name ? formContext.getFieldErrors(name) : []
  return resolveFieldMessages(formMessages, controlErrors.value)
})

const unhiddenErrors = computed<readonly string[]>(() => {
  const { error } = props
  if (!error) return ownErrors.value
  return [error, ...ownErrors.value.filter((message) => message !== error)]
})

const resolvedInvalid = computed(() => {
  if (props.invalid !== undefined) {
    return props.invalid
  }
  const name = fieldName.value
  if (formContext && name && formContext.isFieldInvalid(name)) {
    return true
  }
  return unhiddenErrors.value.length > 0
})

const fieldErrors = computed<readonly string[]>(() =>
  props.invalid === false ? [] : unhiddenErrors.value,
)

const fieldError = computed<string | undefined>(() => fieldErrors.value[0])

const fieldTouched = computed(() =>
  formContext && fieldName.value
    ? formContext.isFieldTouched(fieldName.value)
    : false,
)

const fieldDirty = computed(() =>
  formContext && fieldName.value
    ? formContext.isFieldDirty(fieldName.value)
    : false,
)

const {
  controlId,
  labelId,
  descriptionId: defaultDescriptionId,
  errorId: defaultErrorId,
  disabled,
  invalid,
  required,
} = useGhostField({
  id: () => props.id,
  disabled: () => props.disabled,
  invalid: () => resolvedInvalid.value,
  required: () => props.required,
})

const customDescriptionId = shallowRef<string | null>(null)
const customErrorId = shallowRef<string | null>(null)
const descriptionId = computed(
  () => customDescriptionId.value ?? defaultDescriptionId.value,
)
const errorId = computed(() => customErrorId.value ?? defaultErrorId.value)

// The slot renders before the description part has reported itself, so the server
// markup would leave out the link without this.
const descriptionRegistered = shallowRef(Boolean(props.description?.trim()))
const errorRegistered = shallowRef(false)
const errorVisible = shallowRef(false)

const ariaDescribedBy = computed(() => {
  const ids: string[] = []
  if (descriptionRegistered.value) {
    ids.push(descriptionId.value)
  }
  if (errorRegistered.value && errorVisible.value) {
    ids.push(errorId.value)
  }
  return ids.length > 0 ? ids.join(' ') : undefined
})

const fieldContext: GhostFieldContext = {
  controlId,
  labelId,
  defaultDescriptionId,
  descriptionId,
  defaultErrorId,
  errorId,
  disabled,
  invalid,
  required,
  descriptionRegistered,
  errorRegistered,
  errorVisible,
  ariaDescribedBy,
  errorMessage: fieldError,
  fieldErrors,
  setDescriptionId(id: string | null) {
    customDescriptionId.value = id
  },
  setErrorId(id: string | null) {
    customErrorId.value = id
  },
  setDescriptionRegistered(registered: boolean) {
    descriptionRegistered.value = registered
  },
  setErrorRegistered(registered: boolean) {
    errorRegistered.value = registered
  },
  setErrorVisible(visible: boolean) {
    errorVisible.value = visible
  },
}

const fieldErrorBridge: GhostFieldErrorBridge = {
  register(source) {
    controlSources.value = [...controlSources.value, source]
    return () => {
      controlSources.value = controlSources.value.filter(
        (entry) => entry !== source,
      )
    }
  },
  // Same condition under which GhostFieldControl links the field error, so a
  // GhostFieldError whose custom slot renders nothing never leaves the input
  // without any error description.
  showsErrors: computed(
    () =>
      errorRegistered.value && errorVisible.value && props.invalid !== false,
  ),
}
attachFieldErrorBridge(fieldContext, fieldErrorBridge)
provide(ghostFieldContextKey, fieldContext)

const controlProps = useFieldControlProps(fieldContext)

// Getters, so that a field renders again for a new description or error only when
// its slot uses `control`.
const slotProps: GhostFieldSlotProps = {
  get control() {
    return controlProps.value
  },
  get labelId() {
    return labelId.value
  },
  get invalid() {
    return invalid.value
  },
  get error() {
    return fieldError.value
  },
  get errors() {
    return fieldErrors.value
  },
  get touched() {
    return fieldTouched.value
  },
  get dirty() {
    return fieldDirty.value
  },
}

if (process.env.NODE_ENV !== 'production') {
  const partCount = getFieldPartCount(fieldContext)
  const warnedParts = new Set<string>()

  const warnRepeatedPart = (
    part: string,
    count: number,
    prop: string | false | undefined,
  ): void => {
    if (!prop || count < 2 || warnedParts.has(part)) return
    warnedParts.add(part)
    logGhostCode('GHOST126', { part, prop })
  }
  const checkParts = (): void => {
    const { label, description, error } = props
    warnRepeatedPart('GhostFieldLabel', partCount.label, label && 'label')
    warnRepeatedPart(
      'GhostFieldDescription',
      partCount.description,
      description && 'description',
    )
    warnRepeatedPart(
      'GhostFieldError',
      partCount.error,
      label ? 'label' : error !== undefined && 'error',
    )
  }
  onMounted(checkParts)
  onUpdated(checkParts)

  onMounted(() => {
    void nextTick(() => {
      const root = rootRef.value
      const id = controlId.value
      if (!root || !props.label || root.ownerDocument.getElementById(id)) return
      // Not found from the document inside a shadow root.
      if (root.querySelector(`[id=${JSON.stringify(id)}]`)) return
      logGhostCode('GHOST127', { label: props.label })
    })
  })
}

let activePopup: HTMLElement | null = null
let activePopupListener: ((event: FocusEvent) => void) | null = null
let isUnmounted = false

function cleanupPopupListener(): void {
  if (activePopup && activePopupListener) {
    activePopup.removeEventListener('focusout', activePopupListener)
  }
  activePopup = null
  activePopupListener = null
}

onBeforeUnmount(() => {
  isUnmounted = true
  cleanupPopupListener()
})

function findControlledPopupTarget(
  root: HTMLElement,
  related: EventTarget | null,
): HTMLElement | null {
  if (!(related instanceof Element) || typeof document === 'undefined') {
    return null
  }
  const hosts: Element[] = []
  if (root.hasAttribute('aria-controls')) {
    hosts.push(root)
  }
  hosts.push(...root.querySelectorAll('[aria-controls]'))
  for (const host of hosts) {
    const raw = host.getAttribute('aria-controls')
    if (!raw) continue
    for (const id of raw.trim().split(/\s+/)) {
      if (!id) continue
      const candidate = document.getElementById(id)
      if (candidate?.contains(related)) {
        return candidate
      }
    }
  }
  return null
}

function handleFocusOut(event: FocusEvent): void {
  if (!formContext || !fieldName.value) {
    return
  }
  const root = rootRef.value
  if (!root) {
    return
  }
  const related = event.relatedTarget
  if (related instanceof Node && root.contains(related)) {
    return
  }

  const popup = findControlledPopupTarget(root, related)
  if (popup) {
    cleanupPopupListener()
    const capturedName = fieldName.value
    const onPopupFocusOut = (popupEvent: FocusEvent): void => {
      const next = popupEvent.relatedTarget
      if (next instanceof Node) {
        if (popup.contains(next)) {
          return
        }
        cleanupPopupListener()
        if (root.contains(next)) {
          return
        }
        if (fieldName.value === capturedName) {
          formContext.blurField(capturedName)
        }
        return
      }
      cleanupPopupListener()
      void nextTick(() => {
        if (isUnmounted) {
          return
        }
        const active = document.activeElement
        if (active && (root.contains(active) || popup.contains(active))) {
          return
        }
        if (fieldName.value === capturedName) {
          formContext.blurField(capturedName)
        }
      })
    }
    activePopup = popup
    activePopupListener = onPopupFocusOut
    popup.addEventListener('focusout', onPopupFocusOut)
    return
  }

  cleanupPopupListener()
  formContext.blurField(fieldName.value)
}

const rootBindings = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'id' && key !== 'class') {
      rest[key] = value
    }
  }

  const result: GhostFieldRootProps & Record<string, unknown> = {
    ...rest,
    'data-part': 'root',
    'data-ghost-field': '',
  }

  if (invalid.value) {
    result['data-state'] = 'invalid'
  } else if (disabled.value) {
    result['data-state'] = 'disabled'
  }

  return result
})

defineExpose<GhostFieldExposed>({
  get element() {
    return rootRef.value
  },
})
</script>

<template>
  <div
    ref="root"
    class="ghost-field"
    :class="attrs.class"
    v-bind="rootBindings"
    @focusout="handleFocusOut"
  >
    <GhostFieldLabel v-if="label">{{ label }}</GhostFieldLabel>
    <GhostFieldDescription v-if="description">{{
      description
    }}</GhostFieldDescription>
    <slot v-bind="slotProps" />
    <GhostFieldError v-if="label || error !== undefined" />
  </div>
</template>
