<script
  setup
  lang="ts"
  generic="TTarget extends GhostContextMenuTriggerElement = 'span'"
>
import {
  computed,
  inject,
  onUnmounted,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  ghostContextMenuCompositeKey,
  ghostContextMenuContextKey,
  ghostContextMenuFocusStateKey,
  resolveContextMenuHtmlElement,
  type ContextMenuComposite,
  type ContextMenuOpenSource,
  type GhostContextMenuFocusTarget,
  type GhostContextMenuTriggerElement,
  type GhostContextMenuTriggerExposed,
} from './ghost-context-menu'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { invokeAttrHandler } from './invoke-attr-handler'

defineOptions({
  inheritAttrs: false,
})

// Destructure defaults rather than `withDefaults`, which cannot resolve the
// declared keys next to the type-parameterized `@vue-ignore` attributes. See
// docs/standards/typescript.md#polymorphic-as.
const {
  as = 'span',
  // Vue already casts an absent Boolean prop to `false`; the default keeps it
  // in the manifest and docs API table.
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
  disabled = false,
  longPressDelay = 500,
  focusTarget = 'self',
} = defineProps<
  {
    // `| GhostContextMenuTriggerElement` keeps `h(Component, props)` and `mount()`
    // working: relating this generic SFC to a non-generic function type can
    // infer a single member of the constraint, which then rejects the props.
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- see above
    as?: TTarget | GhostContextMenuTriggerElement
    disabled?: boolean
    longPressDelay?: number
    /**
     * `'self'` makes the trigger the focus target. `'descendant'` makes it a
     * passive wrapper for a composite (such as a listbox) whose items hold
     * focus: no tab stop or popup attributes, and focus returns to the item.
     */
    focusTarget?: GhostContextMenuFocusTarget
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'span',
    'as' | 'disabled' | 'longPressDelay' | 'focusTarget'
  >
>()

const injected = inject(ghostContextMenuContextKey)
if (!injected) {
  throw new Error(
    'GhostContextMenuTrigger must be used inside GhostContextMenu',
  )
}
const context = injected
const focusState = inject(ghostContextMenuFocusStateKey, null)

const isDescendant = computed(() => focusTarget === 'descendant')

watch(
  () => focusTarget,
  (mode) => {
    if (focusState) focusState.focusTarget.value = mode
  },
  { immediate: true },
)

// Before-open handshake (composite trigger amendment): a composite inside the
// wrapper registers here. The injection key is internal, not public API.
const composite = shallowRef<ContextMenuComposite | null>(null)
provide(ghostContextMenuCompositeKey, {
  focusTarget: () => focusTarget,
  register(entry) {
    composite.value = entry
    return () => {
      if (composite.value === entry) composite.value = null
    }
  },
})

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveContextMenuHtmlElement(hostRef.value))

const triggerId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultTriggerId.value
})

watch(
  triggerId,
  (id) => {
    context.setTriggerId(id === context.defaultTriggerId.value ? null : id)
  },
  { immediate: true },
)

watch(
  element,
  (el) => {
    context.setTriggerElement(el)
  },
  { immediate: true, flush: 'post' },
)

const LONG_PRESS_MOVE_TOLERANCE_PX = 10

let longPressTimer: ReturnType<typeof setTimeout> | undefined
let longPressPointerId: number | undefined
let longPressStartX = 0
let longPressStartY = 0

let clearSuppressedContextMenu: (() => void) | undefined

function clearLongPress(): void {
  if (longPressTimer !== undefined) {
    clearTimeout(longPressTimer)
    longPressTimer = undefined
  }
  longPressPointerId = undefined
}

function restoreDescendantFocus(): void {
  const entry = composite.value
  if (entry) {
    entry.restoreFocus()
    return
  }
  element.value
    ?.querySelector<HTMLElement>('[tabindex="0"]')
    ?.focus({ preventScroll: true })
}

if (focusState) {
  focusState.restoreDescendant.value = restoreDescendantFocus
}

onUnmounted(() => {
  if (focusState?.restoreDescendant.value === restoreDescendantFocus) {
    focusState.restoreDescendant.value = null
    focusState.restoreTarget.value = null
  }
  clearLongPress()
  clearSuppressedContextMenu?.()
  context.setTriggerElement(null)
  context.setTriggerId(null)
})

/**
 * Descendant mode: asks the registered composite which element the menu is
 * for, or, without one, accepts a focused element inside the wrapper that is
 * the event's origin or contains it. `null` vetoes the open.
 */
function resolveRestoreTarget(
  source: ContextMenuOpenSource,
  origin: Element | null,
): HTMLElement | null {
  const entry = composite.value
  if (entry) {
    return entry.resolve(source, origin)
  }
  const wrapper = element.value
  const active = document.activeElement
  if (
    !wrapper ||
    !(active instanceof HTMLElement) ||
    active === wrapper ||
    !wrapper.contains(active) ||
    !origin ||
    !(active === origin || active.contains(origin))
  ) {
    return null
  }
  return active
}

function openDescendant(
  source: ContextMenuOpenSource,
  origin: Element | null,
  point: { x: number; y: number } | null,
): boolean {
  if (disabled) {
    return false
  }
  const target = resolveRestoreTarget(source, origin)
  if (!target) {
    return false
  }
  if (focusState) focusState.restoreTarget.value = target
  if (point) {
    context.openAtPointer(point.x, point.y)
  } else {
    // Keyboard opening anchors at the restore target, not the wrapper.
    const rect = target.getBoundingClientRect()
    context.openAtPointer(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    )
  }
  return true
}

