import { defineComponent, h, ref } from 'vue';
import { GhostCalendarYearSelect as GhostUnstyledCalendarYearSelect, } from '@ghostvue/vue';
const GhostCalendarYearSelectComponent = defineComponent({
    name: 'GhostCalendarYearSelect',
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
        return () => h(GhostUnstyledCalendarYearSelect, {
            ...attrs,
            ref: inner,
            'data-themed': '',
        });
    },
});
/**
 * Themed {@link GhostCalendarYearSelect}. The browser draws the arrow and the
 * list of a native select, so they follow the platform.
 */
export const GhostCalendarYearSelect = GhostCalendarYearSelectComponent;
