<script setup lang="ts">
import {
  computed,
  mergeProps,
  nextTick,
  onMounted,
  onUpdated,
  provide,
  shallowRef,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type { GhostHostAttributes } from './ghost-host-attributes'
import {
  ghostInputGroupContextKey,
  type GhostInputGroupControlProps,
  type GhostInputGroupExposed,
  type GhostInputGroupTextEntry,
} from './ghost-input-group'
import { useGhostId } from './use-ghost-id'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<
    {
      id?: string | undefined
      disabled?: boolean
      invalid?: boolean
      required?: boolean
    } & /* @vue-ignore */ GhostHostAttributes<'div', 'id'>
  >(),
  {
    id: undefined,
    disabled: false,
    invalid: false,
    required: false,
  },
)

defineSlots<{
  default(props: GhostInputGroupControlProps): unknown
}>()

/** Content that handles its own press, so the group leaves it alone. */
const PRESSABLE_SELECTOR =
  'a[href],button,input,select,textarea,label,summary,[contenteditable]:not([contenteditable="false"]),[tabindex]'

const attrs = useAttrs()
const element = useTemplateRef<HTMLElement>('element')
const controlId = useGhostId(undefined, () => props.id)

const registeredTexts = new Set<GhostInputGroupTextEntry>()
const orderedTexts = shallowRef<readonly GhostInputGroupTextEntry[]>([])

function updateTextOrder(): void {
  const next = Array.from(registeredTexts).sort((a, b) =>
    a.element.compareDocumentPosition(b.element) &
    Node.DOCUMENT_POSITION_FOLLOWING
      ? -1
      : 1,
  )
  const current = orderedTexts.value
  if (
    next.length !== current.length ||
    next.some((entry, index) => entry !== current[index])
  ) {
    orderedTexts.value = next
  }
}

provide(ghostInputGroupContextKey, {
  registerText(entry) {
    registeredTexts.add(entry)
    updateTextOrder()
    return () => {
      registeredTexts.delete(entry)
      updateTextOrder()
    }
  },
})

// Registration covers added and removed texts. A keyed list can also move a
// text that stays mounted, which only this update shows.
onUpdated(updateTextOrder)

function readAriaInvalid(): GhostInputGroupControlProps['aria-invalid'] {
  const value = attrs['aria-invalid']
  if (value === 'grammar' || value === 'spelling') return value
  return value === true || value === 'true' ? true : undefined
}

const controlProps = computed((): GhostInputGroupControlProps => {
  const fieldDescription = attrs['aria-describedby']
  const describedBy = [
    ...orderedTexts.value.map((entry) => entry.descriptionId.value),
    typeof fieldDescription === 'string' ? fieldDescription : undefined,
  ]
    .filter(Boolean)
    .join(' ')
  const ariaInvalid = props.invalid || readAriaInvalid()

  return {
    id: controlId.value,
    disabled: props.disabled,
    invalid: props.invalid,
    required: props.required,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
    ...(ariaInvalid ? { 'aria-invalid': ariaInvalid } : {}),
  }
})

// Called from the template, not a computed: spreading `attrs` tracks no key
// that is still absent, so a computed would miss an attribute added later.
function buildHostProps(): Record<string, unknown> {
  const rest: Record<string, unknown> = { ...attrs }
  delete rest['aria-describedby']
  delete rest['aria-invalid']
  // The caller's own mousedown listener runs first, so it can prevent this one.
  return mergeProps(rest, { onMousedown: focusControlFromPress })
}

function getControl(): HTMLElement | null {
  return (
    element.value?.querySelector<HTMLElement>(
      `[id=${JSON.stringify(controlId.value)}]`,
    ) ?? null
  )
}

function focusControlFromPress(event: MouseEvent): void {
  if (props.disabled || event.button !== 0 || event.defaultPrevented) return
  const pressable =
    event.target instanceof Element
      ? event.target.closest(PRESSABLE_SELECTOR)
      : null
  // An ancestor of the group can match too, such as a focusable dialog.
  if (
    pressable &&
    pressable !== element.value &&
    element.value?.contains(pressable)
  ) {
    return
  }
  const control = getControl()
  if (!control) return
  // Without this the browser moves focus off the control after the press.
  event.preventDefault()
  control.focus()
}

if (process.env.NODE_ENV !== 'production') {
  onMounted(async () => {
    // As in GhostButton: a parent's mounted hook can still change the content.
    await nextTick()
    await nextTick()
    if (element.value && !getControl()) {
      logGhostCode('GHOST170', { id: controlId.value })
    }
  })
}

defineExpose<GhostInputGroupExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    getControl()?.focus(options)
  },
})
</script>

<template>
  <div
    ref="element"
    class="ghost-input-group"
    data-part="root"
    :data-state="invalid ? 'invalid' : disabled ? 'disabled' : undefined"
    v-bind="buildHostProps()"
  >
    <slot v-bind="controlProps" />
  </div>
</template>
