<script setup lang="ts">
import {
  computed,
  onUnmounted,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import {
  createDialogPartExposed,
  createDialogPartsContext,
} from './dialog-shared'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostDrawerDirection } from './ghost-drawer'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostNavigationShellBreakpoints,
  navigationShellContextKey,
  resolveNavigationShellBreakpoint,
  type GhostNavigationShellBreakpoint,
  type GhostNavigationShellExposed,
  type GhostNavigationShellMessages,
  type GhostNavigationShellSlotProps,
  type ResolvedNavigationShellBreakpoint,
} from './ghost-navigation-shell'
import { resolveTextDirection } from './text-direction'
import { useGhostDrawer } from './use-ghost-drawer'
import { useNavigationShellLayout } from './use-navigation-shell-layout'

// Explicit `open: undefined` prevents Vue from coercing an omitted boolean prop
// to `false`, preserving uncontrolled mode in useControllableState.
const props = withDefaults(
  defineProps<
    {
      /** Controlled state of the drawer. Omit for uncontrolled mode. */
      open?: boolean | undefined
      /** Initial state of the drawer when `open` is omitted. The wide layout has no drawer and resets it. */
      defaultOpen?: boolean
      /** Viewport width from which the layout is wide: `md` (48rem), `lg` (64rem), or a CSS length in `px`, `rem` or `em`. */
      breakpoint?: GhostNavigationShellBreakpoint
      /** Closes the drawer when the user follows a link in it, or goes back or forward in history. */
      closeOnNavigate?: boolean
      /** Built-in text of the shell's parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. */
      messages?: Partial<GhostNavigationShellMessages> | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    open: undefined,
    defaultOpen: false,
    breakpoint: 'md',
    closeOnNavigate: true,
    messages: undefined,
  },
)

const emit = defineEmits<{
  /** Emitted when the drawer opens or closes. */
  'update:open': [open: boolean]
}>()

defineSlots<{
  default(props: GhostNavigationShellSlotProps): unknown
}>()

const element = useTemplateRef<HTMLElement>('element')
const panelElement = shallowRef<HTMLElement | null>(null)

const resolvedBreakpoint = computed<ResolvedNavigationShellBreakpoint>(() => {
  const resolved = resolveNavigationShellBreakpoint(props.breakpoint)
  if (resolved) {
    return resolved
  }
  if (process.env.NODE_ENV !== 'production') {
    logGhostCode('GHOST140', { breakpoint: props.breakpoint })
  }
  return { name: 'md', length: ghostNavigationShellBreakpoints.md }
})

// The drawer is portaled, so it cannot inherit the shell's direction. Read when
// it opens rather than from the trigger's subtree: a shell driven only by
// `v-model:open` has no trigger.
const drawerDir = shallowRef<GhostDrawerDirection>()

const state = useGhostDrawer({
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  side: 'start',
  dir: drawerDir,
  onOpenChange: (next) => {
    emit('update:open', next)
  },
})

const layout = useNavigationShellLayout({
  minWidth: () => resolvedBreakpoint.value.length,
  focusTarget: (next) =>
    next === 'wide' ? panelElement.value : drawer.triggerElement.value,
})

// `open` means nothing in the wide layout, and nothing yet before mount. Every
// drawer part reads this value, so none of them can act on a drawer that the
// layout does not show.
const isShown = computed({
  get: () => layout.value === 'narrow' && state.isOpen.value,
  set: (next) => {
    state.isOpen.value = next
  },
})

const drawer = {
  ...createDialogPartsContext({ ...state, isOpen: isShown }),
  side: state.side,
  dir: state.dir,
  // The panel never overrides the side.
  setContentSide: () => undefined,
}

// Reset an `open` the wide layout cannot show, so that a later switch to the
// narrow one does not open a drawer nobody asked for.
watch([layout, state.isOpen], () => {
  if (layout.value === 'wide') {
    state.close()
  }
})

function onPopState(): void {
  if (props.closeOnNavigate) {
    state.close()
  }
}

// `sync` so this runs before the drawer renders for the first time: it needs the
// direction, and its focus scope returns focus to whatever had it at that point.
// That must be the trigger, also when the app opened the drawer itself.
watch(
  isShown,
  (shown) => {
    if (shown) {
      drawer.triggerElement.value?.focus({ preventScroll: true })
      drawerDir.value = resolveTextDirection(element.value)
      window.addEventListener('popstate', onPopState)
    } else {
      window.removeEventListener('popstate', onPopState)
    }
  },
  { flush: 'sync' },
)

onUnmounted(() => {
  window.removeEventListener('popstate', onPopState)
})

provide(navigationShellContextKey, {
  layout,
  closeOnNavigate: computed(() => props.closeOnNavigate),
  drawer,
  panelElement,
  messages: useConfigMessages('navigationShell', () => props.messages),
})

defineExpose<GhostNavigationShellExposed>(
  createDialogPartExposed(() => element.value),
)
</script>

<template>
  <div
    ref="element"
    class="ghost-navigation-shell"
    data-part="root"
    :data-breakpoint="resolvedBreakpoint.name"
    :data-shell-layout="layout ?? undefined"
  >
    <slot :layout="layout" :open="isShown" :close="state.close" />
  </div>
</template>
