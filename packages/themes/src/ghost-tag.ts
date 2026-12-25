import { defineComponent, h, useTemplateRef, type PropType } from 'vue'

import {
  GhostTag as GhostUnstyledTag,
  type GhostTagExposed,
  type GhostTagMessages,
  type GhostTagProps,
} from '@ghostvue/vue'

import type {
  GhostBadgeSize,
  GhostBadgeTone,
  GhostBadgeVariant,
} from './ghost-badge'
import type { GhostThemedComponent } from './themed-component'

// No scope wrapper: a `span` between a `<ul>` and its `<li>` children is invalid
// HTML and breaks the list for assistive technology.
const GhostTagComponent = defineComponent({
  name: 'GhostTag',
  inheritAttrs: false,
  props: {
    removable: Boolean,
    disabled: Boolean,
    messages: {
      type: Object as PropType<Partial<GhostTagMessages> | undefined>,
      default: undefined,
    },
    variant: { type: String as PropType<GhostBadgeVariant>, default: 'soft' },
    tone: { type: String as PropType<GhostBadgeTone>, default: 'neutral' },
    size: { type: String as PropType<GhostBadgeSize>, default: 'md' },
  },
  emits: { remove: () => true },
  setup(props, { attrs, emit, expose, slots }) {
    const inner = useTemplateRef<GhostTagExposed>('inner')
    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus() {
        inner.value?.focus()
      },
    } satisfies GhostTagExposed)

    return () =>
      h(
        GhostUnstyledTag,
        {
          ...attrs,
          ref: 'inner',
          removable: props.removable,
          disabled: props.disabled,
          messages: props.messages,
          'data-themed': '',
          // CSS treats missing attributes as the defaults (soft / neutral / md).
          'data-variant': props.variant === 'soft' ? undefined : props.variant,
          'data-tone': props.tone === 'neutral' ? undefined : props.tone,
          'data-size': props.size === 'md' ? undefined : props.size,
          onRemove: () => {
            emit('remove')
          },
        },
        slots,
      )
  },
})

/** Themed tag with the variants, tones and sizes of the themed badge. */
export const GhostTag = GhostTagComponent as GhostThemedComponent<
  typeof GhostTagComponent,
  typeof GhostUnstyledTag
>

export type { GhostTagExposed, GhostTagMessages, GhostTagProps }
