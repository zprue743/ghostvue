<script setup lang="ts" generic="T extends GhostTourStep">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from 'vue'

import { useConsumerScopeAttrs } from './consumer-scope-attrs'
import { logGhostCode } from './dev-codes'
import type { GhostButtonExposed } from './ghost-button'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostDialogContentExposed } from './ghost-dialog'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostTourEmits,
  GhostTourExposed,
  GhostTourMessages,
  GhostTourProps,
  GhostTourSlots,
  GhostTourStep,
} from './ghost-tour'
import GhostButton from './GhostButton.vue'
import GhostDialog from './GhostDialog.vue'
import GhostDialogContent from './GhostDialogContent.vue'
import GhostDialogDescription from './GhostDialogDescription.vue'
import GhostDialogOverlay from './GhostDialogOverlay.vue'
import GhostDialogTitle from './GhostDialogTitle.vue'
import { useControllableState } from './use-controllable-state'
import { canTakeFocus } from './use-focus-scope'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'
import { useTourTarget } from './use-tour-target'

// Attributes go to the dialog, not to the root, which has no element.
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostTourProps<T> &
      /* @vue-ignore */ GhostHostAttributes<'div', 'role' | 'title'>
  >(),
  {
    open: undefined,
    defaultOpen: false,
    modelValue: undefined,
    defaultValue: undefined,
    returnFocus: undefined,
    portalTo: undefined,
    messages: () => ({}),
  },
)

const emit = defineEmits<GhostTourEmits>()

defineSlots<GhostTourSlots<T>>()

// The dialog is rendered inside a portal, so Vue cannot give it the consumer's
// `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs()
const content = useTemplateRef<GhostDialogContentExposed>('content')
const backButton = useTemplateRef<GhostButtonExposed>('backButton')
const nextButton = useTemplateRef<GhostButtonExposed>('nextButton')
const dialog = (): HTMLElement | null => content.value?.element ?? null

const configMessages = useConfigMessages('tour', () => props.messages)

const texts = computed((): GhostTourMessages => ({
  next: 'Next',
  back: 'Back',
  finish: 'Done',
  skip: 'Skip tour',
  position: (index, count) => `Step ${String(index)} of ${String(count)}`,
  ...configMessages.value,
}))

const isOpen = useControllableState<boolean>({
  prop: () => props.open,
  defaultValue: () => props.defaultOpen,
  onChange: (open) => {
    emit('update:open', open)
  },
})

const model = useControllableState<string | undefined>({
  prop: () => props.modelValue,
  onChange: (value) => {
    if (value !== undefined) emit('update:modelValue', value)
  },
})

/** The first step wins when two have the same value. */
const steps = computed(() => {
  const seen = new Set<string>()
  return props.steps.filter(({ value }) => seen.size !== seen.add(value).size)
})
const count = computed(() => steps.value.length)

interface Current {
  readonly asked: string | undefined
  readonly isOpen: boolean
  readonly index: number
  /** The step at `index`, to find it again when the list changes. */
  readonly shown: string | undefined
}

/**
 * Without a step to ask for, the first one. When the list changes, the step
 * that is shown stays, and one that was removed is replaced by the one that
 * took its place. A tour that opens again does not continue there.
 */
const current = computed((previous?: Current): Current => {
  const asked = model.value ?? props.defaultValue
  const find = (step: string | undefined): number =>
    steps.value.findIndex(({ value }) => value === step)
  let index = find(asked)
  if (index < 0 && previous?.isOpen && previous.asked === asked) {
    index = find(previous.shown)
    if (index < 0) index = previous.index
  }
  index = Math.max(0, Math.min(index, count.value - 1))
  const shown = steps.value[index]?.value
  return { asked, isOpen: isOpen.value, index, shown }
})
const index = computed(() => current.value.index)
const step = computed(() => steps.value[index.value])
const isLast = computed(() => index.value >= count.value - 1)

// The server renders nothing, so the tour opens after mount.
const mounted = shallowRef(false)
const shown = computed(() => mounted.value && isOpen.value && count.value > 0)

/** What had focus before the tour. */
let opener: Element | null = null

// Synchronous, so the step is right in the first render, and the page is not
// inert yet, which would take focus from the opener.
watch(
  isOpen,
  (open) => {
    if (open && props.modelValue === undefined) model.value = undefined
  },
  { flush: 'sync' },
)
watch(
  shown,
  (open) => {
    if (open) opener = document.activeElement
  },
  { flush: 'sync' },
)

const { place, target } = useTourTarget({
  open: () => shown.value,
  step: () => step.value,
  dialog,
})

const dialogStyle = computed(() => {
  const at = place.value
  if (!at) {
    // Before the first measurement there is no place to animate from.
    const middle = at === null ? '50%' : 'auto'
    return {
      position: 'fixed' as const,
      left: middle,
      top: middle,
      transform: at === null ? 'translate(-50%, -50%)' : 'none',
    }
  }
  return {
    position: 'fixed' as const,
    left: `${String(at.x)}px`,
    top: `${String(at.y)}px`,
    transform: 'none',
  }
})

const highlightStyle = computed(() => {
  const { x, y, width, height } = place.value?.target ?? {}
  return {
    position: 'fixed' as const,
    left: `${String(x)}px`,
    top: `${String(y)}px`,
    width: `${String(width)}px`,
    height: `${String(height)}px`,
  }
})

