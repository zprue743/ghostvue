<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostFieldContextKey,
  type GhostFieldExposed,
  type GhostFieldSlotProps,
} from './ghost-field'
import { ghostFormContextKey } from './ghost-form'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostField, type GhostFieldRootProps } from './use-ghost-field'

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

watch(
  fieldName,
  (next, _prev, onCleanup) => {
    if (!formContext || !next) {
      return
    }
    const unregister = formContext.registerField(next)
    onCleanup(unregister)
  },
  { immediate: true },
)

const resolvedInvalid = computed(() => {
  if (props.invalid !== undefined) {
    return props.invalid
  }
  if (formContext && fieldName.value) {
    return formContext.isFieldInvalid(fieldName.value)
  }
  return false
})

const fieldErrors = computed<readonly string[]>(() => {
  if (props.invalid === false || !formContext || !fieldName.value) {
    return []
  }
  return formContext.getFieldErrors(fieldName.value)
})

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

const descriptionRegistered = shallowRef(false)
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

provide(ghostFieldContextKey, {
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
})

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
    <slot
      :invalid="invalid"
      :error="fieldError"
      :errors="fieldErrors"
      :touched="fieldTouched"
      :dirty="fieldDirty"
    />
  </div>
</template>
