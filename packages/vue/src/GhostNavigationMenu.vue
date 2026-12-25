<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowReactive,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import {
  getDismissableLayers,
  type DismissableLayerEntry,
} from './dismissable-layer-stack'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  navigationMenuContextKey,
  type GhostNavigationMenuEmits,
  type GhostNavigationMenuExposed,
  type GhostNavigationMenuProps,
  type NavigationMenuItem,
} from './ghost-navigation-menu'
import { isNavigationClick } from './ghost-navigation-shell'
import { useControllableState } from './use-controllable-state'
import {
  useDismissableLayer,
  useEscapeDismissableLayer,
} from './use-dismissable-layer'
import { useNavigationMenuHover } from './use-navigation-menu-hover'

const props = withDefaults(
  defineProps<
    GhostNavigationMenuProps & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    orientation: 'horizontal',
    openOnHover: true,
    openDelay: 100,
    closeDelay: 300,
    closeOnNavigate: true,
  },
)

const emit = defineEmits<GhostNavigationMenuEmits>()

defineSlots<{
  /** The list of items. */
  default?(): unknown
}>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const orientation = computed(() => props.orientation)
const isHorizontal = computed(() => orientation.value === 'horizontal')

const model = useControllableState<string | undefined>({
  prop: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  onChange: (value) => {
    emit('update:modelValue', value)
  },
  allowControlledUndefined: true,
  allowControlledAdoption: true,
})

const items = shallowReactive(new Set<NavigationMenuItem>())
let isUnmounting = false

function findItem(value: string | undefined): NavigationMenuItem | undefined {
  if (value === undefined) return undefined
  for (const item of items) {
    if (item.value() === value) return item
  }
  return undefined
}

const openItem = computed(() => {
  const item = findItem(model.value)
  return item?.isDisabled.value ? undefined : item
})

const hover = useNavigationMenuHover({
  isEnabled: () => props.openOnHover && isHorizontal.value,
  openDelay: () => props.openDelay,
  closeDelay: () => props.closeDelay,
  openItem: () => openItem.value,
  open: (item) => {
    model.value = item.value()
  },
  close,
})

function close(): void {
  if (model.value !== undefined) model.value = undefined
}

// The open item was removed or disabled. A value that never named an item is
// left alone.
watch(
  [model, () => openItem.value !== undefined] as const,
  ([value, isFound], [previous, wasFound]) => {
    if (value === previous && wasFound && !isFound && !isUnmounting) close()
  },
  { flush: 'post' },
)

/** The trigger that the user pressed. Its click follows. */
let pressed: NavigationMenuItem | undefined
/** The element that had focus last, also while the window has none. */
let lastFocused: Element | null = null
let isMovingFocus = false

function moveFocus(element: HTMLElement | null | undefined): void {
  isMovingFocus = true
  element?.focus({ preventScroll: true })
  isMovingFocus = false
}

