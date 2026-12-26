<script
  setup
  lang="ts"
  generic="TTarget extends GhostContextMenuItemElement = 'div'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { noteEarlyCancellation } from './click-cancellation'
import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostContextMenuContextKey,
  resolveContextMenuHtmlElement,
  type GhostContextMenuItemElement,
  type GhostContextMenuItemExposed,
} from './ghost-context-menu'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  omitMenuItemClickAttr,
  runMenuItemConsumerClick,
} from './menu-item-activation'

import { menuLevelKey } from './use-ghost-menu-branch'

defineOptions({
  inheritAttrs: false,
})

// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
const { as = 'div', disabled = false } = defineProps<
  {
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostContextMenuItemElement
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'as' | 'disabled' | 'onSelect'
  >
>()

const emit = defineEmits<{
  select: [event: Event]
}>()

const injected = inject(ghostContextMenuContextKey)
if (!injected) {
  throw new Error('GhostContextMenuItem must be used inside GhostContextMenu')
}
const context = injected

const level = inject(menuLevelKey, null)
const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveContextMenuHtmlElement(hostRef.value))

const itemAttrs = computed(() => {
  return {
    ...omitMenuItemClickAttr(attrs),
    ...disabledClickGuard(disabled),
    role: 'menuitem',
    tabindex: -1,
    'aria-disabled': disabled ? 'true' : undefined,
    'data-part': 'item',
    'data-disabled': disabled ? '' : undefined,
  }
})

function handleClick(event: MouseEvent): void {
  const isCancelled = runMenuItemConsumerClick(event, disabled, attrs, as)
  if (!isCancelled) {
    return
  }
  emit('select', event)
  if (isCancelled()) {
    return
  }
  if (level) level.root.select()
  else context.close()
}

defineExpose<GhostContextMenuItemExposed>({
  get element() {
    return element.value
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
  <component
    :is="as"
    ref="host"
    v-bind="itemAttrs"
    @click.capture="noteEarlyCancellation"
    @click="handleClick"
  >
    <slot />
  </component>
</template>
