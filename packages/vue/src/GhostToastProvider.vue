<script setup lang="ts">
/**
 * Renderless owner of one toast store. Descendants publish through
 * `useGhostToast()`; a descendant `GhostToastViewport` renders the stack.
 */
import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  provide,
  ssrContextKey,
  watch,
} from 'vue'

import { ghostToastProviderContextKey } from './ghost-toast'
import { useGhostId } from './use-ghost-id'
import {
  createGhostToastStore,
  validateGhostToastProviderProps,
} from './use-ghost-toast'
import { warnRenderlessRootAttrs } from './renderless-root-attrs'

// GhostToastProvider renders no element of its own, so Vue has nowhere to put
// fallthrough attributes. Turning inheritAttrs off replaces Vue's generic
// fragment warning with GHOST124, which says where the attributes belong
// instead.
defineOptions({ inheritAttrs: false })

if (process.env.NODE_ENV !== 'production') {
  warnRenderlessRootAttrs('GhostToastProvider', 'GhostToastViewport')
}

// Declared inline so vue-component-meta extracts prop types and defaults cleanly.
const props = withDefaults(
  defineProps<{
    /** Default auto-dismiss interval in ms. `0` persists. Not used for toasts with an action or `type: 'error'`. */
    duration?: number
    /** Maximum number of visible toasts; later toasts wait in FIFO order. */
    limit?: number
    /** Accessible name of the viewport region. */
    label?: string
    /** Lets a sideways swipe with touch or a pen dismiss a toast. */
    swipeToDismiss?: boolean
  }>(),
  {
    duration: 8000,
    limit: 3,
    label: 'Notifications',
    swipeToDismiss: false,
  },
)

defineSlots<{
  default(): unknown
}>()

// Captured during setup only, so generated ids are unique per provider and
// SSR-stable; `toast()` itself never calls useId.
const storeKey = useGhostId('ghost-toast-store')

// `ssrContextKey` is provided only while rendering on the server. Checking
// it (instead of `typeof window`) keeps jsdom SSR tests honest. T1: toast()
// during SSR is a no-op, and the client queues until a viewport mounts.
const isServer =
  typeof window === 'undefined' ||
  inject<object | null>(ssrContextKey, null) !== null

const store = createGhostToastStore({
  storeKey: storeKey.value,
  duration: () => props.duration,
  limit: () => props.limit,
  isServer,
})

watch(
  () => [props.duration, props.limit] as const,
  ([duration, limit]) => {
    if (process.env.NODE_ENV !== 'production') {
      validateGhostToastProviderProps({ duration, limit })
    }
    store.refresh()
  },
  { immediate: true },
)

function onVisibilityChange(): void {
  store.setPageHidden(document.visibilityState === 'hidden')
}

onMounted(() => {
  onVisibilityChange()
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  if (!isServer) {
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }
  store.dispose()
})

provide(ghostToastProviderContextKey, {
  api: store.api,
  label: computed(() => props.label),
  politeAnnouncement: store.politeAnnouncement,
  assertiveAnnouncement: store.assertiveAnnouncement,
  attachViewport: store.attachViewport,
  setPaused: store.setPaused,
  swipeToDismiss: computed(() => props.swipeToDismiss),
})
</script>

<template>
  <slot />
</template>
