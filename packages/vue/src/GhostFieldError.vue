<script setup lang="ts">
import {
  computed,
  inject,
  onUnmounted,
  shallowRef,
  useAttrs,
  useSlots,
  useTemplateRef,
  watch,
} from 'vue'

import { countFieldPart } from './field-part-count'
import {
  ghostFieldContextKey,
  resolveFieldHtmlElement,
  type GhostFieldContext,
  type GhostFieldErrorElement,
  type GhostFieldErrorExposed,
  type GhostFieldErrorSlotProps,
} from './ghost-field'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  fieldPartSlotHasRenderableContent,
  useFieldPartOwner,
  useGhostFieldPartContent,
} from './use-ghost-field-part-content'

defineOptions({
  inheritAttrs: false,
})

withDefaults(
  defineProps<
    {
      as?: GhostFieldErrorElement
    } & /* @vue-ignore */ GhostHostAttributes<'span'>
  >(),
  {
    as: 'span',
  },
)

defineSlots<{
  default?: (props: GhostFieldErrorSlotProps) => unknown
}>()

const injectedFieldContext = inject(ghostFieldContextKey)
if (!injectedFieldContext) {
  throw new Error('GhostFieldError must be used inside GhostField')
}
const fieldContext: GhostFieldContext = injectedFieldContext

if (process.env.NODE_ENV !== 'production') countFieldPart(fieldContext, 'error')

const attrs = useAttrs()
const slots = useSlots()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed(() => resolveFieldHtmlElement(hostRef.value))
const visible = shallowRef(false)

const errorMessage = computed(() => fieldContext.errorMessage?.value)
const fieldErrors = computed<readonly string[]>(
  () => fieldContext.fieldErrors?.value ?? [],
)

const errorId = computed(() => {
  const customId = attrs['id']
  return typeof customId === 'string' && customId.length > 0
    ? customId
    : fieldContext.defaultErrorId.value
})

const idOwner = useFieldPartOwner(fieldContext, 'error-id')
const contentOwner = useFieldPartOwner(fieldContext, 'error-content')

watch(
  errorId,
  (id) => {
    idOwner.claim()
    fieldContext.setErrorId(
      id === fieldContext.defaultErrorId.value ? null : id,
    )
  },
  { immediate: true },
)

onUnmounted(() => {
  if (idOwner.isOwner()) fieldContext.setErrorId(null)
})

useGhostFieldPartContent(element, (next) => {
  visible.value = next
  if (next) contentOwner.claim()
  if (!contentOwner.isOwner()) return
  fieldContext.setErrorVisible(next)
  fieldContext.setErrorRegistered(next)
})

function buildErrorAttrs(): Record<string, unknown> {
  const slotRender = slots['default']
  const message = errorMessage.value
  const errors = fieldErrors.value
  const showInMarkup = slotRender
    ? fieldPartSlotHasRenderableContent(slotRender({ message, errors }))
    : typeof message === 'string' && message.trim().length > 0

  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'id' && key !== 'hidden' && key !== 'role') {
      rest[key] = value
    }
  }

  const result: Record<string, unknown> = {
    ...rest,
    id: errorId.value,
    'data-part': 'error',
  }

  if (showInMarkup) {
    result['role'] = 'alert'
  } else {
    result['hidden'] = true
  }

  return result
}

defineExpose<GhostFieldErrorExposed>({
  get element() {
    return visible.value ? element.value : null
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as" ref="host" v-bind="buildErrorAttrs()">
    <slot :message="errorMessage" :errors="fieldErrors">{{
      errorMessage
    }}</slot>
  </component>
</template>
