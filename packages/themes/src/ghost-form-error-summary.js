import { defineComponent, getCurrentInstance, ref, } from 'vue';
import { GhostFormErrorSummary as GhostUnstyledFormErrorSummary, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostFormErrorSummaryComponent = defineComponent({
    name: 'GhostFormErrorSummary',
    inheritAttrs: false,
    props: {
        headingLevel: {
            type: Number,
            default: 2,
        },
        focusOnSubmit: { type: Boolean, default: true },
        messages: {
            type: Object,
            default: undefined,
        },
    },
    emits: {
        select: (payload) => typeof payload === 'object',
    },
    slots: Object,
    setup(props, { emit, expose, slots }) {
        const themedScope = useThemedScopeWrapper('contents');
        const instance = getCurrentInstance();
        const inner = ref(null);
        expose({
            get element() {
                return inner.value?.element ?? null;
            },
            focus(options) {
                inner.value?.focus(options);
            },
            focusItem(path) {
                return inner.value?.focusItem(path) ?? false;
            },
        });
        return () => themedScope(GhostUnstyledFormErrorSummary, {
            ref: inner,
            headingLevel: props.headingLevel,
            focusOnSubmit: props.focusOnSubmit,
            messages: props.messages,
            // The headless summary renders buttons only when someone listens.
            ...(instance?.vnode.props?.['onSelect']
                ? {
                    onSelect: (payload) => {
                        emit('select', payload);
                    },
                }
                : {}),
        }, slots);
    },
});
/** Themed wrapper: a danger box with the list of links. */
export const GhostFormErrorSummary = GhostFormErrorSummaryComponent;
