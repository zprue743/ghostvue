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
  type GhostFieldDescriptionElement,
  type GhostFieldDescriptionExposed,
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
      as?: GhostFieldDescriptionElement
    } & /* @vue-ignore */ GhostHostAttributes<'p'>
  >(),
  {
    as: 'p',
  },
)

const context = inject(ghostFieldContextKey)
if (!context) {
  throw new Error('GhostFieldDescription must be used inside GhostField')
}

if (process.env.NODE_ENV !== 'production')
  countFieldPart(context, 'description')

const attrs = useAttrs()
const slots = useSlots()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed(() => resolveFieldHtmlElement(hostRef.value))
const visible = shallowRef(false)

const descriptionId = computed(() => {
  const customId = attrs['id']
  return typeof customId === 'string' && customId.length > 0
    ? customId
    : context.defaultDescriptionId.value
})

const idOwner = useFieldPartOwner(context, 'description-id')
const contentOwner = useFieldPartOwner(context, 'description-content')

watch(
  descriptionId,
  (id) => {
    idOwner.claim()
    context.setDescriptionId(
      id === context.defaultDescriptionId.value ? null : id,
    )
  },
  { immediate: true },
)

onUnmounted(() => {
  if (idOwner.isOwner()) context.setDescriptionId(null)
})

const seedVisible = useGhostFieldPartContent(element, (next) => {
  visible.value = next
  if (next) contentOwner.claim()
  if (!contentOwner.isOwner()) return
  context.setDescriptionRegistered(next)
})

// Called from the template, not a computed: the slot may only run during
// render, and the first call registers the description so that a control after
// it is described in server markup.
function buildDescriptionAttrs(): Record<string, unknown> {
  seedVisible(() =>
    fieldPartSlotHasRenderableContent(slots['default']?.() ?? []),
  )

  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'id' && key !== 'hidden') {
      rest[key] = value
    }
  }

  return {
    ...rest,
    id: descriptionId.value,
    'data-part': 'description',
    hidden: visible.value ? undefined : true,
  }
}

defineExpose<GhostFieldDescriptionExposed>({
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
  <component :is="as" ref="host" v-bind="buildDescriptionAttrs()">
    <slot />
  </component>
</template>
