<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { fitAvailableHeight } from './fit-available-height'
import { getTabbableElements, isFocusable } from './get-tabbable-elements'
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor'
import { ghostFieldContextKey } from './ghost-field'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type { GhostInputExposed } from './ghost-input'
import type {
  GhostPopoverFlipOptions,
  GhostPopoverOffsetOptions,
  GhostPopoverPlacement,
  GhostPopoverShiftOptions,
  GhostPopoverStrategy,
} from './ghost-popover'
import type { GhostPortalTarget } from './ghost-portal'
import type { GhostTreeExposed } from './ghost-tree'
import {
  ghostTreeSelectContextKey,
  type GhostTreeSelectPartExposed,
} from './ghost-tree-select'
import GhostInput from './GhostInput.vue'
import GhostPortal from './GhostPortal.vue'
import GhostTree from './GhostTree.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { isImeComposing } from './is-ime-composing'
import { useContentPartId } from './registration-owner'
import { revealInContainer } from './reveal-in-container'
import TreeSelectRows from './TreeSelectRows.vue'
import { walkTreeSelectRows } from './tree-select-view'
import type { ComboboxDialogLabel } from './use-combobox-dialog-trigger'
import { useDismissableLayer } from './use-dismissable-layer'
import { useFloatingWithMiddleware } from './use-floating'
import { isLeavingTabSequence, useFocusScope } from './use-focus-scope'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    {
      /** Preferred placement relative to the trigger. */
      placement?: GhostPopoverPlacement
      /** Distance from the trigger, in pixels or as Floating UI offsets. */
      offset?: GhostPopoverOffsetOptions | boolean | undefined
      /** Moves the content to the other side when it would overflow. */
      flip?: boolean | GhostPopoverFlipOptions
      /** Moves the content sideways to keep it in view. */
      shift?: boolean | GhostPopoverShiftOptions
      /** CSS positioning strategy. */
      strategy?: GhostPopoverStrategy
      /** Renders the content in `portalTo` instead of in place. */
      portal?: boolean
      /** Where the open content is rendered. */
      portalTo?: GhostPortalTarget
    } & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: 'body',
  },
)

const injected = inject(ghostTreeSelectContextKey)
if (!injected) {
  throw new Error('GhostTreeSelectContent must be used inside GhostTreeSelect')
}
const context = injected
const { isOpen, messages, rows, query, search } = context
const field = inject(ghostFieldContextKey, null)

const attrs = useAttrs()
const host = useTemplateRef<HTMLElement>('host')
const searchField = useTemplateRef<GhostInputExposed>('searchField')
const tree = useTemplateRef<GhostTreeExposed>('tree')
const treeId = useGhostId('ghost-tree-select-tree')
const contentId = useContentPartId(
  {
    defaultContentId: context.defaultContentId,
    setContentId(id) {
      context.contentId.value = id
    },
  },
  () => isOpen.value,
)

const surface = computed(() => (isOpen.value ? host.value : null))

/** The row of an item, without the items below it. */
function rowOf(item: Element | null | undefined): HTMLElement | null {
  return item?.querySelector<HTMLElement>('[data-part="trigger"]') ?? null
}
function focusedRow(): HTMLElement | null {
  const active = document.activeElement
  return active?.getAttribute('role') === 'treeitem' &&
    tree.value?.element?.contains(active)
    ? rowOf(active)
    : null
}

// Private to the recipe: how much room the content has, and how wide the
// field is.
const availableHeight = '--_ghost-tree-select-available-height'
const triggerWidth = '--_ghost-tree-select-trigger-width'
const floating = useFloatingWithMiddleware(
  () => context.triggerElement.value,
  surface,
  {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
  },
  fitAvailableHeight({
    property: availableHeight,
    activeItem: focusedRow,
    onFit(element, _height, { reference }) {
      element.style.setProperty(triggerWidth, `${String(reference.width)}px`)
    },
    onCleanup(element) {
      element.style.removeProperty(triggerWidth)
    },
  }),
)
const isPositioned = computed(
  () => !context.triggerElement.value || floating.isPositioned.value,
)

