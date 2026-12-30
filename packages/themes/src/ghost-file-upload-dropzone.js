import { defineComponent, h, ref } from 'vue';
import { GhostFileUploadDropzone as GhostUnstyledFileUploadDropzone, } from '@ghostvue/vue';
const GhostFileUploadDropzoneComponent = defineComponent({
    name: 'GhostFileUploadDropzone',
    inheritAttrs: false,
    props: {
        clickToOpen: { type: Boolean, default: true },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
        });
        return () => h(GhostUnstyledFileUploadDropzone, {
            ...attrs,
            ref: inner,
            clickToOpen: props.clickToOpen,
            'data-themed': '',
        }, slots);
    },
});
/**
 * Themed {@link GhostFileUploadDropzone} wrapper. Drag, drop, and click
 * handling stay on the unstyled part; the wrapper only adds `data-themed`.
 */
export const GhostFileUploadDropzone = GhostFileUploadDropzoneComponent;
