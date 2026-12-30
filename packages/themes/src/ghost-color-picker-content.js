import { defineComponent, h, ref } from 'vue';
import { GhostColorPickerContent as GhostUnstyledColorPickerContent, } from '@ghostvue/vue';
const GhostColorPickerContentComponent = defineComponent({
    name: 'GhostColorPickerContent',
    inheritAttrs: false,
    props: {
        placement: {
            type: String,
            default: 'bottom',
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
        });
        return () => h(GhostUnstyledColorPickerContent, { ...attrs, ...props, ref: inner, 'data-themed': '' }, slots);
    },
});
/** Themed popover around GhostColorPickerPanel. It looks like GhostPopoverContent. */
export const GhostColorPickerContent = GhostColorPickerContentComponent;