function getFocusTarget(item: NavigationMenuItem): HTMLElement | null {
  const canFocus = (entry: NavigationMenuItem): boolean =>
    !entry.isLeaving && !entry.isDisabled.value && entry.trigger.value !== null
  if (canFocus(item)) return item.trigger.value

  const origin = item.element.value
  let before: HTMLElement | null = null
  let after: HTMLElement | null = null
  for (const entry of items) {
    const trigger = entry.trigger.value
    if (!origin || !trigger || !canFocus(entry)) continue
    const isAfter = (from: Element): boolean =>
      (from.compareDocumentPosition(trigger) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
      0
    if (isAfter(origin)) {
      if (!after || !isAfter(after)) after = trigger
    } else if (!before || isAfter(before)) {
      before = trigger
    }
  }
  return after ?? before ?? root.value
}

function rescueFocus(item: NavigationMenuItem): void {
  const active = document.activeElement
  // The trigger goes with its item, and a disabled one cannot keep focus.
  const container =
    item.isLeaving || item.isDisabled.value
      ? item.element.value
      : item.panel.value
  if (isUnmounting || !active || !container?.contains(active)) return
  moveFocus(getFocusTarget(item))
  // The next trigger can go in the same update.
  void nextTick(() => {
    const current = document.activeElement
    if (!isUnmounting && (!current || current === document.body)) {
      moveFocus(getFocusTarget(item))
    }
  })
}

function handleDismiss(reason: 'escape' | 'outside-pointer'): void {
  const item = openItem.value
  if (
    reason === 'escape' &&
    item?.element.value?.contains(document.activeElement)
  ) {
    moveFocus(item.trigger.value)
  }
  close()
}

const openPanel = computed(() => openItem.value?.panel.value)

useDismissableLayer(() => (isHorizontal.value ? openPanel.value : null), {
  onDismiss: handleDismiss,
  // Triggers and links of the menu act on their own click.
  ignore: () => root.value,
})
// A vertical panel is part of the page's flow, so a press elsewhere passes on to
// what is around the menu, such as a drawer.
useEscapeDismissableLayer(
  () => (isHorizontal.value ? null : openPanel.value),
  () => {
    handleDismiss('escape')
  },
)

/** Whether something opened from the panel, such as a select, is on top of it. */
function hasLayerAbove(panel: HTMLElement | null): boolean {
  const layers: readonly DismissableLayerEntry[] = getDismissableLayers()
  const index = layers.findIndex((layer) => layer.element === panel)
  return (
    index >= 0 && layers.slice(index + 1).some((layer) => !layer.escapeOnly)
  )
}

function handleFocusin(event: FocusEvent): void {
  const target = event.target
  const item = openItem.value
  if (!(target instanceof Element) || !item) return
  // The window got focus back.
  const isReturn = target === lastFocused
  lastFocused = target
  const isPress = pressed?.trigger.value === target
  pressed = undefined
  if (
    isMovingFocus ||
    isReturn ||
    isPress ||
    !isHorizontal.value ||
    item.element.value?.contains(target) ||
    // A press on something that takes no focus gives it to the closest ancestor
    // that does, such as the menu itself or a dialog around it.
    target.contains(item.element.value) ||
    hasLayerAbove(item.panel.value)
  ) {
    return
  }
  close()
}

function handlePopstate(): void {
  if (props.closeOnNavigate) close()
}

let stopListening: (() => void) | undefined

onMounted(() => {
  watch(
    () => openItem.value !== undefined,
    (isOpen) => {
      stopListening?.()
      stopListening = undefined
      if (!isOpen) return
      lastFocused = document.activeElement
      document.addEventListener('focusin', handleFocusin)
      window.addEventListener('popstate', handlePopstate)
      const stopHover = hover.listen()
      stopListening = () => {
        document.removeEventListener('focusin', handleFocusin)
        window.removeEventListener('popstate', handlePopstate)
        stopHover()
      }
    },
    { immediate: true, flush: 'post' },
  )
})

onBeforeUnmount(() => {
  isUnmounting = true
  stopListening?.()
})

function handleClick(event: MouseEvent): void {
  if (props.closeOnNavigate && isNavigationClick(event)) close()
}

provide(navigationMenuContextKey, {
  orientation,
  openItem,
  register(item) {
    items.add(item)
    return () => {
      items.delete(item)
    }
  },
  press(item) {
    pressed = item
  },
  click(item, event) {
    pressed = undefined
    if (item.isDisabled.value || item.value() === undefined) return
    // A pointer that opened the panel by hovering and then clicks wants it
    // open. A key, whose click has no detail, always toggles.
    const isConfirming = event.detail > 0 && hover.isOpenedBy(item)
    hover.settle()
    if (openItem.value !== item) model.value = item.value()
    else if (!isConfirming) close()
  },
  triggerMove: hover.triggerMove,
  triggerLeave: hover.triggerLeave,
  panelEnter: hover.panelEnter,
  panelLeave: hover.panelLeave,
  keepOpen: hover.settle,
  rescueFocus,
})

if (process.env.NODE_ENV !== 'production') {
  const reported = new Set<string | undefined>()
  watch(
    () =>
      [...items]
        .filter((item) => item.trigger.value !== null)
        .map((item) => item.value()),
    (values) => {
      for (const [index, value] of values.entries()) {
        const isBad = value === undefined || values.indexOf(value) !== index
        if (!isBad || reported.has(value)) continue
        reported.add(value)
        logGhostCode('GHOST224', { value: String(value) })
      }
    },
    { flush: 'post' },
  )
  onMounted(async () => {
    await nextTick()
    if (!root.value) return
    if (
      !attrs['aria-label'] &&
      !attrs['aria-labelledby'] &&
      document.querySelectorAll('nav, [role=navigation]').length > 1
    ) {
      logGhostCode('GHOST222')
    }
  })
}

defineExpose<GhostNavigationMenuExposed>({
  get element() {
    return root.value ?? null
  },
})
</script>

<template>
  <nav
    ref="root"
    class="ghost-navigation-menu"
    tabindex="-1"
    data-part="root"
    :data-orientation="orientation"
    @click="handleClick"
  >
    <slot />
  </nav>
</template>
