import {
  defineComponent,
  h,
  ref,
  type PropType,
  type SlotsType,
  type VNode,
} from 'vue'

import {
  GhostPagination as GhostUnstyledPagination,
  type GhostPaginationExposed,
  type GhostPaginationMessages,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'
import { useOneRow } from './use-one-row'

/** Control sizing. Omitting it selects `md`. */
export type GhostPaginationSize = 'sm' | 'md' | 'lg'

/** The recipe draws the arrow, by the control that the mark is in. */
function renderMark(): VNode {
  return h('span', { class: 'ghost-pagination__mark', 'aria-hidden': 'true' })
}

const GhostPaginationComponent = defineComponent({
  name: 'GhostPagination',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    defaultPage: { type: Number, default: 1 },
    pageCount: { type: Number, required: true },
    siblingCount: { type: Number, default: 1 },
    boundaryCount: { type: Number, default: 1 },
    showEdges: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    // Unset must reach the headless root, so a config provider can apply.
    messages: {
      type: Object as PropType<Partial<GhostPaginationMessages> | undefined>,
      default: undefined,
    },
    ariaLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    getPageLabel: {
      type: Function as PropType<((page: number) => string) | undefined>,
      default: undefined,
    },
    getPageHref: {
      type: Function as PropType<((page: number) => string) | undefined>,
      default: undefined,
    },
    previousLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    nextLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    firstLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    lastLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    ellipsisLabel: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    size: { type: String as PropType<GhostPaginationSize>, default: 'md' },
  },
  emits: ['update:modelValue'],
  // Mirrors the headless slots, so themed templates infer the same slot props.
  slots: Object as SlotsType<{
    /** Glyph of the control to the first page; the control keeps its name. */
    first?: () => unknown
    /** Glyph of the control to the previous page; the control keeps its name. */
    previous?: () => unknown
    /** Glyph of the control to the next page; the control keeps its name. */
    next?: () => unknown
    /** Glyph of the control to the last page; the control keeps its name. */
    last?: () => unknown
    /** Content of one page button; the button keeps its own accessible name. */
    page?: (slotProps: { page: number; current: boolean }) => unknown
    /** Content of one ellipsis marker, by its side of the current page. */
    ellipsis?: (slotProps: { placement: 'start' | 'end' }) => unknown
  }>,
  setup(props, { emit, expose, slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostPaginationExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostPaginationExposed)

    useOneRow(
      () => inner.value?.element ?? null,
      () => props.size,
    )

    return () =>
      themedScope(
        GhostUnstyledPagination,
        {
          ref: inner,
          ...(props.modelValue === undefined
            ? {}
            : { modelValue: props.modelValue }),
          defaultPage: props.defaultPage,
          pageCount: props.pageCount,
          siblingCount: props.siblingCount,
          boundaryCount: props.boundaryCount,
          showEdges: props.showEdges,
          disabled: props.disabled,
          messages: props.messages,
          ariaLabel: props.ariaLabel,
          getPageLabel: props.getPageLabel,
          getPageHref: props.getPageHref,
          previousLabel: props.previousLabel,
          nextLabel: props.nextLabel,
          firstLabel: props.firstLabel,
          lastLabel: props.lastLabel,
          ellipsisLabel: props.ellipsisLabel,
          'data-size': props.size === 'md' ? undefined : props.size,
          'onUpdate:modelValue': (page: number) => {
            emit('update:modelValue', page)
          },
        },
        {
          first: renderMark,
          previous: renderMark,
          next: renderMark,
          last: renderMark,
          ...slots,
        },
      )
  },
})

/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostPagination = GhostPaginationComponent as GhostThemedComponent<
  typeof GhostPaginationComponent,
  typeof GhostUnstyledPagination
>

export type { GhostPaginationExposed, GhostPaginationMessages }
