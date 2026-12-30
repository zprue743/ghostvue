import { defineComponent, h } from 'vue';
import { GhostDropdownMenuRadioGroup as GhostUnstyledDropdownMenuRadioGroup, } from '@ghostvue/vue';
const GhostDropdownMenuRadioGroupComponent = defineComponent({
    name: 'GhostDropdownMenuRadioGroup',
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
        return () => h(GhostUnstyledDropdownMenuRadioGroup, {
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
/** Themed {@link GhostDropdownMenuRadioGroup} wrapper. */
export const GhostDropdownMenuRadioGroup = GhostDropdownMenuRadioGroupComponent;
