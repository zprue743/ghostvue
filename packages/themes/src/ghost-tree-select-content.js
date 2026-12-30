import { defineComponent, h, ref } from 'vue';
import { GhostTreeSelectContent as GhostUnstyledTreeSelectContent, } from '@ghostvue/vue';
const GhostTreeSelectContentComponent = defineComponent({
    name: 'GhostTreeSelectContent',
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
    setup(props, { attrs, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledTreeSelectContent, {
            ...attrs,
            ...props,
            ref: inner,
            // Turns on the recipes of the search field and the tree inside.
            class: ['ghost-themed-scope', attrs.class],
            'data-themed': '',
        });
    },
});
/** Themed popover with the search field and the tree of GhostTreeSelect. */
export const GhostTreeSelectContent = GhostTreeSelectContentComponent;
