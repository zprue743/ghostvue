<script setup lang="ts">
import { nextTick, onMounted, onUpdated, useAttrs, useTemplateRef } from 'vue'

import { warnLinkAttributes } from './button-link-diagnostic'
import { warnUnnamedButton } from './button-name-diagnostic'
import type { GhostButtonExposed, GhostButtonType } from './ghost-button'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostButton } from './use-ghost-button'

// Declared props only; native HTML/ARIA stay fallthrough so the generator omits them.
const props = withDefaults(
  defineProps<
    {
      disabled?: boolean
      loading?: boolean
      type?: GhostButtonType
    } & /* @vue-ignore */ GhostHostAttributes<'button', 'disabled' | 'type'>
  >(),
  {
    disabled: false,
    loading: false,
    type: 'button',
  },
)

const { rootProps } = useGhostButton({
  disabled: () => props.disabled,
  loading: () => props.loading,
  type: () => props.type,
})

const element = useTemplateRef<HTMLButtonElement>('element')

if (process.env.NODE_ENV !== 'production') {
  const attrs = useAttrs()
  let warnedAsLink = false
  // Also on update, because an href can arrive after the first render.
  const checkLinkAttributes = () => {
    warnedAsLink ||= warnLinkAttributes(attrs)
  }
  onMounted(checkLinkAttributes)
  onUpdated(checkLinkAttributes)

  onMounted(async () => {
    // A parent can add the name from its own mounted hook, for example a label
    // that depends on client-only state. The first tick lets those hooks run
    // and the second waits for the update they queue.
    await nextTick()
    await nextTick()
    if (element.value) warnUnnamedButton(element.value)
  })
}

defineExpose<GhostButtonExposed>({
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
  <button ref="element" v-bind="rootProps">
    <slot />
  </button>
</template>
