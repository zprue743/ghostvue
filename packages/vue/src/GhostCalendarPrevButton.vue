<script
  setup
  lang="ts"
  generic="TTarget extends GhostCalendarNavButtonElement = 'button'"
>
import { computed, inject, useAttrs, useTemplateRef } from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import {
  ghostCalendarContextKey,
  resolveCalendarHtmlElement,
  type GhostCalendarContext,
  type GhostCalendarNavButtonElement,
  type GhostCalendarPartExposed,
} from './ghost-calendar'
import type { GhostAsAttributes } from './ghost-host-attributes'

defineOptions({ inheritAttrs: false })

const { as = 'button' } = defineProps<
  {
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostCalendarNavButtonElement
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'button', 'as'>
>()

const injected = inject(ghostCalendarContextKey)
if (!injected) {
  throw new Error('GhostCalendarPrevButton must be used inside GhostCalendar')
}
const context: GhostCalendarContext = injected

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
const element = computed(() => resolveCalendarHtmlElement(hostRef.value))
const isNativeButton = computed(() => as === 'button')

const buttonAttrs = computed(() => {
  const rest: Record<string, unknown> = { ...attrs }
  return {
    ...rest,
    ...disabledClickGuard(context.disabled.value),
    type: isNativeButton.value ? (attrs['type'] ?? 'button') : attrs['type'],
    class: ['ghost-calendar-prev', attrs.class],
    'data-part': 'prev',
    'data-ghost-calendar': '',
    'aria-label':
      (attrs['aria-label'] as string | undefined) ?? 'Previous month',
    disabled: context.disabled.value ? true : attrs['disabled'],
  }
})

function handleClick(event: MouseEvent) {
  if (context.disabled.value) {
    event.preventDefault()
    return
  }
  context.goToPreviousMonth()
}

defineExpose<GhostCalendarPartExposed>({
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
  <component :is="as" ref="host" v-bind="buttonAttrs" @click="handleClick">
    <slot>Previous</slot>
  </component>
</template>
