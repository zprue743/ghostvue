<script setup lang="ts" generic="TStep extends GhostStepperStep">
import {
  computed,
  onBeforeUpdate,
  onUpdated,
  useAttrs,
  useTemplateRef,
  type HTMLAttributes,
} from 'vue'

import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostStepperEmits,
  GhostStepperExposed,
  GhostStepperProps,
  GhostStepperSlots,
  GhostStepperStep,
  GhostStepperStepContext,
} from './ghost-stepper'
import { useGhostId } from './use-ghost-id'
import { useGhostStepper } from './use-ghost-stepper'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * Data-driven step indicator (docs/components/stepper-spec.md). The whole
 * ordered `steps` array is known during render, so "Step 3 of 5", the
 * reachability rule and `disabled` / `aria-current` come out identical on the
 * server and the client.
 *
 * Interactive modes render `nav > ol > li > button`. Unreachable steps use
 * native `disabled`: they leave the Tab order but stay in the accessibility
 * tree. `navigation="none"` renders a status display, `div > ol[aria-label] >
 * li > span`, with nothing focusable.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostStepperProps<TStep> & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    modelValue: undefined,
    defaultValue: undefined,
    navigation: 'linear',
    orientation: 'horizontal',
    disabled: false,
    messages: undefined,
    ariaLabel: undefined,
    getPositionLabel: undefined,
    completeLabel: undefined,
    invalidLabel: undefined,
  },
)

const emit = defineEmits<GhostStepperEmits<TStep>>()

const slots = defineSlots<GhostStepperSlots<TStep>>()

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const list = useTemplateRef<HTMLOListElement>('list')

const stepper = useGhostStepper<TStep>({
  steps: () => props.steps,
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  navigation: () => props.navigation,
  disabled: () => props.disabled,
  onUpdateModelValue: (value) => {
    emit('update:modelValue', value)
  },
})

const { items } = stepper

const messages = useConfigMessages('stepper', () => props.messages)
const label = computed(
  () => props.ariaLabel ?? messages.value?.label ?? 'Steps',
)

const baseId = useGhostId('ghost-stepper')

const interactive = computed(() => props.navigation !== 'none')

const rootBindings = computed(() => {
  const extraClass = attrs.class
  const bindings: Record<string, unknown> = {
    ...attrs,
    class: extraClass ? ['ghost-stepper', extraClass] : 'ghost-stepper',
    'data-ghost-stepper': '',
    'data-part': 'root',
    'data-orientation': props.orientation,
    'data-navigation': props.navigation,
    'data-disabled': props.disabled ? '' : undefined,
  }
  // The landmark carries the name; a status display names its list instead.
  if (interactive.value) bindings['aria-label'] = label.value
  return bindings
})

function positionText(item: GhostStepperStepContext<TStep>): string {
  const { position, count } = item
  const getText = props.getPositionLabel ?? messages.value?.position
  const text =
    getText?.(position, count) ?? `Step ${String(position)} of ${String(count)}`
  return `${text}, `
}

function statusText(item: GhostStepperStepContext<TStep>): string | undefined {
  if (item.invalid) {
    return `, ${props.invalidLabel ?? messages.value?.invalid ?? 'Has errors'}`
  }
  // A current, valid step has no status text: `aria-current` announces it.
  if (item.state === 'complete') {
    return `, ${props.completeLabel ?? messages.value?.complete ?? 'Completed'}`
  }
  return undefined
}

function indicatorText(item: GhostStepperStepContext<TStep>): string {
  if (item.invalid) return '!'
  if (item.state === 'complete') return '✓'
  return String(item.position)
}

function hasDescription(item: GhostStepperStepContext<TStep>): boolean {
  return Boolean(slots.description) || Boolean(item.step.description)
}

function descriptionId(index: number): string {
  return `${baseId.value}-description-${String(index)}`
}

/** `value` keys keep identity across reorder; later duplicates get a suffix. */
const keys = computed(() => {
  const seen = new Set<string>()
  return items.value.map((item) => {
    const value = item.step.value
    if (!seen.has(value)) {
      seen.add(value)
      return value
    }
    return `${value}\u0000${String(item.index)}`
  })
})

function stateAttributes(
  item: GhostStepperStepContext<TStep>,
): Record<string, string | undefined> {
  return {
    'data-state': item.state,
    'data-completed': item.completed ? '' : undefined,
    'data-invalid': item.invalid ? '' : undefined,
    'data-disabled': item.disabled ? '' : undefined,
    'data-navigable': item.navigable ? '' : undefined,
  }
}

