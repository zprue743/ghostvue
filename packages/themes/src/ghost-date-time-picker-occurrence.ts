import { defineComponent, ref } from 'vue'

import {
  GhostDateTimePickerOccurrence as GhostUnstyledDateTimePickerOccurrence,
  type GhostDateTimePickerOccurrenceExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'
import { useThemedScopeWrapper } from './themed-scope-wrapper'

const GhostDateTimePickerOccurrenceComponent = defineComponent({
  name: 'GhostDateTimePickerOccurrence',
  inheritAttrs: false,
  setup(_props, { expose }) {
    const themedScope = useThemedScopeWrapper('contents')
    const inner = ref<GhostDateTimePickerOccurrenceExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
    } satisfies GhostDateTimePickerOccurrenceExposed)

    return () =>
      themedScope(GhostUnstyledDateTimePickerOccurrence, { ref: inner })
  },
})

/** Themed {@link GhostDateTimePickerOccurrence}: the radio group recipe. */
export const GhostDateTimePickerOccurrence =
  GhostDateTimePickerOccurrenceComponent as GhostThemedComponent<
    typeof GhostDateTimePickerOccurrenceComponent,
    typeof GhostUnstyledDateTimePickerOccurrence
  >

export type { GhostDateTimePickerOccurrenceExposed }