function openAtClientPoint(clientX: number, clientY: number): boolean {
  if (disabled) {
    return false
  }
  const el = element.value
  if (el && document.activeElement !== el && !context.isOpen.value) {
    el.focus({ preventScroll: true })
  }
  context.openAtPointer(clientX, clientY)
  return true
}

function openAtKeyboard(): boolean {
  if (disabled) {
    return false
  }
  const el = element.value
  if (!el) {
    return false
  }
  const rect = el.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  return openAtClientPoint(x, y)
}

function handleContextMenu(event: MouseEvent): void {
  invokeAttrHandler(attrs['onContextmenu'], event)
  if (disabled || event.defaultPrevented) {
    return
  }
  const opened = isDescendant.value
    ? openDescendant(
        'pointer',
        event.target instanceof Element ? event.target : null,
        { x: event.clientX, y: event.clientY },
      )
    : openAtClientPoint(event.clientX, event.clientY)
  if (opened) {
    event.preventDefault()
  }
}

let longPressOrigin: Element | null = null

function handlePointerDown(event: PointerEvent): void {
  // A new press is a new gesture, so its contextmenu is not the long-press echo.
  clearSuppressedContextMenu?.()
  // Consumer listeners run first, and a prevented pointerdown (here, or on a
  // descendant such as a listbox option) opts out of long-press opening, as
  // a prevented contextmenu or keydown does.
  invokeAttrHandler(attrs['onPointerdown'], event)
  if (disabled || event.defaultPrevented || event.button !== 0) {
    return
  }
  if (event.pointerType === 'mouse') {
    return
  }
  clearLongPress()
  longPressPointerId = event.pointerId
  longPressStartX = event.clientX
  longPressStartY = event.clientY
  longPressOrigin = event.target instanceof Element ? event.target : null
  longPressTimer = setTimeout(() => {
    longPressTimer = undefined
    if (longPressPointerId === undefined) {
      return
    }
    const opened = isDescendant.value
      ? openDescendant('long-press', longPressOrigin, {
          x: longPressStartX,
          y: longPressStartY,
        })
      : openAtClientPoint(longPressStartX, longPressStartY)
    if (opened) {
      if (isDescendant.value) composite.value?.longPressOpened()
      // Suppress the synthetic contextmenu some platforms emit after long-press.
      const host = element.value
      const suppressFollowingContextMenu = (menuEvent: Event): void => {
        menuEvent.preventDefault()
        clearSuppressedContextMenu?.()
      }
      clearSuppressedContextMenu = () => {
        host?.removeEventListener(
          'contextmenu',
          suppressFollowingContextMenu,
          true,
        )
        clearSuppressedContextMenu = undefined
      }
      host?.addEventListener('contextmenu', suppressFollowingContextMenu, true)
    }
    longPressPointerId = undefined
  }, longPressDelay)
}

function handlePointerMove(event: PointerEvent): void {
  invokeAttrHandler(attrs['onPointermove'], event)
  if (
    longPressPointerId === undefined ||
    event.pointerId !== longPressPointerId
  ) {
    return
  }
  const deltaX = Math.abs(event.clientX - longPressStartX)
  const deltaY = Math.abs(event.clientY - longPressStartY)
  if (
    deltaX > LONG_PRESS_MOVE_TOLERANCE_PX ||
    deltaY > LONG_PRESS_MOVE_TOLERANCE_PX
  ) {
    clearLongPress()
  }
}

function handlePointerUp(event: PointerEvent): void {
  invokeAttrHandler(attrs['onPointerup'], event)
  if (
    longPressPointerId === undefined ||
    event.pointerId !== longPressPointerId
  ) {
    return
  }
  clearLongPress()
}

function handlePointerCancel(event: PointerEvent): void {
  invokeAttrHandler(attrs['onPointercancel'], event)
  if (
    longPressPointerId === undefined ||
    event.pointerId !== longPressPointerId
  ) {
    return
  }
  clearLongPress()
}

function handleKeydown(event: KeyboardEvent): void {
  if (!disabled) {
    invokeAttrHandler(attrs['onKeydown'], event)
  }
  if (event.defaultPrevented || disabled) {
    return
  }
  if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
    if (isDescendant.value) {
      if (openDescendant('keyboard', document.activeElement, null)) {
        event.preventDefault()
      }
      return
    }
    event.preventDefault()
    openAtKeyboard()
  }
}

const triggerAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'onContextmenu' &&
      key !== 'onKeydown' &&
      key !== 'onPointerdown' &&
      key !== 'onPointermove' &&
      key !== 'onPointerup' &&
      key !== 'onPointercancel'
    ) {
      rest[key] = value
    }
  }

  if (isDescendant.value) {
    // A passive wrapper: no tab stop of its own and no popup semantics, which
    // `listbox` / `option` and a generic wrapper do not support.
    return {
      ...rest,
      id: triggerId.value,
      'data-part': 'trigger',
      'data-state': context.isOpen.value ? 'open' : 'closed',
    }
  }

  return {
    ...rest,
    id: triggerId.value,
    tabindex: rest['tabindex'] ?? 0,
    'aria-haspopup': 'menu',
    'aria-controls': context.isOpen.value ? context.contentId.value : undefined,
    'data-part': 'trigger',
    'data-state': context.isOpen.value ? 'open' : 'closed',
    'aria-disabled': disabled ? 'true' : undefined,
  }
})

defineExpose<GhostContextMenuTriggerExposed>({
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
    v-bind="triggerAttrs"
    @contextmenu="handleContextMenu"
    @keydown="handleKeydown"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerCancel"
  >
    <slot />
  </component>
</template>
