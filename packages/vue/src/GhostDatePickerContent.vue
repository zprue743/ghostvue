<script setup lang="ts">
import { size } from '@floating-ui/dom'
import { computed, inject, provide, useAttrs, useTemplateRef, watch } from 'vue'

import {
  createDialogPartsContext,
  resolveDialogHtmlElement,
  useDialogState,
} from './dialog-shared'
import { ghostDialogContextKey } from './ghost-dialog'
import {
  ghostDatePickerContextKey,
  type GhostDatePickerPartExposed,
} from './ghost-date-picker'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostPopoverFlipOptions,
  GhostPopoverOffsetOptions,
  GhostPopoverPlacement,
  GhostPopoverShiftOptions,
  GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import GhostDatePickerCalendar from './GhostDatePickerCalendar.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import { getInputFrame } from './input-group-frame'
import { usePopupFloating } from './use-floating'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Preferred placement relative to the input (or trigger). */
      placement?: GhostPopoverPlacement
      /** Distance or axis offsets between anchor and content. */
      offset?: GhostPopoverOffsetOptions | boolean | undefined
      /**
       * Flip to the opposite side when overflowing.
       * With `true`, it counts the last 8px before the edge as full.
       */
      flip?: boolean | GhostPopoverFlipOptions
      /**
       * Shift along the cross axis to stay in view.
       * With `true`, it stays 8px away from the edge.
       */
      shift?: boolean | GhostPopoverShiftOptions
      /** CSS positioning strategy. */
      strategy?: GhostPopoverStrategy
      /** Teleport through `GhostPortal` when `true`; render inline when `false`. */
      portal?: boolean
      /**
       * Teleport target when `portal` is `true`. When not set, the nearest
       * `GhostConfigProvider` decides, then `'body'`.
       */
      portalTo?: GhostPortalTarget | undefined
      /** Accessible name of the built-in Close control. Wins over the root's `messages.close`. */
      closeLabel?: string | undefined
      /** Polite instruction announced after the first range activation. Wins over the root's `messages.chooseEndDate`. */
      endDateInstruction?: string | undefined
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    placement: 'bottom-start',
    offset: 4,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
    closeLabel: undefined,
    endDateInstruction: undefined,
  },
)

defineSlots<{
  /** Calendar and optional help/error content. Defaults to `GhostDatePickerCalendar`. */
  default(): unknown
}>()

const injected = inject(ghostDatePickerContextKey)
if (!injected) {
  throw new Error('GhostDatePickerContent must be used inside GhostDatePicker')
}
const context = injected
const { messages } = context
const attrs = useAttrs()

/**
 * Anchored modal (spec "Composition"): GhostDialog's content part owns focus
 * trapping, background inert, scroll lock, and dismissable-layer stacking,
 * while `useFloating` positions it like a popover. The dialog state is
 * provided here, not on the root, so dialog parts a consumer renders beside
 * the picker inputs keep resolving their own enclosing GhostDialog.
 */
const dialogState = useDialogState(
  {
    open: () => context.isOpen.value,
    onOpenChange: (open) => {
      // Escape and outside dismissal discard calendar-only progress.
      if (!open) {
        context.close()
      }
    },
  },
  'ghost-date-picker',
)

const dialogRef = useTemplateRef('dialog')
const closeRef = useTemplateRef<HTMLButtonElement>('closeButton')
// The inner GhostDialogContent exposes its mounted surface, which stays live
// while the exit fade runs, so useFloating keeps the anchored coordinates and
// `data-placement` until physical removal (presence spec P5).
const contentElement = computed(() => resolveDialogHtmlElement(dialogRef.value))

const anchor = computed<HTMLElement | null>(
  () =>
    getInputFrame(
      context.inputElement('single') ?? context.inputElement('start'),
    ) ?? context.triggerElement.value,
)

const availableHeightProperty = '--ghost-date-picker-available-height'
const floating = usePopupFloating(
  anchor,
  contentElement,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  {
    // Size after flip so the calendar can use its full height if it fits on
    // either side. The theme uses the limit to scroll within the chosen side.
    create: (isCurrent) =>
      size({
        apply({ availableHeight, elements }) {
          if (!isCurrent()) return
          elements.floating.style.setProperty(
            availableHeightProperty,
            `${String(Math.max(0, availableHeight))}px`,
          )
        },
      }),
    cleanup(element) {
      element.style.removeProperty(availableHeightProperty)
    },
  },
)

const positioned = computed(
  () => anchor.value === null || floating.isPositioned.value,
)

provide(ghostDialogContextKey, {
  ...createDialogPartsContext(dialogState),
  // Closed before the first position resolved: the surface never became
  // visible, so there is nothing to animate out.
  skipExitPresence: () => !positioned.value,
})

// Focus enters only after positioning and the calendar grid have rendered,
// so the first focus lands on the visible roving date cell.
const focusReady = computed(() => {
  const calendar = context.calendarFocus.value
  return positioned.value && (calendar === null || calendar.ready.value)
})

