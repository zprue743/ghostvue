<script setup lang="ts">
import {
  computed,
  inject,
  onBeforeUnmount,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { fitAvailableHeight } from './fit-available-height'
import type {
  GhostComboboxFlipOptions,
  GhostComboboxOffsetOptions,
  GhostComboboxPlacement,
  GhostComboboxShiftOptions,
  GhostComboboxStrategy,
} from './ghost-combobox'
import { usePortalDirection } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostMentionContextKey,
  type GhostMentionContentExposed,
} from './ghost-mention'
import type { GhostPortalTarget } from './ghost-portal'
import GhostPortal from './GhostPortal.vue'
import { textFieldCharacterRect } from './text-field-character-rect'
import { useDismissableLayer } from './use-dismissable-layer'
import { usePopupFloating } from './use-floating'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Side and alignment of the list at the trigger character. */
      placement?: GhostComboboxPlacement
      /** Distance from the trigger character, in pixels or as Floating UI offsets. */
      offset?: GhostComboboxOffsetOptions | boolean | undefined
      /**
       * Moves the list above the line when it would overflow below.
       * With `true`, it counts the last 8px before the edge as full.
       */
      flip?: boolean | GhostComboboxFlipOptions
      /**
       * Moves the list sideways to keep it in view.
       * With `true`, it stays 8px away from the edge.
       */
      shift?: boolean | GhostComboboxShiftOptions
      /** CSS positioning strategy. */
      strategy?: GhostComboboxStrategy
      /** Renders the list in `portalTo` instead of in place. */
      portal?: boolean
      /**
       * Where the open list is rendered. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    placement: 'bottom-start',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)

defineSlots<{ default?(): unknown }>()

const injected = inject(ghostMentionContextKey)
if (!injected) {
  throw new Error('GhostMentionContent must be used inside GhostMention')
}
const context = injected
const { field, match, open } = context

const attrs = useAttrs()
const host = useTemplateRef<HTMLElement>('host')
const listboxId = useGhostId('ghost-mention-listbox')

watch(
  listboxId,
  (id) => {
    context.listboxId.value = id
  },
  { immediate: true },
)
watch(
  host,
  (element) => {
    context.surface.value = element
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  if (context.surface.value === host.value) {
    context.surface.value = null
  }
})

const triggerPosition = computed(() => match.value?.start)
// Stays the same object while the query changes, so the list keeps its place
// until the next position is known.
const anchor = computed(() => {
  const element = field.value
  const start = triggerPosition.value
  return element && start !== undefined
    ? {
        contextElement: element,
        getBoundingClientRect: () => textFieldCharacterRect(element, start),
      }
    : null
})
const surface = computed(() => (open.value ? host.value : null))

const floating = usePopupFloating(
  anchor,
  surface,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  fitAvailableHeight({
    property: '--ghost-mention-available-height',
    activeItem: () => context.highlighted.value?.element() ?? null,
  }),
)

function updatePosition(): void {
  void floating.update()
}

// A longer query can wrap to the next line.
watch(match, updatePosition, { flush: 'post' })

// `useFloating` follows the ancestors of the field, but not its own text.
watch([field, open], ([element, isOpen], _previous, onCleanup) => {
  if (!element || !isOpen) {
    return
  }
  element.addEventListener('scroll', updatePosition, { passive: true })
  onCleanup(() => {
    element.removeEventListener('scroll', updatePosition)
  })
})

useDismissableLayer(surface, {
  ignore: field,
  // The field handles `Escape`, and leaves it alone with a modifier key.
  disableEscape: true,
  onDismiss: context.hide,
})

/*
 * An open list without options is not a listbox: it must own options (axe
 * aria-required-children). `aria-busy` lets an empty one stand while loading.
 */
const isListbox = computed(
  () => context.loading.value || context.options.size > 0,
)

// Called during render, because attributes are not reactive in a computed.
function surfaceAttrs(): Record<string, unknown> {
  return {
    ...attrs,
    ...portalDirection(),
    class: ['ghost-mention-content', attrs.class],
    'data-part': 'content',
    'data-state': open.value ? 'open' : 'closed',
    'data-placement': open.value ? floating.placement.value : undefined,
    hidden: open.value ? undefined : true,
    style: open.value
      ? [
          {
            position: floating.strategy.value,
            left: `${String(floating.x.value)}px`,
            top: `${String(floating.y.value)}px`,
            ...(floating.isPositioned.value ? {} : { visibility: 'hidden' }),
          },
          attrs.style,
        ]
      : attrs.style,
  }
}

const consumerScopeAttrs = useConsumerScopeAttrs()
const portalDirection = usePortalDirection(props)

defineExpose<GhostMentionContentExposed>({
  get element() {
    return host.value
  },
})
</script>

<template>
  <!-- The options also exist while there is nothing to show yet, because they
       decide whether the list opens. -->
  <GhostPortal v-if="match" :to="portalTo" :disabled="!portal">
    <!-- A press must not take focus from the field. -->
    <div
      ref="host"
      v-bind="{ ...surfaceAttrs(), ...consumerScopeAttrs() }"
      @mousedown.prevent
    >
      <div
        :id="listboxId"
        :role="isListbox ? 'listbox' : undefined"
        :aria-label="isListbox ? context.listLabel.value : undefined"
        :aria-busy="context.loading.value || undefined"
        data-part="listbox"
      >
        <slot />
      </div>
    </div>
  </GhostPortal>
</template>
