<script setup lang="ts">
import { computed, provide, useAttrs, useTemplateRef, watch } from 'vue'

import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostScrollSpyContextKey,
  resolveScrollSpyHtmlElement,
  type GhostScrollSpyBeforeFirst,
  type GhostScrollSpyElement,
  type GhostScrollSpyExposed,
  type GhostScrollSpyOrientation,
  type GhostScrollSpyTravelDirection,
} from './ghost-scroll-spy'
import { useGhostScrollSpy } from './use-ghost-scroll-spy'

defineOptions({ inheritAttrs: false })

/* Optional v-model props intentionally omit withDefaults entries (exactOptionalPropertyTypes). */
/* eslint-disable vue/require-default-prop -- see GhostTabs modelValue default pattern */

const props = withDefaults(
  defineProps<
    {
      /** Element or component rendered as the root navigation landmark. */
      as?: GhostScrollSpyElement
      /**
       * Accessible name applied as `aria-label` when neither `aria-label` nor
       * `aria-labelledby` is passed through attrs.
       */
      label?: string
      /**
       * Controlled active section id, without a leading `#`. The active link
       * gets `aria-current="location"`.
       */
      modelValue?: string | undefined
      /**
       * Initial active section id in uncontrolled mode. When neither this
       * nor `modelValue` is set, the first enabled link starts active unless
       * `beforeFirst` is `none`.
       */
      defaultValue?: string | undefined
      /** Layout axis of the rail, exposed as `data-orientation` on the root. */
      orientation?: GhostScrollSpyOrientation
      /**
       * Scroll container to observe and scroll. Omit it to track the
       * viewport (`window`).
       */
      container?: HTMLElement | Window | null
      /**
       * Activation line measured from the container's start edge. Values in
       * `(0, 1]` are a fraction of the container height; `0` or values above
       * `1` are pixels. The active section is the last one whose start edge
       * has crossed this line. Defaults to `0.4`.
       */
      probeOffset?: number
      /**
       * Overall scroll progress (`0`-`1`) at or above which the last section
       * becomes active, so short trailing sections stay reachable. Defaults
       * to `0.995`.
       */
      endThreshold?: number
      /**
       * Scroll behavior for link activation and `scrollTo()`. Navigation is
       * instant while `prefers-reduced-motion: reduce` matches.
       */
      scrollBehavior?: ScrollBehavior
      /**
       * How plain link activation updates the URL hash: `replace` rewrites the
       * current history entry, `push` adds one, and `none` leaves the URL
       * unchanged.
       */
      historyMode?: 'replace' | 'push' | 'none'
      /**
       * Whether plain link activation moves focus to the target section so the
       * next `Tab` continues inside it. A section without a `tabindex` gets
       * `tabindex="-1"` the first time it receives focus.
       */
      focusTarget?: boolean
      /**
       * Milliseconds without a scroll frame before `data-travel` and the
       * `travelDirection` slot prop clear.
       */
      travelSettleMs?: number
      /**
       * What is active while the reading line is above the first section:
       * `first` keeps the first section active, and `none` leaves every link
       * inactive (no `aria-current`), including in server-rendered markup
       * when neither `modelValue` nor `defaultValue` is set. Use `none` when
       * a hero or intro sits above the first section.
       */
      beforeFirst?: GhostScrollSpyBeforeFirst
    } & /* @vue-ignore */ GhostHostAttributes<'nav'>
  >(),
  {
    as: 'nav',
    label: 'Page sections',
    orientation: 'vertical',
    scrollBehavior: 'smooth',
    historyMode: 'replace',
    focusTarget: true,
    travelSettleMs: 180,
    beforeFirst: 'first',
  },
)

const emit = defineEmits<{
  /**
   * Active section id, without a leading `#`. Emitted only when the id
   * changes, whether scroll measurement, link activation or `scrollTo()`
   * resolved it.
   */
  'update:modelValue': [value: string | undefined]
  /**
   * Plain primary activation (unmodified left click or `Enter`) of a link
   * whose target section exists, before any scrolling. Calling
   * `detail.event.preventDefault()` in the handler skips the scroll, hash
   * update, focus move and active-id change.
   */
  activate: [
    detail: {
      id: string
      element: HTMLElement | null
      event: MouseEvent | KeyboardEvent
    },
  ]
}>()