const openedAtMount = shallowRef(isOpen.value)
const shouldRestoreFocus = shallowRef(true)
watch(isOpen, (open) => {
  if (open) shouldRestoreFocus.value = true
  else openedAtMount.value = false
})

function hasFocusableAncestor(target: EventTarget | null): boolean {
  for (
    let element = target instanceof Element ? target : null;
    element && element !== document.body;
    element = element.parentElement
  ) {
    if (element instanceof HTMLElement && isFocusable(element)) return true
  }
  return false
}

/** Closes without moving focus, and once only when the parent refuses. */
function closeAndKeepFocus(): void {
  shouldRestoreFocus.value = false
  context.close()
  void nextTick(() => {
    if (isOpen.value) shouldRestoreFocus.value = true
  })
}

useDismissableLayer(surface, {
  ignore: () => context.triggerElement.value,
  onDismiss(reason, event) {
    // A press on another control keeps focus there.
    if (reason === 'outside-pointer' && hasFocusableAncestor(event.target)) {
      closeAndKeepFocus()
    } else {
      context.close()
    }
  },
})

function initialFocus(): HTMLElement | null {
  return (
    searchField.value?.element ??
    tree.value?.element?.querySelector<HTMLElement>(
      '[role="treeitem"][tabindex="0"]',
    ) ??
    host.value
  )
}

/** The content, once it is in its place and can take focus. */
const shown = shallowRef<HTMLElement | null>(null)
watch(
  [surface, isPositioned],
  ([element, positioned]) => {
    if (!element) {
      shown.value = null
    } else if (positioned && shown.value !== element) {
      shown.value = element
      const chosen = rowOf(
        element.querySelector('[role="treeitem"][aria-selected="true"]'),
      )
      if (chosen) revealInContainer(chosen, element, 'center')
    }
  },
  { immediate: true, flush: 'post' },
)
useFocusScope(shown, {
  trapped: false,
  autoFocus: () => !openedAtMount.value,
  restoreFocus: shouldRestoreFocus,
  initialFocus,
  returnFocus: () => context.triggerElement.value,
})
function focusContent(): void {
  initialFocus()?.focus()
}
context.focusContent.value = focusContent
onBeforeUnmount(() => {
  if (context.focusContent.value === focusContent) {
    context.focusContent.value = null
  }
})

// Vue moves the elements of reordered items, and a moved element loses focus.
// The tree finds a new place for focus when an item goes away, unless none is
// left.
watch(rows, () => {
  const focused = document.activeElement
  if (!(focused instanceof HTMLElement) || !focusedRow()) return
  // The tree restores focus one tick after the update.
  void nextTick(nextTick).then(() => {
    if (document.activeElement !== document.body || !isOpen.value) return
    const target = focused.isConnected
      ? focused
      : (searchField.value?.element ?? host.value)
    target?.focus({ preventScroll: true })
  })
})

function moveToTree(): void {
  const match = query.value
    ? [...walkTreeSelectRows(rows.value)].find(
        (row) => row.match && !row.node.item.disabled,
      )
    : undefined
  if (!match) {
    tree.value?.focus()
    return
  }
  const items =
    tree.value?.element?.querySelectorAll<HTMLElement>('[role="treeitem"]') ??
    []
  for (const item of items) {
    if (item.dataset['ghostTreeValue'] === match.node.item.value) {
      item.focus()
      return
    }
  }
}

function onSearchKeydown(event: KeyboardEvent): void {
  if (isImeComposing(event)) return
  if (event.key === 'ArrowDown' || event.key === 'Enter') {
    event.preventDefault()
    if (event.key === 'ArrowDown' || query.value) moveToTree()
  }
}

function onTreeKeydown(event: KeyboardEvent): void {
  const row = focusedRow()
  // Focusing an open branch can scroll its items into view instead of its row.
  if (event.defaultPrevented && row && host.value) {
    revealInContainer(row, host.value, 'nearest')
  }
}

