import { defineComponent, ref } from 'vue';
import { GhostPagination as GhostUnstyledPagination, } from '@ghostvue/vue';
import { useThemedScopeWrapper } from './themed-scope-wrapper';
const GhostPaginationComponent = defineComponent({
    name: 'GhostPagination',
    inheritAttrs: false,
    props: {
        modelValue: {
            type: Number,
            default: undefined,
        },
        defaultPage: { type: Number, default: 1 },
        pageCount: { type: Number, required: true },
        siblingCount: { type: Number, default: 1 },
        boundaryCount: { type: Number, default: 1 },
        showEdges: { type: Boolean, default: true },
        disabled: { type: Boolean, default: false },
        // Unset must reach the headless root, so a config provider can apply.
        messages: {
            type: Object,
            default: undefined,
        },
        ariaLabel: {
            type: String,
            default: undefined,
        },
        getPageLabel: {
            type: Function,
            default: undefined,
        },
        getPageHref: {
            type: Function,
            default: undefined,
        },
        previousLabel: {
            type: String,
            default: undefined,
        },
        nextLabel: {
            type: String,
            default: undefined,
        },
        firstLabel: {
            type: String,
            default: undefined,
        },
        lastLabel: {
            type: String,
            default: undefined,
        },
        ellipsisLabel: {
            type: String,
            default: undefined,
        },
        size: { type: String, default: 'md' },
    },
    emits: ['update:modelValue'],
    // Mirrors the headless slots, so themed templates infer the same slot props.
    slots: Object,
    setup(props, { emit, expose, slots }) {
        const themedScope = useThemedScopeWrapper('contents');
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
        return () => themedScope(GhostUnstyledPagination, {
            ref: inner,
            ...(props.modelValue === undefined
                ? {}
                : { modelValue: props.modelValue }),
            defaultPage: props.defaultPage,
            pageCount: props.pageCount,
            siblingCount: props.siblingCount,
            boundaryCount: props.boundaryCount,
            showEdges: props.showEdges,
            disabled: props.disabled,
            messages: props.messages,
            ariaLabel: props.ariaLabel,
            getPageLabel: props.getPageLabel,
            getPageHref: props.getPageHref,
            previousLabel: props.previousLabel,
            nextLabel: props.nextLabel,
            firstLabel: props.firstLabel,
            lastLabel: props.lastLabel,
            ellipsisLabel: props.ellipsisLabel,
            'data-size': props.size === 'md' ? undefined : props.size,
            'onUpdate:modelValue': (page) => {
                emit('update:modelValue', page);
            },
        }, slots);
    },
});
/**
 * Themed wrapper: visual props as `data-*`, instance-scoped CSS. Behavior stays
 * on the unstyled primitive; native attrs fall through.
 */
export const GhostPagination = GhostPaginationComponent;
