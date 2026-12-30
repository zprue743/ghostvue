import { defineComponent, h, ref } from 'vue';
import { GhostDatePickerContent as GhostUnstyledDatePickerContent, } from '@ghostvue/vue';
import { GhostDatePickerCalendar } from './ghost-date-picker-calendar';
const GhostDatePickerContentComponent = defineComponent({
    name: 'GhostDatePickerContent',
    inheritAttrs: false,
    props: {
        placement: {
            type: String,
            default: 'bottom-start',
        },
        offset: {
            type: [Number, Object, Boolean],
            default: 4,
        },
        flip: {
            type: [Boolean, Object],
            default: true,
        },
        shift: {
            type: [Boolean, Object],
            default: true,
        },
        strategy: {
            type: String,
            default: 'absolute',
        },
        portal: { type: Boolean, default: true },
        portalTo: {
            // Unset must reach the headless part, so a config provider can apply.
            type: [String, Object, null],
            default: undefined,
        },
        // Unset must reach the headless part, so the root's `messages` can apply.
        closeLabel: {
            type: String,
            default: undefined,
        },
        endDateInstruction: {
            type: String,
            default: undefined,
        },
    },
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
        return () => h(GhostUnstyledDatePickerContent, { ...attrs, ...props, ref: inner, 'data-themed': '' }, {
            default: () => h('div', { class: 'ghost-themed-scope' }, slots['default']?.() ?? [h(GhostDatePickerCalendar)]),
        });
    },
});
/**
 * Themed {@link GhostDatePickerContent}. Sets `data-themed` for the elevated
 * surface and wraps the slot in a `display: contents` `.ghost-themed-scope`
 * so the portaled calendar parts pick up the calendar recipe.
 */
export const GhostDatePickerContent = GhostDatePickerContentComponent;
