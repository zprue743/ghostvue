<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onUnmounted,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { ComboboxHeldSlot, comboboxListExitingKey } from './combobox-held-slot'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostPortalTarget } from './ghost-portal'
import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { usePortalDirection } from './ghost-config-provider'
import GhostPortal from './GhostPortal.vue'
import {
  ghostComboboxContextKey,
  ghostComboboxListboxId,
  resolveComboboxHtmlElement,
  type GhostComboboxContentElement,
  type GhostComboboxContentExposed,
  type GhostComboboxContext,
  type GhostComboboxFlipOptions,
  type GhostComboboxOffsetOptions,
  type GhostComboboxPlacement,
  type GhostComboboxShiftOptions,
  type GhostComboboxStrategy,
} from './ghost-combobox'
import { fitAvailableHeight } from './fit-available-height'
import { isFocusable } from './get-tabbable-elements'
import { createRegistrationOwner } from './registration-owner'
import { revealInContainer } from './reveal-in-container'
import { useDismissableLayer } from './use-dismissable-layer'
import { useFloatingWithMiddleware } from './use-floating'
import { useFocusScope } from './use-focus-scope'
import { useMenuPresence } from './use-menu-presence'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      as?: GhostComboboxContentElement
      placement?: GhostComboboxPlacement
      offset?: GhostComboboxOffsetOptions | boolean | undefined
      flip?: boolean | GhostComboboxFlipOptions
      shift?: boolean | GhostComboboxShiftOptions
      strategy?: GhostComboboxStrategy
      portal?: boolean
      /**
       * Teleport target when `portal` is `true`. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    as: 'div',
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
  },
)

const injected = inject(ghostComboboxContextKey)
if (!injected) {
  throw new Error('GhostComboboxContent must be used inside GhostCombobox')
}
const context: GhostComboboxContext = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const listboxRef = useTemplateRef<HTMLElement | null>('listbox')

const isOpen = computed(() => context.isOpen.value)

const presence = useMenuPresence({
  open: () => isOpen.value,
  element: () => resolveComboboxHtmlElement(hostRef.value),
  positioned: () => isPositioned.value,
})
const { isPresent, presentElement, openElement: contentElement } = presence
provide(comboboxListExitingKey, () => isPresent.value && !isOpen.value)

const contentId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.defaultContentId.value
})

const owner = createRegistrationOwner(context)
owner.claim('content')
watch(
  contentId,
  (id) => {
    context.setContentId(id === context.defaultContentId.value ? null : id)
  },
  { immediate: true },
)

/** The option Enter would pick. DOM focus stays in the input. */
function activeOption(surface: HTMLElement): HTMLElement | null {
  const id = context.activeDescendantId.value
  return id ? surface.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null
}

// Public hook on the open content, like the available height below (combobox
// spec, "List width"), so an app's own CSS can size the list like the theme
// does.
const inputWidthProperty = '--ghost-combobox-input-width'

const floating = useFloatingWithMiddleware(
  () => context.inputElement.value,
  presentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  fitAvailableHeight({
    property: '--ghost-combobox-available-height',
    activeItem: activeOption,
    onFit(surface, _availableHeight, { reference }) {
      surface.style.setProperty(
        inputWidthProperty,
        `${String(reference.width)}px`,
      )
    },
    onCleanup(surface) {
      surface.style.removeProperty(inputWidthProperty)
    },
  }),
)

/*
 * Nothing scrolls the list for `aria-activedescendant`, so it follows the
 * input's keys here, after the input has moved the active option. It must not
 * follow the option itself: hovering one that is half clipped activates it,
 * and the list would move under the pointer.
 */
function onInputKeydown(event: KeyboardEvent): void {
  const surface = contentElement.value
  const option = surface && activeOption(surface)
  if (option && event.defaultPrevented) {
    revealInContainer(option, surface, 'nearest')
  }
}
watch(
  () => context.inputElement.value,
  (input, _previous, onCleanup) => {
    input?.addEventListener('keydown', onInputKeydown)
    onCleanup(() => {
      input?.removeEventListener('keydown', onInputKeydown)
    })
  },
  { immediate: true, flush: 'post' },
)

const shouldRestoreFocus = shallowRef(true)

/** Whether `target`, or an ancestor inside `root`, can take focus. */
function hasFocusableAncestor(
  target: EventTarget | null,
  root: Element = document.body,
): boolean {
  let current: Element | null =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null
  while (current && current !== document.body && root.contains(current)) {
    if (current instanceof HTMLElement && isFocusable(current)) {
      return true
    }
    current = current.parentElement
  }
  return false
}

/**
 * Pressing a non-focusable part of the open content (padding, a group label,
 * an empty message) would otherwise move focus to `body` or to a focusable
 * page ancestor such as a `tabindex="-1"` landmark. Focus then sits outside
 * the widget, so a later Tab or programmatic focus elsewhere never reaches
 * the widget's `focusout` and the list would stay open (GHO-166). Keeping
 * focus on the input also matches the APG pattern, where the listbox never
 * takes focus. Presses on focusable content descendants (options, consumer
 * buttons) keep their default so pointer selection is unchanged.
 */
function handleContentMouseDown(event: MouseEvent): void {
  const root = context.contentElement.value
  if (!root || !hasFocusableAncestor(event.target, root)) {
    event.preventDefault()
  }
}

