import { defineComponent, h, ref } from 'vue';
import { GhostScrollSpy as GhostUnstyledScrollSpy, } from '@ghostvue/vue';
const GhostScrollSpyComponent = defineComponent({
    name: 'GhostScrollSpy',
    inheritAttrs: false,
    props: {
        as: {
            type: [String, Object],
            default: 'nav',
        },
        label: { type: String, default: 'Page sections' },
        modelValue: {
            type: String,
            default: undefined,
        },
        defaultValue: {
            type: String,
            default: undefined,
        },
        orientation: {
            type: String,
            default: 'vertical',
        },
        container: {
            type: Object,
            default: undefined,
        },
        probeOffset: { type: Number, default: undefined },
        endThreshold: { type: Number, default: undefined },
        scrollBehavior: {
            type: String,
            default: 'smooth',
        },
        historyMode: {
            type: String,
            default: 'replace',
        },
        focusTarget: { type: Boolean, default: true },
        travelSettleMs: { type: Number, default: 180 },
        beforeFirst: {
            type: String,
            default: 'first',
        },
    },
    setup(props, { attrs, slots, expose }) {
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            get activeId() {
                return inner.value?.activeId;
            },
            scrollTo(targetId, options) {
                inner.value?.scrollTo(targetId, options);
            },
            measure() {
                inner.value?.measure();
            },
        });
        return () => h(GhostUnstyledScrollSpy, {
            ...attrs,
            ref: inner,
            as: props.as,
            label: props.label,
            orientation: props.orientation,
            scrollBehavior: props.scrollBehavior,
            historyMode: props.historyMode,
            focusTarget: props.focusTarget,
            travelSettleMs: props.travelSettleMs,
            beforeFirst: props.beforeFirst,
            ...(props.modelValue !== undefined
                ? { modelValue: props.modelValue }
                : {}),
            ...(props.defaultValue !== undefined
                ? { defaultValue: props.defaultValue }
                : {}),
            ...(props.container !== undefined
                ? { container: props.container }
                : {}),
            ...(props.probeOffset !== undefined
                ? { probeOffset: props.probeOffset }
                : {}),
            ...(props.endThreshold !== undefined
                ? { endThreshold: props.endThreshold }
                : {}),
            'data-themed': '',
        }, slots);
    },
});
/** Themed {@link GhostScrollSpy} root wrapper. */
export const GhostScrollSpy = GhostScrollSpyComponent;
export { GhostScrollSpyList } from './ghost-scroll-spy-list';
export { GhostScrollSpyItem } from './ghost-scroll-spy-item';
export { GhostScrollSpyLink } from './ghost-scroll-spy-link';
