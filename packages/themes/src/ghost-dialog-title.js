import { defineComponent, h, ref } from 'vue';
import { GhostDialogTitle as GhostUnstyledDialogTitle, } from '@ghostvue/vue';
const GhostDialogTitleComponent = defineComponent({
    name: 'GhostDialogTitle',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'h2',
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
        return () => h(GhostUnstyledDialogTitle, {
            ...attrs,
            class: ['ghost-dialog-title', attrs.class],
            ref: inner,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostDialogTitle} wrapper. */
export const GhostDialogTitle = GhostDialogTitleComponent;
