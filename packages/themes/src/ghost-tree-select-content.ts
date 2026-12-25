import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostTreeSelectContent as GhostUnstyledTreeSelectContent,
  type GhostPopoverFlipOptions,
  type GhostPopoverOffsetOptions,
  type GhostPopoverPlacement,
  type GhostPopoverShiftOptions,
  type GhostPopoverStrategy,
  type GhostPortalTarget,
  type GhostTreeSelectPartExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTreeSelectContentComponent = defineComponent({
  name: 'GhostTreeSelectContent',
  inheritAttrs: false,
  props: {
    placement: {
      type: String as PropType<GhostPopoverPlacement>,
      default: 'bottom',
    },
    offset: {
      type: [Number, Object, Boolean] as PropType<
        GhostPopoverOffsetOptions | boolean | undefined
      >,
      default: undefined,
    },
    flip: {
      type: [Boolean, Object] as PropType<boolean | GhostPopoverFlipOptions>,
      default: true,
    },
    shift: {
      type: [Boolean, Object] as PropType<boolean | GhostPopoverShiftOptions>,
      default: true,
    },
    strategy: {
      type: String as PropType<GhostPopoverStrategy>,
      default: 'absolute',
    },
    portal: { type: Boolean, default: true },
    portalTo: {
      // Unset must reach the headless part, so a config provider can apply.
      type: [String, Object, null] as PropType<GhostPortalTarget | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, expose }) {
    const inner = ref<GhostTreeSelectPartExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostTreeSelectPartExposed)

    return () =>
      h(GhostUnstyledTreeSelectContent, {
        ...attrs,
        ...props,
        ref: inner,
        // Turns on the recipes of the search field and the tree inside.
        class: ['ghost-themed-scope', attrs.class],
        'data-themed': '',
      })
  },
})

/** Themed popover with the search field and the tree of GhostTreeSelect. */
export const GhostTreeSelectContent =
  GhostTreeSelectContentComponent as GhostThemedComponent<
    typeof GhostTreeSelectContentComponent,
    typeof GhostUnstyledTreeSelectContent
  >
