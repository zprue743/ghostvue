import { defineComponent, h } from 'vue';
import { GhostTabs as GhostUnstyledTabs, } from '@ghostvue/vue';
const GhostTabsComponent = defineComponent({
    name: 'GhostTabs',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: {
            type: String,
            default: undefined,
        },
        activationMode: {
            type: String,
            default: 'automatic',
        },
        orientation: {
            type: String,
            default: 'horizontal',
        },
        dir: {
            type: String,
            default: undefined,
        },
    },
    emits: {
        'update:modelValue': (value) => typeof value === 'string',
    },
    setup(props, { attrs, emit, slots }) {
        return () => h(GhostUnstyledTabs, {
            // Forwarded so the unstyled root reports GHOST122 for attributes it
            // cannot place; this wrapper renders no element either.
            ...attrs,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            activationMode: props.activationMode,
            orientation: props.orientation,
            dir: props.dir,
            'onUpdate:modelValue': (value) => {
                emit('update:modelValue', value);
            },
        }, slots);
    },
});
/** Themed {@link GhostTabs} root wrapper. */
export const GhostTabs = GhostTabsComponent;
