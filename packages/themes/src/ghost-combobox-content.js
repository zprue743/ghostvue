import { defineComponent, h, ref } from 'vue';
import { GhostComboboxContent as GhostUnstyledComboboxContent, } from '@ghostvue/vue';
const GhostComboboxContentComponent = defineComponent({
    name: 'GhostComboboxContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'div',
        },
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
        return () => h(GhostUnstyledComboboxContent, {
            ...attrs,
            ref: inner,
            ...props,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostComboboxContent} wrapper. */
export const GhostComboboxContent = GhostComboboxContentComponent;
