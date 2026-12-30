import { defineComponent, h, ref } from 'vue';
import { GhostMentionContent as GhostUnstyledMentionContent, } from '@ghostvue/vue';
const GhostMentionContentComponent = defineComponent({
    name: 'GhostMentionContent',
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
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledMentionContent, { ...attrs, ref: inner, ...props, 'data-themed': '' }, slots);
    },
});
/** Themed {@link GhostMentionContent} wrapper. */
export const GhostMentionContent = GhostMentionContentComponent;
