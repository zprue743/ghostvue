<script setup lang="ts">
import {
  inject,
  nextTick,
  onBeforeUnmount,
  provide,
  shallowRef,
  watch,
} from 'vue'

import { useControllableState } from './use-controllable-state'
import { useGhostId } from './use-ghost-id'
import {
  branchHasFocus,
  containsBranch,
  menuLevelKey,
  pointerTravel,
  startPointerTravel,
  submenuKey,
  useGhostMenuLevel,
} from './use-ghost-menu-branch'
import { focusMenuItem } from './use-ghost-menu-collection'

const props = withDefaults(
  defineProps<{ open?: boolean | undefined; defaultOpen?: boolean }>(),
  { open: undefined, defaultOpen: false },
)
const emit = defineEmits<{ 'update:open': [open: boolean] }>()
defineSlots<{ default(): unknown }>()

const injected = inject(menuLevelKey)
if (!injected)
  throw new Error('GhostSubmenu must be used inside a menu content')
const parent = injected

const requested = useControllableState<boolean>({
  prop: () => props.open,
  defaultValue: () => props.defaultOpen,
  onChange: (open) => {
    emit('update:open', open)
  },
})
const trigger = shallowRef<HTMLElement | null>(null)
const surface = shallowRef<HTMLElement | null>(null)
const disabled = shallowRef(false)
const triggerId = useGhostId('ghost-submenu-trigger')
const contentId = useGhostId('ghost-submenu-content')
const id = Symbol('submenu')
const visible = () => parent.activeChild()?.id === id
const level = useGhostMenuLevel(
  parent,
  parent.root,
  () => surface.value,
  visible,
)
const entryPending = shallowRef(false)
// Hover timing is fixed by the spec's non-goals: 90 ms before a hovered
// trigger opens, 220 ms before a child the pointer left closes. Pointer travel
// only postpones when these start.
const HOVER_OPEN_MS = 90
const HOVER_CLOSE_MS = 220
let timer: ReturnType<typeof setTimeout> | undefined
let requestedByInteraction = false

function stopTimer(): void {
  clearTimeout(timer)
  timer = undefined
}

function clearHover(): void {
  stopTimer()
  pointerTravel(parent.root)?.forget(branch)
}

function openSoon(): void {
  stopTimer()
  if (visible() || disabled.value) return
  timer = setTimeout(() => {
    timer = undefined
    parent.open(branch, false)
  }, HOVER_OPEN_MS)
}

function closeSoon(): void {
  stopTimer()
  if (!visible()) return
  // Leave time to cross either a portal gap or a flipped placement.
  timer = setTimeout(() => {
    timer = undefined
    const travel = pointerTravel(parent.root)
    // Today's rules are running: a trigger the pointer now rests on keeps its
    // own delay, so stop listening without cancelling it.
    if (travel?.owner === branch) travel.stop()
    if (!branchHasFocus(level)) close(false)
  }, HOVER_CLOSE_MS)
}

function cancelPending(): void {
  clearHover()
  entryPending.value = false
}

function close(restore: boolean): void {
  if (restore) parent.cancelChildRequests()
  cancelPending()
  if (requested.value) requested.value = false
  if (restore) {
    void nextTick(() => {
      const target = trigger.value
      const menu = parent.surface()
      if (!visible() && target && menu) focusMenuItem(menu, target)
    })
  }
}

const branch = {
  id,
  level,
  trigger: () => trigger.value,
  requested: () => requested.value,
  disabled: () => disabled.value,
  requestOpen(focus: boolean) {
    clearHover()
    entryPending.value = focus
    if (!requested.value) {
      requestedByInteraction = true
      requested.value = true
    }
    void nextTick(() => {
      // A late controlled update may reveal content as a programmatic open.
      // It cannot move focus after the original interaction was refused.
      if (!visible()) entryPending.value = false
    })
  },
  requestClose: (restore = false) => {
    close(restore)
  },
  cancelPending,
  cancelHover: clearHover,
  openSoon,
  closeSoon,
  stopTimer,
}
const unregister = parent.register(branch)

watch(
  requested,
  (open) => {
    if (!open) return
    const committedInteraction = requestedByInteraction
    requestedByInteraction = false
    if (!committedInteraction) parent.openFromModel(branch)
  },
  { flush: 'sync' },
)

function keepHoveredBranch(): void {
  clearHover()
  for (let ancestor = parent; ancestor.parent; ancestor = ancestor.parent) {
    ancestor.parent.activeChild()?.cancelHover()
  }
}

watch(
  visible,
  (open) => {
    if (open) return
    cancelPending()
    const active = parent.root.active.value
    for (let current = active; current; current = current.parent) {
      if (current === level) {
        parent.root.active.value = parent
        break
      }
    }
  },
  { flush: 'sync' },
)

onBeforeUnmount(() => {
  cancelPending()
  unregister()
})

provide(submenuKey, {
  branch,
  triggerId: () => triggerId.value,
  contentId: () => contentId.value,
  setTrigger: (element) => {
    trigger.value = element
  },
  setSurface: (element) => {
    surface.value = element
  },
  setDisabled: (value) => {
    disabled.value = value
  },
  focusOnEntry(element, focus) {
    if (!entryPending.value || !visible()) return
    entryPending.value = false
    focus(element)
  },
  close,
  hoverIn(event) {
    if (event.pointerType !== 'mouse') return
    // Reaching this trigger or a surface around it ends a journey toward it.
    keepHoveredBranch()
    const travel = pointerTravel(parent.root)
    // A trigger crossed on the way to another child waits for the journey.
    if (travel) travel.enter(branch)
    else openSoon()
  },
  hoverOut(event, from) {
    if (event.pointerType !== 'mouse') return
    clearHover()
    if (!visible()) return
    const travel = pointerTravel(parent.root)
    // Leaving an ancestor on the way to a descendant's child keeps it open.
    if (travel && containsBranch(branch, travel.owner)) travel.hold(branch)
    else if (!startPointerTravel(branch, from, event)) closeSoon()
  },
  keepHoveredBranch,
})
</script>

<template>
  <slot />
</template>
