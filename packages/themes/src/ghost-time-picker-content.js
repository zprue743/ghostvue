import { defineComponent, h, ref } from 'vue';
import { GhostTimePickerContent as GhostUnstyledTimePickerContent, } from '@ghostvue/vue';
const GhostTimePickerContentComponent = defineComponent({
    name: 'GhostTimePickerContent',
    inheritAttrs: false,
    props: {
        placement: {
            type: String,
            default: 'bottom-start',
        },
        offset: {
            type: [Number, Object, Boolean],
            default: undefined,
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
    },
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
        return () => h(GhostUnstyledTimePickerContent, { ...attrs, ref: inner, ...props, 'data-themed': '' }, slots);
    },
});
/** Themed {@link GhostTimePickerContent}: list recipe via `data-themed`. */
export const GhostTimePickerContent = GhostTimePickerContentComponent;
