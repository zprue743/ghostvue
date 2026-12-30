import { defineComponent, h, ref } from 'vue';
import { GhostCalendarHeading as GhostUnstyledCalendarHeading, } from '@ghostvue/vue';
const GhostCalendarHeadingComponent = defineComponent({
    name: 'GhostCalendarHeading',
    inheritAttrs: false,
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
        return () => h(GhostUnstyledCalendarHeading, { ...attrs, ref: inner, 'data-themed': '' }, slots);
    },
});
export const GhostCalendarHeading = GhostCalendarHeadingComponent;
