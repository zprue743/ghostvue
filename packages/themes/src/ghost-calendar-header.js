import { defineComponent, h, ref } from 'vue';
import { GhostCalendarHeader as GhostUnstyledCalendarHeader, } from '@ghostvue/vue';
const GhostCalendarHeaderComponent = defineComponent({
    name: 'GhostCalendarHeader',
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
        return () => h(GhostUnstyledCalendarHeader, { ...attrs, ref: inner, 'data-themed': '' }, slots);
    },
});
export const GhostCalendarHeader = GhostCalendarHeaderComponent;
