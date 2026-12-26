<script
  setup
  lang="ts"
  generic="TField extends Component = typeof GhostTextarea"
>
import {
  computed,
  inject,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  watch,
  type Component,
} from 'vue'

import { logGhostCode } from './dev-codes'
import { useNativeFormReset } from './form-reset'
import type { GhostAsAttributes } from './ghost-host-attributes'
import {
  ghostMentionContextKey,
  type GhostMentionField,
  type GhostMentionInputExposed,
} from './ghost-mention'
import GhostTextarea from './GhostTextarea.vue'
import { invokeAttrHandler } from './invoke-attr-handler'

defineOptions({ inheritAttrs: false })

const { as } = defineProps<
  {
    /**
     * The text field: `GhostTextarea` when omitted. A component must take
     * `modelValue`, `defaultValue` and `onKeydown` as `GhostTextarea` does and
     * expose its native text field as `element`.
     */
    // `| Component` keeps h() working: docs/standards/typescript.md#polymorphic-as
    // eslint-disable-next-line vue/require-default-prop -- GhostTextarea, in the template
    as?: TField | Component | undefined
  } & /* @vue-ignore */ GhostAsAttributes<
    TField,
    'textarea',
    'as' | 'modelValue' | 'onUpdate:modelValue' | 'defaultValue'
  >
>()

const injected = inject(ghostMentionContextKey)
if (!injected) {
  throw new Error('GhostMentionInput must be used inside GhostMention')
}
const context = injected

const attrs = useAttrs()
const host = shallowRef<{ readonly element?: unknown } | null>(null)

const element = computed<GhostMentionField | null>(() => {
  const candidate = host.value?.element
  // Read on the server too, where the element classes do not exist.
  if (!candidate) return null
  return candidate instanceof HTMLTextAreaElement ||
    candidate instanceof HTMLInputElement
    ? candidate
    : null
})

function setHost(instance: unknown): void {
  host.value = instance as { readonly element?: unknown } | null
}

// Synchronous, so that a focus right after mount is not missed.
watch(
  element,
  (field) => {
    context.field.value = field
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => {
  // A replacement field may already have registered.
  if (context.field.value === element.value) {
    context.field.value = null
  }
})

useNativeFormReset(() => element.value, context.hide)

const OWN_MODEL_PROPS = [
  'modelValue',
  'model-value',
  'onUpdate:modelValue',
  'defaultValue',
  'default-value',
]

if (process.env.NODE_ENV !== 'production') {
  const ignored = OWN_MODEL_PROPS.filter((name) => name in attrs)
  if (ignored.length > 0) {
    logGhostCode('GHOST195', { props: ignored.join(', ') })
  }
}

function handleKeydown(event: KeyboardEvent): void {
  invokeAttrHandler(attrs['onKeydown'], event)
  context.handleKeydown(event)
}

// Called during render, because attributes are not reactive in a computed.
function fieldProps(): Record<string, unknown> {
  const isOpen = context.open.value
  const forwarded = Object.fromEntries(
    Object.entries(attrs).filter(([name]) => !OWN_MODEL_PROPS.includes(name)),
  )
  return {
    ...forwarded,
    class: ['ghost-mention-input', attrs.class],
    modelValue: context.text.value,
    'onUpdate:modelValue': context.setText,
    defaultValue: context.defaultText,
    'aria-autocomplete': 'list',
    'aria-haspopup': 'listbox',
    'aria-controls': isOpen ? context.listboxId.value : undefined,
    'aria-activedescendant': context.highlighted.value?.id(),
    'data-part': 'input',
    onKeydown: handleKeydown,
  }
}

defineExpose<GhostMentionInputExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component :is="as ?? GhostTextarea" :ref="setHost" v-bind="fieldProps()" />
</template>