/** `Tab` past either end goes on from the trigger, as if this were closed. */
function onTab(event: KeyboardEvent): void {
  const element = host.value
  const trigger = context.triggerElement.value
  if (event.defaultPrevented || !element) return
  const stops = getTabbableElements(element)
  if (
    !isLeavingTabSequence(
      element,
      stops,
      document.activeElement,
      event.shiftKey,
    )
  ) {
    return
  }
  if (trigger) {
    const next = getTriggerTabNeighbor(trigger, event.shiftKey, [element], true)
    event.preventDefault()
    // Scrolls to the new stop, as the browser's own Tab does.
    ;(next ?? trigger).focus()
  }
  closeAndKeepFocus()
}

const isEmpty = computed(() => rows.value.length === 0)
const emptyText = computed(() =>
  query.value ? messages.value.noMatches : messages.value.empty,
)
/** Announced only: the match count, or a branch that is loading. */
const quietStatus = computed(() => {
  for (const row of walkTreeSelectRows(rows.value)) {
    if (row.expanded && row.node.item.loading) return messages.value.loading
  }
  return query.value ? messages.value.matches(context.matchCount.value) : ''
})

// Called during render, because attributes are not reactive in a computed.
function naming(): ComboboxDialogLabel {
  if (attrs['aria-label'] || attrs['aria-labelledby']) return {}
  const label = context.triggerLabel.value
  // Not the trigger itself: its text is the choice.
  return label['aria-label'] || label['aria-labelledby']
    ? label
    : { 'aria-labelledby': field?.labelId.value }
}

const surfaceStyle = computed(() => ({
  position: floating.strategy.value,
  left: `${String(floating.x.value)}px`,
  top: `${String(floating.y.value)}px`,
  ...(isPositioned.value ? {} : { visibility: 'hidden' as const }),
}))
const consumerScopeAttrs = useConsumerScopeAttrs()

defineExpose<GhostTreeSelectPartExposed>({
  get element() {
    return host.value
  },
})
</script>

<template>
  <GhostPortal v-if="isOpen" :to="portalTo" :disabled="!portal">
    <div
      v-bind="{ ...naming(), ...$attrs, ...consumerScopeAttrs() }"
      :id="contentId"
      ref="host"
      role="dialog"
      tabindex="-1"
      :class="['ghost-tree-select-content', $attrs['class']]"
      :style="[surfaceStyle, $attrs['style'] as string]"
      data-part="content"
      data-state="open"
      :data-placement="floating.placement.value"
      @keydown.tab="onTab"
    >
      <!-- An empty form attribute keeps the field out of an owning form. -->
      <GhostInput
        v-if="context.searchable.value"
        ref="searchField"
        v-model="search"
        :aria-label="messages.search"
        :placeholder="messages.search"
        :aria-controls="isEmpty ? undefined : treeId"
        :disabled="context.disabled.value"
        autocomplete="off"
        form=""
        data-part="search"
        @keydown="onSearchKeydown"
      />
      <div role="status">
        <template v-if="shown">
          <p v-if="context.loading.value" data-part="loading">
            {{ messages.loading }}
          </p>
          <p v-else-if="isEmpty" data-part="empty">{{ emptyText }}</p>
          <GhostVisuallyHidden v-else>{{ quietStatus }}</GhostVisuallyHidden>
        </template>
      </div>
      <!-- Not a Tab stop of its own, as scroll containers are in Firefox. -->
      <div
        v-if="!isEmpty"
        data-part="tree"
        tabindex="-1"
        @keydown="onTreeKeydown"
      >
        <GhostTree
          :id="treeId"
          ref="tree"
          :aria-label="messages.tree"
          :model-value="context.value.value"
          :expanded="context.openBranches.value"
          :disabled="context.disabled.value"
          :expand-on-click="false"
          allow-deselect
          @update:expanded="context.setExpanded"
          @toggle="context.onToggle"
          @select="({ value }) => context.activate(value)"
        >
          <TreeSelectRows :context="context" :rows="rows" />
        </GhostTree>
      </div>
    </div>
  </GhostPortal>
</template>