function initialFocus(): HTMLElement | null {
  const target = context.calendarFocus.value?.resolve() ?? null
  // A disabled cell (for example a misconfigured calendar) cannot take
  // focus; the Close button is the documented fallback.
  if (target && !(target instanceof HTMLButtonElement && target.disabled)) {
    return target
  }
  return closeRef.value
}

function revealFocusedControl(event: FocusEvent): void {
  const { currentTarget: panel, target } = event
  if (
    !(panel instanceof HTMLElement) ||
    !(target instanceof HTMLElement) ||
    target === panel
  ) {
    return
  }

  const isClipped = () => {
    const top = panel.getBoundingClientRect().top + panel.clientTop
    const rect = target.getBoundingClientRect()
    return rect.top < top || rect.bottom > top + panel.clientHeight
  }
  // On entry the focus scope scrolls the least that shows the control, right
  // after this event. That leaves it at the edge, where a panel that is still
  // being sized can clip it again.
  const { relatedTarget } = event
  const enteredClipped =
    !(relatedTarget instanceof Node && panel.contains(relatedTarget)) &&
    isClipped()

  // Wait for focus entry and panel sizing, then scroll only this surface.
  requestAnimationFrame(() => {
    if (
      panel.ownerDocument.activeElement !== target ||
      panel.scrollHeight <= panel.clientHeight
    ) {
      return
    }
    if (enteredClipped || isClipped()) {
      // Centered, so its focus ring has room at the edge.
      const top = panel.getBoundingClientRect().top + panel.clientTop
      const rect = target.getBoundingClientRect()
      const inset = Math.max(0, (panel.clientHeight - rect.height) / 2)
      panel.scrollTop += rect.top - top - inset
    }
  })
}

function isUsable(element: HTMLElement | null): element is HTMLElement {
  return (
    element !== null &&
    element.isConnected &&
    !(
      (element instanceof HTMLButtonElement ||
        element instanceof HTMLInputElement) &&
      element.disabled
    )
  )
}

function returnFocus(): HTMLElement | null {
  const candidates = [
    context.triggerElement.value,
    context.inputElement('single'),
    context.inputElement('start'),
  ]
  return candidates.find(isUsable) ?? null
}

const summaryRef = useTemplateRef<HTMLElement>('summary')
watch(
  summaryRef,
  (element) => {
    context.setSummaryElement(element)
  },
  { flush: 'post' },
)

const statusText = computed(() => {
  const error = context.calendarError.value
  if (error) {
    return error.message
  }
  return context.anchor.value
    ? (props.endDateInstruction ??
        messages.value?.chooseEndDate ??
        'Choose an end date')
    : ''
})

const summaryTextId = computed(() => `${context.summaryId.value}-text`)

const contentBindings = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (key !== 'class' && key !== 'style' && key !== 'id') {
      rest[key] = value
    }
  }
  const labelled =
    attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined
  if (!labelled) {
    rest['aria-label'] =
      context.selectionMode.value === 'range'
        ? (messages.value?.chooseDates ?? 'Choose dates')
        : (messages.value?.chooseDate ?? 'Choose date')
  }
  return {
    ...rest,
    id: context.contentId.value,
    class: ['ghost-date-picker-content', attrs.class],
    style: [
      {
        position: floating.strategy.value,
        left: `${String(floating.x.value)}px`,
        top: `${String(floating.y.value)}px`,
        ...(positioned.value ? {} : { visibility: 'hidden' as const }),
      },
      attrs.style,
    ],
    'data-ghost-date-picker': '',
    'data-selection-mode': context.selectionMode.value,
  }
})

defineExpose<GhostDatePickerPartExposed>({
  get element() {
    return contentElement.value
  },
  focus(options?: FocusOptions) {
    contentElement.value?.focus(options)
  },
  blur() {
    contentElement.value?.blur()
  },
})
</script>

<template>
  <GhostDialogContent
    ref="dialog"
    v-bind="contentBindings"
    :portal="portal"
    :portal-to="portalTo"
    :focus-ready="focusReady"
    :initial-focus="initialFocus"
    :return-focus="returnFocus"
    @focusin="revealFocusedControl"
  >
    <button
      ref="closeButton"
      type="button"
      class="ghost-date-picker-close"
      data-part="close"
      :aria-label="closeLabel ?? messages?.close ?? 'Close date picker'"
      @click="context.close()"
    >
      <span aria-hidden="true">×</span>
    </button>
    <div
      v-if="context.summaryErrors.value.length > 0"
      :id="context.summaryId.value"
      ref="summary"
      class="ghost-date-picker-error-summary"
      data-part="error-summary"
      role="group"
      tabindex="-1"
      :aria-labelledby="summaryTextId"
    >
      <p :id="summaryTextId">
        {{
          context.summaryErrors.value.map((error) => error.message).join('. ')
        }}
      </p>
    </div>
    <slot>
      <GhostDatePickerCalendar />
    </slot>
    <p class="ghost-date-picker-status" data-part="status" role="status">
      {{ statusText }}
    </p>
  </GhostDialogContent>
</template>
