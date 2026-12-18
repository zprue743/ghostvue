<script setup lang="ts">
import { computed, onBeforeMount, onMounted, shallowRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostPortalTarget } from './ghost-portal'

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
// Whether Teleport itself was left with that null target at mount.
const teleportTargetMissing = shallowRef(false)
let warnedSelector: string | undefined

function resolveTarget(to: GhostPortalTarget | undefined): Element | null {
  if (typeof to !== 'string') {
    resolvedTarget.value = to ?? null
    return resolvedTarget.value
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
  return element
}

function resolveMountTarget(): void {
  // `to: null` reaches Teleport as 'body', which always resolves.
  teleportTargetMissing.value =
    resolveTarget(props.to) == null && props.to != null
}

// Without `defer`, Teleport looks the selector up while this component's
// render is inserted, which onBeforeMount immediately precedes: an element
// rendered later in the same tree is not in the document yet, so it does not
// count, exactly as for Teleport. With `defer`, the lookup waits for the
// mounted tree, which onMounted sees.
onBeforeMount(() => {
  if (!props.defer) resolveMountTarget()
})

onMounted(() => {
  if (props.defer) resolveMountTarget()
  mounted.value = true
})

watch(
  () => props.to,
  (to) => {
    if (mounted.value) resolveTarget(to)
  },
)

const teleportDisabled = computed(
  () => props.disabled || !mounted.value || resolvedTarget.value == null,
)
// Teleport gets `to` (or 'body' while `to` is null) so it has a valid prop
// while disabled. Only when its own mount-time lookup failed does it get the
// resolved element instead: a selector string equal to the one it failed on
// would read as "same target" and move the content into null, while an
// element always reads as a target change and is looked up again.
const teleportTarget = computed(
  () =>
    (teleportTargetMissing.value && mounted.value
      ? resolvedTarget.value
      : null) ??
    props.to ??
    'body',
)
</script>

<template>
  <Teleport :to="teleportTarget" :disabled="teleportDisabled" :defer="defer">
    <slot />
  </Teleport>
</template>
