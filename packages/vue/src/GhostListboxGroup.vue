<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  useSlots,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  findListboxLabelInSlot,
  ghostListboxContextKey,
  ghostListboxGroupContextKey,
  resolveListboxHtmlElement,
  type GhostListboxGroupElement,
  type GhostListboxGroupExposed,
} from './ghost-listbox'
import { useGhostId } from './use-ghost-id'

// Fallthrough attributes are merged in `groupAttrs` so a consumer `role` or
// `data-part` cannot replace the group semantics and styling hook.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Host element for the `role="group"` container. */
      as?: GhostListboxGroupElement
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
  },
)

defineSlots<{
  /** One `GhostListboxLabel` followed by `GhostListboxOption` children. */
  default(): unknown
}>()

const listbox = inject(ghostListboxContextKey, null)
if (!listbox) {
  throw new Error('GhostListboxGroup must be used inside GhostListbox')
}
const hostTag = listbox.hostTag

const attrs = useAttrs()
// Untyped view of the same slots, read for the label scan below.
const slots = useSlots()
const hostRef = useTemplateRef<HTMLElement>('host')
const element = computed<HTMLElement | null>(() =>
  resolveListboxHtmlElement(hostRef.value),
)

// The label id is generated here, not in the label, so the group can name
// itself in server HTML before the label runs setup.
const defaultLabelId = useGhostId('ghost-listbox-label')
const labels = shallowRef<(() => string)[]>([])

provide(ghostListboxGroupContextKey, {
  defaultLabelId,
  registerLabel(id) {
    labels.value = [...labels.value, id]
    return () => {
      labels.value = labels.value.filter((entry) => entry !== id)
    }
  },
})

/**
 * Called from the template. The group's own attributes are serialized before
 * its label runs setup, so the server render and the hydration render read
 * the label from the slot's vnodes; runtime registration stays the client
 * source of truth (it also sees labels inside wrapper components).
 */
function resolveLabelledBy(): string | undefined {
  if (
    attrs['aria-labelledby'] !== undefined ||
    attrs['aria-label'] !== undefined
  ) {
    return undefined
  }
  const registered = labels.value[0]
  if (registered) {
    return registered()
  }
  const scanned = findListboxLabelInSlot(slots['default']?.())
  if (!scanned.found) {
    return undefined
  }
  return scanned.id ?? defaultLabelId.value
}

/**
 * Called from the template for the same reason as `resolveLabelledBy`.
 * Consumer attributes come first so the owned `role` and `data-part` win;
 * `class` and `style` merge. A consumer `aria-label` / `aria-labelledby`
 * still names the group, so the generated reference is only added when
 * `resolveLabelledBy` returns one.
 */
function groupAttrs(): Record<string, unknown> {
  const own: Record<string, unknown> = {
    class: 'ghost-listbox-group',
    role: 'group',
    'data-part': 'group',
  }
  const labelledBy = resolveLabelledBy()
  if (labelledBy !== undefined) {
    own['aria-labelledby'] = labelledBy
  }
  return mergeProps(attrs, own)
}

onMounted(() => {
  if (process.env.NODE_ENV === 'production') {
    return
  }
  if (hostTag.value === 'ul' || hostTag.value === 'ol') {
    logGhostCode('GHOST033', { tag: hostTag.value })
  }
  if (
    labels.value.length === 0 &&
    attrs['aria-label'] === undefined &&
    attrs['aria-labelledby'] === undefined
  ) {
    logGhostCode('GHOST032')
  }
})

defineExpose<GhostListboxGroupExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <component :is="props.as" ref="host" v-bind="groupAttrs()">
    <slot />
  </component>
</template>
