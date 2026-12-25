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
  menuLevelKey,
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
let timer: ReturnType<typeof setTimeout> | undefined
let requestedByInteraction = false

function clearHover(): void {
  clearTimeout(timer)
  timer = undefined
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
    keepHoveredBranch()
    if (visible() || disabled.value) return
    timer = setTimeout(() => {
      parent.open(branch, false)
    }, 90)
  },
  hoverOut(event) {
    if (event.pointerType !== 'mouse') return
    clearHover()
    if (!visible()) return
    // Leave time to cross either a portal gap or a flipped placement.
    timer = setTimeout(() => {
      if (!branchHasFocus(level)) close(false)
    }, 220)
  },
  keepHoveredBranch,
})
</script>

<template>
  <slot />
</template>
