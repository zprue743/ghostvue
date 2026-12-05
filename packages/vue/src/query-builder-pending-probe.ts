import { defineComponent, onBeforeUnmount, watch, type PropType } from 'vue'

/*
 * Renderless bridge from a date picker's default-slot state to the date
 * value editor. Slot state is only available while rendering, and a render
 * must not have side effects, so this child watches it instead and reports
 * each change (and `null` once it unmounts, because its picker no longer
 * holds text). Private to the query builder.
 *
 * The pure annotation lets bundlers drop this module-level `defineComponent`
 * call from imports that never render a query builder.
 */
export const QueryBuilderPendingProbe = /* @__PURE__ */ defineComponent({
  name: 'QueryBuilderPendingProbe',
  props: {
    /** Uncommitted-text message of one picker, or `null` when it holds none. */
    message: { type: String as PropType<string | null>, default: null },
    report: {
      type: Function as PropType<(message: string | null) => void>,
      required: true,
    },
  },
  setup(props) {
    watch(
      () => props.message,
      (message) => {
        props.report(message)
      },
      { immediate: true },
    )
    onBeforeUnmount(() => {
      props.report(null)
    })
    return () => null
  },
})
