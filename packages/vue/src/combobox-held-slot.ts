import {
  defineComponent,
  inject,
  type InjectionKey,
  type SlotsType,
  type VNode,
} from 'vue'

/** Whether a closed combobox list is still on screen, playing its exit. */
export const comboboxListExitingKey: InjectionKey<() => boolean> = Symbol(
  'ghost-combobox-list-exiting',
)

/**
 * Renders its slot, but keeps the last result while the list exits. Closing
 * often changes the query, and options filtered by it would resize a list that
 * is fading out. The slot runs again, with current data, when the exit ends or
 * the list reopens.
 */
export const ComboboxHeldSlot = /* @__PURE__ */ defineComponent({
  name: 'ComboboxHeldSlot',
  slots: Object as SlotsType<{ default?: () => unknown }>,
  setup(_props, { slots }) {
    const isExiting = inject(comboboxListExitingKey, () => false)
    let rendered: VNode[] | undefined
    return () => {
      if (!rendered || !isExiting()) {
        rendered = slots.default?.() as VNode[] | undefined
      }
      return rendered
    }
  },
})
