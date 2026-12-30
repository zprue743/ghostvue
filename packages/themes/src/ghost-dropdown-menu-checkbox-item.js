import { defineComponent, h, ref } from 'vue';
import { GhostDropdownMenuCheckboxItem as GhostUnstyledDropdownMenuCheckboxItem, } from '@ghostvue/vue';
const GhostDropdownMenuCheckboxItemComponent = defineComponent({
    name: 'GhostDropdownMenuCheckboxItem',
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
        checked: {
            type: Boolean,
            default: undefined,
        },
        /** Same state as `checked`, for plain `v-model`. `checked` wins when both are set. */
        modelValue: {
            type: Boolean,
            default: undefined,
        },
        defaultChecked: {
            type: Boolean,
            default: false,
        },
        disabled: {
            type: Boolean,
            default: false,
        },
    },
    emits: {
        'update:checked': (checked) => typeof checked === 'boolean',
        'update:modelValue': (checked) => typeof checked === 'boolean',
    },
    setup(props, { attrs, slots, emit, expose }) {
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
        return () => h(GhostUnstyledDropdownMenuCheckboxItem, {
            ...attrs,
            ref: inner,
            as: props.as,
            checked: props.checked,
            modelValue: props.modelValue,
            defaultChecked: props.defaultChecked,
            disabled: props.disabled,
            'onUpdate:checked': (next) => {
                emit('update:checked', next);
            },
            'onUpdate:modelValue': (next) => {
                emit('update:modelValue', next);
            },
        }, slots);
    },
});
/** Themed {@link GhostDropdownMenuCheckboxItem} wrapper. */
export const GhostDropdownMenuCheckboxItem = GhostDropdownMenuCheckboxItemComponent;
