import { defineComponent, h } from 'vue'

import { GhostAccordionItem as GhostUnstyledAccordionItem } from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostAccordionItemComponent = defineComponent({
  name: 'GhostAccordionItem',
  inheritAttrs: false,
  props: {
    value: { type: String, required: true },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledAccordionItem,
        // `data-themed` opts this item (and its header) into ghost-accordion.css.
        { ...attrs, ...props, 'data-themed': '' },
        slots,
      )
  },
})

/** Themed {@link GhostAccordionItem} wrapper. */
export const GhostAccordionItem =
  GhostAccordionItemComponent as GhostThemedComponent<
    typeof GhostAccordionItemComponent,
    typeof GhostUnstyledAccordionItem
  >