function triggerBindings(
  item: GhostStepperStepContext<TStep>,
): HTMLAttributes & Record<string, unknown> {
  const common = {
    ...stateAttributes(item),
    class: 'ghost-stepper-trigger',
    'data-part': 'trigger',
    'aria-current': item.current ? ('step' as const) : undefined,
  }
  if (!interactive.value) return common
  return {
    ...common,
    type: 'button',
    disabled: !item.navigable || undefined,
    'aria-describedby': hasDescription(item)
      ? descriptionId(item.index)
      : undefined,
    onClick: () => {
      stepper.select(item.step.value)
    },
  }
}

/** Direct trigger children of each item, in order. */
function triggers(): HTMLElement[] {
  const listElement = list.value
  if (!listElement) return []
  const found: HTMLElement[] = []
  for (const item of Array.from(listElement.children)) {
    const trigger = item.querySelector<HTMLElement>(
      ':scope > button[data-part="trigger"]',
    )
    if (trigger) found.push(trigger)
  }
  return found
}

function focusTarget(): HTMLElement | undefined {
  const enabled = triggers().filter(
    (trigger) => !(trigger as HTMLButtonElement).disabled,
  )
  return (
    enabled.find(
      (trigger) => trigger.getAttribute('aria-current') === 'step',
    ) ?? enabled[0]
  )
}

function focusedTrigger(): HTMLElement | undefined {
  if (typeof document === 'undefined') return undefined
  const active = document.activeElement
  return triggers().find((trigger) => trigger === active)
}

/*
 * Focus repair (spec, "Focus behavior"). If the trigger that had focus is
 * disabled or removed by an update, focus moves to the current step's trigger,
 * or the first enabled trigger. Focus outside the stepper is never moved, and
 * with no enabled trigger focus is left to the browser.
 */
let hadTriggerFocus = false
onBeforeUpdate(() => {
  hadTriggerFocus = focusedTrigger() !== undefined
})
onUpdated(() => {
  if (!hadTriggerFocus) return
  hadTriggerFocus = false
  const focused = focusedTrigger()
  if (focused && !(focused as HTMLButtonElement).disabled) return
  const active = document.activeElement
  // Something outside the stepper took focus during the update; leave it.
  if (
    active &&
    active !== document.body &&
    !root.value?.contains(active) &&
    active.isConnected
  ) {
    return
  }
  focusTarget()?.focus()
})

defineExpose<GhostStepperExposed>({
  get element() {
    return root.value
  },
  focus(options?: FocusOptions) {
    focusTarget()?.focus(options)
  },
  blur() {
    focusedTrigger()?.blur()
  },
})
</script>

<template>
  <component :is="interactive ? 'nav' : 'div'" ref="root" v-bind="rootBindings">
    <ol
      ref="list"
      class="ghost-stepper-list"
      data-part="list"
      :aria-label="interactive ? undefined : label"
      :style="{
        display: 'flex',
        flexDirection: props.orientation === 'vertical' ? 'column' : 'row',
        listStyle: 'none',
        margin: 0,
        padding: 0,
      }"
    >
      <li
        v-for="(item, index) in items"
        :key="keys[index]"
        class="ghost-stepper-item"
        data-part="item"
        v-bind="stateAttributes(item)"
      >
        <component
          :is="interactive ? 'button' : 'span'"
          v-bind="triggerBindings(item)"
        >
          <span
            class="ghost-stepper-indicator"
            data-part="indicator"
            aria-hidden="true"
          >
            <slot name="indicator" v-bind="item">{{
              indicatorText(item)
            }}</slot>
          </span>
          <span data-part="position" :style="visuallyHiddenStyle">{{
            positionText(item)
          }}</span>
          <span class="ghost-stepper-label" data-part="label">
            <slot name="label" v-bind="item">{{ item.step.label }}</slot>
          </span>
          <span
            v-if="statusText(item)"
            data-part="status"
            :style="visuallyHiddenStyle"
            >{{ statusText(item) }}</span
          >
        </component>
        <span
          v-if="hasDescription(item)"
          :id="interactive ? descriptionId(item.index) : undefined"
          class="ghost-stepper-description"
          data-part="description"
        >
          <slot name="description" v-bind="item">{{
            item.step.description
          }}</slot>
        </span>
        <span
          v-if="index < items.length - 1"
          class="ghost-stepper-separator"
          data-part="separator"
          aria-hidden="true"
        >
          <slot name="separator" v-bind="item" />
        </span>
      </li>
    </ol>
  </component>
</template>
