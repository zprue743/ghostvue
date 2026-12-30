import { defineComponent, h } from 'vue';
import { GhostMenubarRadioGroup as GhostUnstyledMenubarRadioGroup, } from '@ghostvue/vue';
const GhostMenubarRadioGroupComponent = defineComponent({
    name: 'GhostMenubarRadioGroup',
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
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: {
            type: String,
            default: undefined,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
    },
    setup(props, { attrs, slots, emit }) {
        return () => h(GhostUnstyledMenubarRadioGroup, {
            ...attrs,
            as: props.as,
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            defaultValue: props.defaultValue,
            disabled: props.disabled,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        }, slots);
    },
});
/** Themed {@link GhostMenubarRadioGroup} wrapper. */
export const GhostMenubarRadioGroup = GhostMenubarRadioGroupComponent;
