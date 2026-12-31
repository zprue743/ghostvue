import { defineComponent, shallowRef, type PropType, type SlotsType } from 'vue'

import {
  GhostDiffSideBySide as GhostUnstyledDiffSideBySide,
  type GhostDiffExposed,
  type GhostDiffHunk,
  type GhostDiffHunksProps,
  type GhostDiffLine,
  type GhostDiffMessages,
  type GhostDiffSideBySideProps,
  type GhostDiffSourceHunk,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/** Runtime slot types for SlotsType, as in `ghost-diff.ts`. */
interface ThemedDiffSideBySideSlots {
  title: Record<string, never>
  actions: Record<string, never>
  line: { line: GhostDiffLine }
  belowLine: { line: GhostDiffLine; hunk: GhostDiffHunk | undefined }
}

const GhostDiffSideBySideComponent = defineComponent({
  name: 'GhostDiffSideBySide',
  inheritAttrs: false,
  // Either both texts or `hunks`: the public type below asks for one of them.
  props: {
    before: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    after: { type: String as PropType<string | undefined>, default: undefined },
    hunks: {
      type: Array as PropType<readonly GhostDiffSourceHunk[] | undefined>,
      default: undefined,
    },
    afterLineCount: {
      type: Number as PropType<number | undefined>,
      default: undefined,
    },
    beforeStart: {
      type: Number as PropType<number | undefined>,
      default: 1,
    },
    afterStart: { type: Number as PropType<number | undefined>, default: 1 },
    title: { type: String as PropType<string | undefined>, default: undefined },
    contextLines: { type: Number, default: 3 },
    minWidth: { type: Number, default: 720 },
    messages: {
      type: Object as PropType<Partial<GhostDiffMessages>>,
      default: () => ({}),
    },
  } satisfies Record<keyof GhostDiffSideBySideProps, unknown>,
  slots: Object as SlotsType<ThemedDiffSideBySideSlots>,
  setup(props, { expose, slots }) {
    // No box of its own, unlike around GhostDiff: the root measures itself, and
    // fills a flex or grid parent only as a direct item of it.
    const themedScope = useThemedScopeWrapper('contents')
    const inner = shallowRef<GhostDiffExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      get added() {
        return inner.value?.added ?? 0
      },
      get removed() {
        return inner.value?.removed ?? 0
      },
    } satisfies GhostDiffExposed)

    return () =>
      themedScope(
        GhostUnstyledDiffSideBySide,
        {
          ref: inner,
          before: props.before,
          after: props.after,
          hunks: props.hunks,
          afterLineCount: props.afterLineCount,
          beforeStart: props.beforeStart,
          afterStart: props.afterStart,
          title: props.title,
          contextLines: props.contextLines,
          minWidth: props.minWidth,
          messages: props.messages,
        },
        slots,
      )
  },
})

type ThemedDiffSideBySide = GhostThemedComponent<
  typeof GhostDiffSideBySideComponent,
  typeof GhostUnstyledDiffSideBySide
>

/** As in `ghost-diff.ts`: `before` and `after` are only optional with `hunks`. */
type GhostDiffInput =
  | {
      before: string
      after: string
      beforeStart?: number
      afterStart?: number
      hunks?: undefined
      afterLineCount?: undefined
    }
  | Pick<
      GhostDiffHunksProps,
      | 'before'
      | 'after'
      | 'beforeStart'
      | 'afterStart'
      | 'hunks'
      | 'afterLineCount'
    >

/**
 * Themed side-by-side diff: the recipe of the themed `GhostDiff`, with the tint
 * and the edge on each side of a row and a line between the sides. Same props,
 * slots and exposed members as the headless component; behavior and
 * accessibility stay there.
 *
 * The scope wrapper is a `display: contents` span, so the diff root is the
 * element that a flex or grid parent lays out. `class` and other attributes
 * land on it.
 */
export const GhostDiffSideBySide = GhostDiffSideBySideComponent as (new (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
  ...args: any[]
) => InstanceType<ThemedDiffSideBySide> & { $props: GhostDiffInput }) &
  ThemedDiffSideBySide
