import { defineComponent, h, ref } from 'vue';
import { GhostCalendarGrid as GhostUnstyledCalendarGrid, } from '@ghostvue/vue';
const GhostCalendarGridComponent = defineComponent({
    name: 'GhostCalendarGrid',
    inheritAttrs: false,
    // Mirrors the headless grid's slots so themed `#cell` templates infer the
    // same props, including the deprecated `formattedDate` alias.
    slots: Object,
    setup(_props, { attrs, slots, expose }) {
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
        return () => h(GhostUnstyledCalendarGrid, { ...attrs, ref: inner, 'data-themed': '' }, slots);
    },
});
export const GhostCalendarGrid = GhostCalendarGridComponent;
