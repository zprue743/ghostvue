<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeMount,
  onMounted,
  provide,
  shallowRef,
  watch,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { ghostPortalSettledKey, type GhostPortalTarget } from './ghost-portal'

// Declared inline so vue-component-meta extracts prop types and defaults cleanly.
const props = withDefaults(
  defineProps<{
    /** Target CSS selector or DOM element to teleport children into. */
    to?: GhostPortalTarget
    /** Render slot content inline instead of teleporting. */
    disabled?: boolean
    /** Defer target lookup until after the current mount or update cycle. */
    defer?: boolean
  }>(),
  {
    to: 'body',
    disabled: false,
    defer: false,
  },
)

// Keep SSR and initial hydration inline until mount so Teleport never touches
// document during SSR setup or depends on ssrContext.teleports.
const mounted = shallowRef(false)

// The element the content moves into once mounted, or null to stay inline.
//
// Vue's Teleport resolves a selector once, when it mounts. It stays disabled
// until our own mount, so a selector that matched nothing then left it with a
// null target, and enabling it afterwards threw from `insertBefore` instead of
// warning. GhostPortal resolves the target itself at the same moment and keeps
// the content inline, with a development warning, while nothing matches.
const resolvedTarget = shallowRef<Element | null>(null)
let warnedSelector: string | undefined

function resolveTarget(to: GhostPortalTarget | undefined): void {
  if (typeof to !== 'string') {
    resolvedTarget.value = to ?? null
    return
  }
  const element = document.querySelector(to)
  resolvedTarget.value = element
  if (
    process.env.NODE_ENV !== 'production' &&
    !element &&
    warnedSelector !== to
  ) {
    warnedSelector = to
    logGhostCode('GHOST123', { target: to })
  }
}

// Without `defer`, Teleport looks the selector up while this component's
// render is inserted, which onBeforeMount immediately precedes: an element
// rendered later in the same tree is not in the document yet, so it does not
// count, exactly as for Teleport. With `defer`, the lookup waits for the
// mounted tree, which onMounted sees.
onBeforeMount(() => {
  if (!props.defer) resolveTarget(props.to)
})

onMounted(() => {
  if (props.defer) resolveTarget(props.to)
  mounted.value = true
})

watch(
  () => props.to,
  (to) => {
    if (mounted.value) resolveTarget(to)
  },
)

// Portals with one target stack in body order, so a portal must land after
// the one that contains it: a list opened from a dialog has the dialog's
// z-index and would otherwise render behind it. When both mount together Vue
// moves the inner one first, because Teleport patches its children before it
// moves them. A nested portal therefore stays inline until the portal around
// it has settled: moved into its target, or known to stay inline.
const containerSettled = inject(ghostPortalSettledKey, null)
const settled = shallowRef(false)
provide(ghostPortalSettledKey, settled)
const canMove = computed(
  () => mounted.value && (containerSettled?.value ?? true),
)
// Post flush, so our own move is in the DOM. The nested portals it releases
// still update in the same tick.
watch(
  canMove,
  (value) => {
    if (value) settled.value = true
  },
  { flush: 'post' },
)

const teleportDisabled = computed(
  () => props.disabled || !canMove.value || resolvedTarget.value == null,
)
// A selector while disabled, the resolved element while enabled: never the
// same value for both, so Teleport sees a target change on every enable and
// appends to the end of the target. With an unchanged target it would reuse
// the slot it reserved at mount, which a nested portal reserves before the
// portal around it, and which does not exist when the selector matched nothing.
const teleportTarget = computed(() =>
  teleportDisabled.value
    ? typeof props.to === 'string'
      ? props.to
      : 'body'
    : resolvedTarget.value,
)
</script>

<template>
  <Teleport :to="teleportTarget" :disabled="teleportDisabled" :defer="defer">
    <slot />
  </Teleport>
</template>