const announcement = shallowRef('')

watch([shown, () => step.value?.value], ([open, value], [wasOpen, was]) => {
  if (!open || !step.value) return
  // The dialog itself is announced when it opens.
  if (!wasOpen) announcement.value = ''
  else if (value !== was) {
    const { title, description } = step.value
    announcement.value = [
      texts.value.position(index.value + 1, count.value),
      title,
      description,
    ]
      .map((text) => (/\p{P}$/u.test(text) ? text : `${text}.`))
      .join(' ')
  }
})

function end(finished: boolean): void {
  if (!step.value) return
  if (finished) emit('finish')
  else emit('dismiss', { value: step.value.value })
  isOpen.value = false
}

// WebKit does not focus a button on click, so Back and Next do.
function back(): void {
  backButton.value?.focus({ preventScroll: true })
  model.value = steps.value[index.value - 1]?.value
}

function next(): void {
  focusNext()
  if (isLast.value) end(true)
  else model.value = steps.value[index.value + 1]?.value
}

function focusNext(): void {
  nextButton.value?.focus({ preventScroll: true })
}

/** Makes `element` able to take focus once, if it is not and can be. */
function acceptsFocus(element: Element): boolean {
  if (canTakeFocus(element)) return true
  if (!(element instanceof HTMLElement)) return false
  const release = () => {
    element.removeAttribute('tabindex')
  }
  element.setAttribute('tabindex', '-1')
  if (canTakeFocus(element)) {
    element.addEventListener('blur', release, { once: true })
    return true
  }
  release()
  return false
}

/**
 * The target keeps the user where the tour ended when nothing had focus before,
 * as on page load.
 */
function resolveReturnFocus(): HTMLElement | null {
  const preferred = props.returnFocus?.()
  if (canTakeFocus(preferred)) return preferred
  if (canTakeFocus(opener) && opener !== document.body) return opener
  // A disabled button or a part of a drawing takes no focus. What it is in does.
  let element = target.value
  while (element && element !== document.body && !acceptsFocus(element)) {
    element = element.parentElement
  }
  return element instanceof HTMLElement && element !== document.body
    ? element
    : null
}

// Back goes away on the first step, and the slot's content with its step. The
// browser then drops focus without an event.
let removals: MutationObserver | undefined
watch(
  () => (shown.value ? dialog() : null),
  (element) => {
    removals?.disconnect()
    if (!element) return
    removals = new MutationObserver(() => {
      const { activeElement, body } = document
      if (!activeElement || activeElement === body) focusNext()
    })
    removals.observe(element, { childList: true, subtree: true })
  },
  { flush: 'post' },
)
onBeforeUnmount(() => {
  removals?.disconnect()
})

onMounted(() => {
  mounted.value = true
  if (process.env.NODE_ENV === 'production') return
  watch(
    () => isOpen.value && count.value === 0,
    (empty) => {
      if (empty) logGhostCode('GHOST225')
    },
    { immediate: true },
  )
  watch(
    () =>
      props.steps.find(
        ({ value }, i) =>
          props.steps.findIndex((other) => other.value === value) < i,
      )?.value,
    (value) => {
      if (value !== undefined) logGhostCode('GHOST226', { value })
    },
    { immediate: true },
  )
})

defineExpose<GhostTourExposed>({
  get element() {
    return dialog()
  },
})
</script>

<template>
  <GhostDialog :open="shown" @update:open="end(false)">
    <!-- A press on the backdrop would take focus from the dialog. -->
    <GhostDialogOverlay
      class="ghost-tour-overlay"
      :portal-to="portalTo"
      :data-themed="$attrs['data-themed']"
      :data-anchored="place ? '' : undefined"
      @mousedown.prevent
    >
      <div v-if="place" data-part="highlight" :style="highlightStyle" />
    </GhostDialogOverlay>
    <GhostDialogContent
      v-bind="{ ...$attrs, ...scopeAttrs() }"
      ref="content"
      class="ghost-tour-content"
      :style="dialogStyle"
      :portal-to="portalTo"
      :close-on-outside-click="false"
      :initial-focus="() => nextButton?.element ?? null"
      :return-focus="resolveReturnFocus"
      :data-anchored="place ? '' : undefined"
    >
      <template v-if="step">
        <p data-part="position">{{ texts.position(index + 1, count) }}</p>
        <GhostDialogTitle>{{ step.title }}</GhostDialogTitle>
        <GhostDialogDescription>{{ step.description }}</GhostDialogDescription>
        <div v-if="$slots['default']" data-part="body">
          <slot :step="step" :index="index" />
        </div>
      </template>
      <div data-part="actions">
        <GhostButton data-part="skip" @click="end(false)">{{
          texts.skip
        }}</GhostButton>
        <GhostButton
          v-if="index > 0"
          ref="backButton"
          data-part="back"
          @click="back"
          >{{ texts.back }}</GhostButton
        >
        <GhostButton ref="nextButton" data-part="next" @click="next">{{
          isLast ? texts.finish : texts.next
        }}</GhostButton>
      </div>
      <span role="status" :style="visuallyHiddenStyle">{{ announcement }}</span>
    </GhostDialogContent>
  </GhostDialog>
</template>
