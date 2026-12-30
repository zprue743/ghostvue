import { defineComponent, h, ref } from 'vue';
import { GhostCalendarMonthSelect as GhostUnstyledCalendarMonthSelect, } from '@ghostvue/vue';
const GhostCalendarMonthSelectComponent = defineComponent({
    name: 'GhostCalendarMonthSelect',
    inheritAttrs: false,
    setup(_props, { attrs, expose }) {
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
        return () => h(GhostUnstyledCalendarMonthSelect, {
            ...attrs,
            ref: inner,
            'data-themed': '',
        });
    },
});
/**
 * Themed {@link GhostCalendarMonthSelect}. The browser draws the arrow and the
 * list of a native select, so they follow the platform.
 */
export const GhostCalendarMonthSelect = GhostCalendarMonthSelectComponent;
