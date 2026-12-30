import { defineComponent, h, ref } from 'vue';
import { GhostCalendarCell as GhostUnstyledCalendarCell, } from '@ghostvue/vue';
const GhostCalendarCellComponent = defineComponent({
    name: 'GhostCalendarCell',
    inheritAttrs: false,
    props: {
        date: { type: Object, required: true },
    },
    // Same slot props as the headless cell, so themed custom content infers them.
    slots: Object,
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            blur() {
                inner.value?.blur();
            },
        });
        return () => h(GhostUnstyledCalendarCell, { ...attrs, ref: inner, date: props.date, 'data-themed': '' }, slots);
    },
});
export const GhostCalendarCell = GhostCalendarCellComponent;
