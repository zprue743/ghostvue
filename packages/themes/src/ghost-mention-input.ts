import { defineComponent, h, ref, type Component, type PropType } from 'vue'

import {
  GhostMentionInput as GhostUnstyledMentionInput,
  type GhostAsAttributes,
  type GhostMentionInputExposed,
} from '@ghostvue/vue'

import { GhostTextarea } from './ghost-textarea'

const GhostMentionInputComponent = defineComponent({
  name: 'GhostMentionInput',
  inheritAttrs: false,
  props: {
    as: {
      type: [Object, Function] as PropType<Component | undefined>,
      default: undefined,
    },
  },
  setup(props, { attrs, expose }) {
    const inner = ref<GhostMentionInputExposed | null>(null)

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
    } satisfies GhostMentionInputExposed)

    return () =>
      h(GhostUnstyledMentionInput, {
        ...attrs,
        ref: inner,
        as: props.as ?? GhostTextarea,
      })
  },
})

type GhostMentionInputPublicProps<TField extends Component> = {
  as?: TField | undefined
} & GhostAsAttributes<
  TField,
  'textarea',
  'as' | 'modelValue' | 'onUpdate:modelValue' | 'defaultValue'
>

/**
 * Themed {@link GhostMentionInput}: the field is the themed GhostTextarea when
 * `as` is omitted. The construct signature types the attributes of the `as`
 * target, as `GhostThemedPolymorphicComponent` does for element targets.
 */
export const GhostMentionInput = GhostMentionInputComponent as unknown as (new <
  TField extends Component = typeof GhostTextarea,
>(
  props: GhostMentionInputPublicProps<TField>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors DefineComponent
  ...args: any[]
) => Omit<InstanceType<typeof GhostMentionInputComponent>, '$props'> &
  GhostMentionInputExposed & {
    $props: GhostMentionInputPublicProps<TField>
  }) &
  typeof GhostMentionInputComponent
