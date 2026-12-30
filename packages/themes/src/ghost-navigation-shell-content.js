import { defineComponent, h, ref } from 'vue';
import { GhostNavigationShellContent as GhostUnstyledNavigationShellContent, } from '@ghostvue/vue';
const GhostNavigationShellContentComponent = defineComponent({
    name: 'GhostNavigationShellContent',
    inheritAttrs: false,
    props: {
        as: {
            type: [
                String,
                Object,
                Function,
            ],
            default: 'div',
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
        return () => h(GhostUnstyledNavigationShellContent, {
            ...attrs,
            ref: inner,
            as: props.as,
        }, slots);
    },
});
/** Themed {@link GhostNavigationShellContent} wrapper. */
export const GhostNavigationShellContent = GhostNavigationShellContentComponent;
