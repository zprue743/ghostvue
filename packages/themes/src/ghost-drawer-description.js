import { defineComponent, h, ref } from 'vue';
import { GhostDrawerDescription as GhostUnstyledDrawerDescription, } from '@ghostvue/vue';
const GhostDrawerDescriptionComponent = defineComponent({
    name: 'GhostDrawerDescription',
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
        return () => h(GhostUnstyledDrawerDescription, {
            ...attrs,
            ref: inner,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDrawerDescription} wrapper. */
export const GhostDrawerDescription = GhostDrawerDescriptionComponent;
