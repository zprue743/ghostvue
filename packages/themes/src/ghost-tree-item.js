import { defineComponent, h, ref } from 'vue';
import { GhostTreeItem as GhostUnstyledTreeItem, } from '@ghostvue/vue';
const GhostTreeItemComponent = defineComponent({
    name: 'GhostTreeItem',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object, Function],
            default: 'li',
        },
        value: { type: String, required: true },
        disabled: { type: Boolean, default: false },
        textValue: {
            type: String,
            default: undefined,
        },
        indeterminate: { type: Boolean, default: false },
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
        return () => h(GhostUnstyledTreeItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            value: props.value,
            disabled: props.disabled,
            textValue: props.textValue,
            indeterminate: props.indeterminate,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostTreeItem} wrapper. */
export const GhostTreeItem = GhostTreeItemComponent;
