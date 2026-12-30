import { defineComponent, h, ref } from 'vue';
import { GhostDialogClose as GhostUnstyledDialogClose, } from '@ghostvue/vue';
const GhostDialogCloseComponent = defineComponent({
    name: 'GhostDialogClose',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'button',
        },
        disabled: {
            type: Boolean,
            default: false,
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
        return () => h(GhostUnstyledDialogClose, {
            ...attrs,
            ref: inner,
            as: props.as,
            disabled: props.disabled,
        }, slots);
    },
});
/**
 * Themed {@link GhostDialogClose} wrapper. It has no themed look of its own:
 * render it `as` `GhostButton` for a themed button.
 */
export const GhostDialogClose = GhostDialogCloseComponent;