useDismissableLayer(contentElement, {
  ignore: () =>
    [context.inputElement.value, context.contentElement.value].filter(Boolean),
  onDismiss: (reason, event) => {
    if (!isOpen.value) {
      return
    }
    const skipRestore =
      reason === 'outside-pointer' && hasFocusableAncestor(event.target)
    shouldRestoreFocus.value = !skipRestore
    context.close()
    if (skipRestore) {
      void nextTick(() => {
        if (context.isOpen.value) {
          shouldRestoreFocus.value = true
        }
      })
    }
  },
})

const isPositioned = computed(
  () => !context.inputRegistered.value || floating.isPositioned.value,
)

const focusTarget = shallowRef<HTMLElement | null>(null)
watch(
  [isOpen, contentElement, isPositioned],
  ([open, el, positioned]) => {
    if (!open || !el) {
      focusTarget.value = null
      return
    }
    if (positioned && focusTarget.value !== el) {
      focusTarget.value = el
      // The key that opened the list may already have moved to an option.
      const option = activeOption(el)
      if (option) revealInContainer(option, el, 'center')
    }
  },
  { immediate: true, flush: 'post' },
)

useFocusScope(focusTarget, {
  trapped: false,
  autoFocus: false,
  // Focus departure (GHO-166) closes without restoring: focus stays where the
  // user or the page moved it.
  restoreFocus: () =>
    shouldRestoreFocus.value && !context.focusRestoreSuppressed.value,
})

watch(
  [() => resolveComboboxHtmlElement(hostRef.value), listboxRef],
  ([el, listbox]) => {
    context.setContentElement(el)
    context.setListboxElement(listbox)
  },
  { flush: 'post' },
)

onUnmounted(() => {
  // Replacement content may already have registered.
  if (owner.release('content')) {
    context.setContentId(null)
    context.setContentElement(null)
    context.setListboxElement(null)
  }
})

const portalDirection = usePortalDirection(props)
const contentAttrs = computed(() => {
  // Closed content stays mounted, so an exit only delays `hidden`.
  const present = isPresent.value

  return {
    ...attrs,
    ...portalDirection(),
    id: contentId.value,
    role: attrs['role'] ?? 'presentation',
    // Library class first so consumer class bindings (string, array, object)
    // merge with it instead of being dropped.
    class: ['ghost-combobox-content', attrs.class],
    'data-part': 'content',
    'data-state': presence.dataState.value,
    'data-placement': present ? floating.placement.value : undefined,
    hidden: present ? undefined : true,
    ...presence.exitAttrs.value,
    style: present
      ? [
          {
            position: floating.strategy.value,
            left: `${String(floating.x.value)}px`,
            top: `${String(floating.y.value)}px`,
            ...(isPositioned.value ? {} : { visibility: 'hidden' as const }),
          },
          attrs.style,
          presence.exitStyle.value,
        ]
      : attrs.style,
  }
})

/*
 * An open list with nothing to choose from (not loading, no registered
 * options) is not presented as a listbox: a listbox must own options or
 * groups (axe aria-required-children), and the empty slot's message is not
 * an option. The element keeps its id, so `aria-controls` still names the
 * popup, and the root live region announces the empty result. While loading,
 * `aria-busy` lets an empty listbox stand.
 */
const presentsListbox = computed(
  () => !isOpen.value || context.loading.value || context.optionCount.value > 0,
)

const listboxAttrs = computed(() => ({
  // The input's and trigger's aria-controls name this element, the
  // role="listbox" popup, rather than the presentational positioning wrapper.
  id: ghostComboboxListboxId(contentId.value),
  role: presentsListbox.value ? 'listbox' : undefined,
  'aria-multiselectable':
    presentsListbox.value && context.multiple.value
      ? ('true' as const)
      : undefined,
  'aria-labelledby': presentsListbox.value ? context.inputId.value : undefined,
  'aria-busy': context.loading.value ? true : undefined,
  'aria-hidden': isOpen.value ? undefined : true,
  inert: isOpen.value ? undefined : true,
  'data-part': 'listbox',
}))

const portalActive = computed(() => props.portal && isPresent.value)

defineExpose<GhostComboboxContentExposed>({
  get element() {
    return resolveComboboxHtmlElement(hostRef.value)
  },
  focus(options?: FocusOptions) {
    resolveComboboxHtmlElement(hostRef.value)?.focus(options)
  },
  blur() {
    resolveComboboxHtmlElement(hostRef.value)?.blur()
  },
})

// The portal root never carries the consumer's scope id, so the element that
// receives `class` takes it directly. Read during render.
const consumerScopeAttrs = useConsumerScopeAttrs()
</script>

<template>
  <GhostPortal :to="portalTo" :disabled="!portalActive">
    <component
      :is="as"
      ref="host"
      v-bind="{ ...contentAttrs, ...consumerScopeAttrs() }"
      @focusout="context.notifyFocusOut"
      @pointerdown="context.notifyPointerDownInside"
      @mousedown="handleContentMouseDown"
    >
      <div ref="listbox" v-bind="listboxAttrs">
        <ComboboxHeldSlot><slot /></ComboboxHeldSlot>
      </div>
    </component>
  </GhostPortal>
</template>
