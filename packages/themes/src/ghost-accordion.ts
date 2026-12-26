import {
  defineComponent,
  h,
  ref,
  type Component,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostAccordion as GhostUnstyledAccordion,
  type GhostAccordionContentElement,
  type GhostAccordionContentExposed,
  type GhostAccordionExposed,
  type GhostAccordionHeadingLevel,
  type GhostAccordionItemProps,
  type GhostAccordionModelValue,
  type GhostAccordionTriggerElement,
  type GhostAccordionTriggerExposed,
  type GhostAccordionType,
  type GhostAccordionValue,
  type GhostHostAttributes,
} from '@ghostvue/vue'

/** Props the themed {@link GhostAccordion} declares itself. */
interface ThemedAccordionProps<Type extends GhostAccordionType = 'single'> {
  type?: Type
  collapsible?: boolean
  modelValue?: GhostAccordionValue
  defaultValue?: GhostAccordionValue
  headingLevel?: GhostAccordionHeadingLevel
  disabled?: boolean
}

interface AccordionListeners<Type extends GhostAccordionType = 'single'> {
  'onUpdate:modelValue'?: (value: GhostAccordionModelValue<Type>) => void
}

const propOptions = {
  type: { type: String as PropType<GhostAccordionType>, default: 'single' },
  collapsible: { type: Boolean, default: false },
  modelValue: {
    type: [String, Array] as PropType<GhostAccordionValue>,
    default: undefined,
  },
  defaultValue: {
    type: [String, Array] as PropType<GhostAccordionValue>,
    default: undefined,
  },
  headingLevel: {
    type: Number as PropType<GhostAccordionHeadingLevel>,
    default: 3,
  },
  disabled: { type: Boolean, default: false },
} satisfies Record<keyof ThemedAccordionProps, unknown>

const emits = {
  'update:modelValue': (value: GhostAccordionValue) =>
    value === undefined || typeof value === 'string' || Array.isArray(value),
}

/*
 * `h(GhostAccordion<'multiple'>, …)` picks the mode directly instead of
 * inferring it. Without `type` the accordion emits one string to an array
 * handler, so that instantiation must pass the prop. See the themed GhostSelect
 * for why this sits on the exported `$props` rather than the setup props.
 */
type ExplicitAccordionArgProps<Type extends GhostAccordionType> = [
  Type,
] extends ['multiple']
  ? { type: 'multiple' }
  : unknown

// A generic setup signature, as on the themed GhostTree, so the
// `update:modelValue` payload follows `type`.
const Accordion = Object.assign(
  defineComponent(
    <Type extends GhostAccordionType = 'single'>(
      // Host attributes are type-only, so they stay fallthrough attributes.
      props: ThemedAccordionProps<Type> &
        AccordionListeners<Type> &
        GhostHostAttributes<'div'>,
      { attrs, emit, slots, expose }: SetupContext,
    ) => {
      const inner = ref<GhostAccordionExposed | null>(null)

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
      } satisfies GhostAccordionExposed)

      return () =>
        h(
          GhostUnstyledAccordion as Component,
          {
            ...attrs,
            ref: inner,
            type: props.type,
            collapsible: props.collapsible,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            headingLevel: props.headingLevel,
            disabled: props.disabled,
            // Visual opt-in for ghost-accordion.css; behavior hooks stay unstyled.
            'data-themed': '',
            'onUpdate:modelValue': (next: GhostAccordionModelValue<Type>) => {
              emit('update:modelValue', next)
            },
          },
          slots,
        )
    },
    { name: 'GhostAccordion', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/**
 * Themed {@link GhostAccordion} root wrapper.
 * Importing it loads the default stylesheet; behavior stays on the unstyled primitive.
 * The generic construct signature lets the template checker infer the model type.
 */
export const GhostAccordion = Accordion as (new <
  Type extends GhostAccordionType = 'single',
>(
  ...args: ConstructorParameters<typeof Accordion<Type>>
) => InstanceType<typeof Accordion<Type>> &
  GhostAccordionExposed & { $props: ExplicitAccordionArgProps<Type> }) &
  Pick<typeof Accordion, 'props' | 'emits'>

export { GhostAccordionItem } from './ghost-accordion-item'
export { GhostAccordionTrigger } from './ghost-accordion-trigger'
export { GhostAccordionContent } from './ghost-accordion-content'

export type {
  GhostAccordionContentElement,
  GhostAccordionContentExposed,
  GhostAccordionExposed,
  GhostAccordionHeadingLevel,
  GhostAccordionItemProps,
  GhostAccordionModelValue,
  GhostAccordionTriggerElement,
  GhostAccordionTriggerExposed,
  GhostAccordionType,
  GhostAccordionValue,
}
