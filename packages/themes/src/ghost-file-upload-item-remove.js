import { defineComponent, h, ref } from 'vue';
import { GhostFileUploadItemRemove as GhostUnstyledFileUploadItemRemove, } from '@ghostvue/vue';
const GhostFileUploadItemRemoveComponent = defineComponent({
    name: 'GhostFileUploadItemRemove',
    inheritAttrs: false,
    setup(_props, { attrs, slots, expose }) {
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
        return () => h(GhostUnstyledFileUploadItemRemove, {
            ...attrs,
            ref: inner,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostFileUploadItemRemove} wrapper. Wrapped (not styled from
 * the item) so the focus ring and target size apply wherever the consumer
 * places the button inside an item.
 */
export const GhostFileUploadItemRemove = GhostFileUploadItemRemoveComponent;
