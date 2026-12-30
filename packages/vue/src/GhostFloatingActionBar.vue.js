import { computed, shallowRef, useId, useTemplateRef, watch } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { useConfigMessages } from './ghost-config-provider';
import { useFocusRecovery } from './use-focus-recovery';
import { useGhostPresence } from './use-ghost-presence';
import { useGhostToolbar } from './use-ghost-toolbar';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
import { useScrollEndReserve } from './use-scroll-end-reserve';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * The bar and its status element are two roots (docs/components/
 * floating-action-bar-spec.md): a live region has to be in the document before
 * its text arrives, so the status stays while the bar comes and goes. Its `top`
 * keeps it from adding to the height of the page: without one, an absolutely
 * positioned element stays below the last row, outside the scroll container.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    returnFocus: undefined,
    messages: () => ({}),
});
const __VLS_slots = defineSlots();
void __VLS_slots;
// With two roots Vue gives neither the consumer's `<style scoped>` id.
const scopeAttrs = useConsumerScopeAttrs();
const summaryId = useId();
const root = useTemplateRef('root');
const toolbar = useTemplateRef('toolbar');
const status = useTemplateRef('status');
/** The bar while it is open. During its exit it is already gone to the user. */
const openRoot = computed(() => (props.open ? (root.value ?? null) : null));
const { isPresent, dataState } = useGhostPresence({
    present: () => props.open,
    element: root,
});
const { rootProps: toolbarProps, focus } = useGhostToolbar({
    element: toolbar,
    label: () => props.label,
});
useScrollEndReserve(() => openRoot.value);
useFocusRecovery({
    region: () => openRoot.value,
    anchor: () => status.value,
    returnFocus: () => props.returnFocus?.(),
});
const configMessages = useConfigMessages('floatingActionBar', () => props.messages);
// Not on load, and once per opening: a new label or count is not a new bar.
const announcement = shallowRef('');
watch(() => props.open, (open) => {
    announcement.value = open
        ? (configMessages.value?.opened?.(props.label) ??
            `${props.label} available`)
        : '';
});
let __VLS_exposed;
defineExpose({
    get element() {
        return openRoot.value;
    },
    focus(options) {
        if (props.open)
            focus(options);
    },
});
const __VLS_defaults = {
    returnFocus: undefined,
    messages: () => ({}),
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isPresent, {});
    if (isPresent.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...({ ...__VLS_ctx.$attrs, ...__VLS_unwrap(scopeAttrs, {})() }),
            ...{ class: "ghost-floating-action-bar" },
            'data-part': "root",
            'data-state': (__VLS_unwrap(dataState, {})),
            inert: (!__VLS_ctx.open || undefined),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-floating-action-bar']} */ ;
        if (__VLS_ctx.$slots['summary']) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (__VLS_unwrap(summaryId, {})),
                'data-part': "summary",
            });
            const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots.summary);
            __VLS_1({});
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "toolbar",
            ...(__VLS_unwrap(toolbarProps, {})),
            'data-part': "toolbar",
            'aria-describedby': (__VLS_ctx.$slots['summary'] ? __VLS_unwrap(summaryId, {}) : undefined),
        });
        const __VLS_3 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_3({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ref: "status",
        ...{ class: "ghost-floating-action-bar-status" },
        'data-part': "status",
        role: "status",
        ...{ style: ([__VLS_unwrap(visuallyHiddenStyle, {}), { top: '0' }]) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-floating-action-bar-status']} */ ;
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [isPresent, $attrs, scopeAttrs, dataState, open, $slots, $slots, summaryId, summaryId, toolbarProps, visuallyHiddenStyle, announcement,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