defineSlots<{
  /**
   * Navigation content, usually a `GhostScrollSpyList` of
   * `GhostScrollSpyItem` and `GhostScrollSpyLink` parts. Scroll progress is
   * written to CSS custom properties on the root rather than slot props, so
   * scrolling does not re-render the slot.
   */
  default(props: {
    /** Id of the active section, or `undefined` when none is active. */
    activeId: string | undefined
    /**
     * `down` or `up` while the container is scrolling; `undefined` once it
     * has been idle for `travelSettleMs`.
     */
    travelDirection: GhostScrollSpyTravelDirection | undefined
    /** Number of distinct, enabled link targets currently registered. */
    itemCount: number
    /**
     * Scrolls to the section with the given id and makes it active. Focus
     * moves only when `options.focus` is `true`; the URL hash is not changed.
     */
    scrollTo: (
      targetId: string,
      options?: { behavior?: ScrollBehavior; focus?: boolean },
    ) => void
  }): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const scrollSpy = useGhostScrollSpy({
  modelValue: () => props.modelValue,
  defaultValue: () => props.defaultValue,
  orientation: () => props.orientation,
  container: () => props.container,
  probeOffset: () => props.probeOffset,
  endThreshold: () => props.endThreshold,
  scrollBehavior: () => props.scrollBehavior,
  historyMode: () => props.historyMode,
  focusTarget: () => props.focusTarget,
  travelSettleMs: () => props.travelSettleMs,
  beforeFirst: () => props.beforeFirst,
  onValueChange: (next) => {
    emit('update:modelValue', next)
  },
  onActivate: (detail) => {
    emit('activate', detail)
  },
})

const element = computed(() => resolveScrollSpyHtmlElement(hostRef.value))

watch(
  element,
  (next) => {
    scrollSpy.attachRoot(next)
  },
  { immediate: true },
)

const rootAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  const ariaLabel =
    typeof rest['aria-label'] === 'string' ? rest['aria-label'] : undefined
  const ariaLabelledby =
    typeof rest['aria-labelledby'] === 'string'
      ? rest['aria-labelledby']
      : undefined
  if (!ariaLabel && !ariaLabelledby) {
    rest['aria-label'] = props.label
  }

  return {
    ...rest,
    class: ['ghost-scroll-spy', attrs.class],
    'data-part': 'root',
    'data-orientation': scrollSpy.orientation.value,
  }
})

provide(ghostScrollSpyContextKey, {
  orientation: scrollSpy.orientation,
  activeId: scrollSpy.activeId,
  isActive: (target, registrationId) =>
    scrollSpy.isActive(target, registrationId),
  registerItem: (
    id: symbol,
    target: string,
    disabled: boolean,
    getLinkElement: () => HTMLElement | null,
  ) => {
    scrollSpy.registerItem(id, target, disabled, getLinkElement)
  },
  unregisterItem: (id: symbol) => {
    scrollSpy.unregisterItem(id)
  },
  setItemDisabled: (id: symbol, disabled: boolean) => {
    scrollSpy.setItemDisabled(id, disabled)
  },
  handleActivate: (detail) => {
    scrollSpy.handleActivate(detail)
  },
})

defineExpose<GhostScrollSpyExposed>({
  get element() {
    return element.value
  },
  get activeId() {
    return scrollSpy.activeId.value
  },
  scrollTo(targetId, options) {
    scrollSpy.scrollTo(targetId, options)
  },
  measure() {
    scrollSpy.measure()
  },
})
</script>

<template>
  <component :is="props.as" ref="host" v-bind="rootAttrs">
    <slot
      :active-id="scrollSpy.activeId.value"
      :travel-direction="scrollSpy.travelDirection.value"
      :item-count="scrollSpy.itemCount.value"
      :scroll-to="scrollSpy.scrollTo"
    />
  </component>
</template>
