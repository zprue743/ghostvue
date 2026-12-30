import { defineComponent, h, ref } from 'vue';
import { GhostFileUploadTrigger as GhostUnstyledFileUploadTrigger, } from '@ghostvue/vue';
const GhostFileUploadTriggerComponent = defineComponent({
    name: 'GhostFileUploadTrigger',
    inheritAttrs: false,
    props: {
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
        return () => h(GhostUnstyledFileUploadTrigger, {
            ...attrs,
            ref: inner,
            disabled: props.disabled,
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostFileUploadTrigger} wrapper. */
export const GhostFileUploadTrigger = GhostFileUploadTriggerComponent;
