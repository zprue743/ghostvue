import { defineComponent, h, ref } from 'vue';
import { GhostMentionInput as GhostUnstyledMentionInput, } from '@ghostvue/vue';
import { GhostTextarea } from './ghost-textarea';
const GhostMentionInputComponent = defineComponent({
    name: 'GhostMentionInput',
    inheritAttrs: false,
    props: {
        as: {
            type: [Object, Function],
            default: undefined,
        },
    },
    setup(props, { attrs, expose }) {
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
        return () => h(GhostUnstyledMentionInput, {
            ...attrs,
            ref: inner,
            as: props.as ?? GhostTextarea,
        });
    },
});
/**
 * Themed {@link GhostMentionInput}: the field is the themed GhostTextarea when
 * `as` is omitted. The construct signature types the attributes of the `as`
 * target, as `GhostThemedPolymorphicComponent` does for element targets.
 */
export const GhostMentionInput = GhostMentionInputComponent;
