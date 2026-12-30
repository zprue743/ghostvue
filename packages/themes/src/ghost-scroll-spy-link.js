import { defineComponent, h, ref } from 'vue';
import { GhostScrollSpyLink as GhostUnstyledScrollSpyLink, } from '@ghostvue/vue';
const GhostScrollSpyLinkComponent = defineComponent({
    name: 'GhostScrollSpyLink',
    inheritAttrs: false,
    props: {
        target: { type: String, required: true },
        href: { type: String, default: '' },
        as: {
            type: [String, Object],
            default: 'a',
        },
        disabled: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledScrollSpyLink, {
            ...attrs,
            ref: inner,
            target: props.target,
            href: props.href,
            as: props.as,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostScrollSpyLink} wrapper. */
export const GhostScrollSpyLink = GhostScrollSpyLinkComponent;
