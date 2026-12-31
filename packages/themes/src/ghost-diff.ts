import { defineComponent, shallowRef, type PropType, type SlotsType } from 'vue'

import {
  GhostDiff as GhostUnstyledDiff,
  type GhostDiffExposed,
  type GhostDiffHunk,
  type GhostDiffHunksProps,
  type GhostDiffLine,
  type GhostDiffMessages,
  type GhostDiffProps,
  type GhostDiffSourceHunk,
  type GhostDiffSourceLine,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

/*
 * Runtime slot types for SlotsType, which wants each slot's props object
 * instead of the slot functions in GhostDiffSlots.
 */
interface ThemedDiffSlots {
  title: Record<string, never>
  actions: Record<string, never>
  line: { line: GhostDiffLine }
  belowLine: { line: GhostDiffLine; hunk: GhostDiffHunk | undefined }
}

const GhostDiffComponent = defineComponent({
  name: 'GhostDiff',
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
    wrap: { type: Boolean, default: false },
    messages: {
      type: Object as PropType<Partial<GhostDiffMessages>>,
      default: () => ({}),
    },
  } satisfies Record<keyof GhostDiffProps | keyof GhostDiffHunksProps, unknown>,
  slots: Object as SlotsType<ThemedDiffSlots>,
  setup(props, { expose, slots }) {
    const themedScope = useThemedScopeWrapper('code-block')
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
        GhostUnstyledDiff,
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
          wrap: props.wrap,
          messages: props.messages,
        },
        slots,
      )
  },
})

type ThemedDiff = GhostThemedComponent<
  typeof GhostDiffComponent,
  typeof GhostUnstyledDiff
>

/**
 * The two ways to fill a diff. A wrapper declares its props one by one, which
 * loses that `before` and `after` are only optional with `hunks`.
 */
type GhostDiffInput =
  | (Pick<GhostDiffProps, 'before' | 'after' | 'beforeStart' | 'afterStart'> & {
      hunks?: undefined
      afterLineCount?: undefined
    })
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
 * Themed diff: frame, header, row tints with a solid edge, muted line numbers
 * and skipped-line markers on top of the headless `GhostDiff`. It also styles
 * the words that `GhostDiffWords` marks. Same props,
 * slots and exposed members; behavior and accessibility stay on the headless
 * component.
 *
 * Wrapped in a block `div.ghost-themed-scope` like `GhostCodeBlock`; `class`
 * and other attributes land on the diff root.
 */
export const GhostDiff = GhostDiffComponent as (new (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
  ...args: any[]
) => InstanceType<ThemedDiff> & { $props: GhostDiffInput }) &
  ThemedDiff

export type {
  GhostDiffExposed,
  GhostDiffHunk,
  GhostDiffHunksProps,
  GhostDiffLine,
  GhostDiffMessages,
  GhostDiffSourceHunk,
  GhostDiffSourceLine,
}
