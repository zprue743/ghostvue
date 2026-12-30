import { computed, defineComponent, h, ref } from 'vue';
import { GhostToast as GhostUnstyledToast, } from '@ghostvue/vue';
function toneForType(type) {
    if (type === 'error')
        return 'danger';
    return type === 'success' || type === 'warning' ? type : 'neutral';
}
const GhostToastComponent = defineComponent({
    name: 'GhostToast',
    inheritAttrs: false,
    props: {
        toast: {
            type: Object,
            required: true,
        },
        variant: {
            type: String,
            default: 'surface',
        },
        tone: {
            type: String,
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
        const tone = computed(() => props.tone ?? toneForType(props.toast.type));
        return () => h(GhostUnstyledToast, {
            ...attrs,
            ref: inner,
            toast: props.toast,
            'data-themed': '',
            'data-variant': props.variant === 'surface' ? undefined : props.variant,
            'data-tone': tone.value === 'neutral' ? undefined : tone.value,
        }, slots);
    },
});
/**
 * Themed {@link GhostToast} wrapper. Adds `data-themed` plus `data-variant` and
 * `data-tone` visual hooks (defaults omitted, as on `GhostInlineAlert`).
 * Timers, pause reasons, Escape, and focus return all stay on the unstyled
 * root, so the themed stack has no behavior of its own.
 *
 * Enter motion lives in `ghost-toast.css` as a CSS animation, which plays once
 * when the root element is inserted. The viewport keys each root by toast id,
 * so `update()` and duplicate-id merges patch the same element and the
 * animation does not replay (spec T7).
 */
export const GhostToast = GhostToastComponent;
