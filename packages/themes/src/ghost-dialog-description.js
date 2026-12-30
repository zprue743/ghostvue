import { defineComponent, h, ref } from 'vue';
import { GhostDialogDescription as GhostUnstyledDialogDescription, } from '@ghostvue/vue';
const GhostDialogDescriptionComponent = defineComponent({
    name: 'GhostDialogDescription',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            default: 'p',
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
        return () => h(GhostUnstyledDialogDescription, {
            ...attrs,
            class: ['ghost-dialog-description', attrs.class],
            ref: inner,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDialogDescription} wrapper. */
export const GhostDialogDescription = GhostDialogDescriptionComponent;
