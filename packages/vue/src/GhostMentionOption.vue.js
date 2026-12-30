import { computed, inject, onBeforeUnmount, onMounted, useTemplateRef, } from 'vue';
import { ghostMentionContextKey, } from './ghost-mention';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), { insertText: undefined, disabled: false });
const __VLS_slots = defineSlots();
void __VLS_slots;
const injected = inject(ghostMentionContextKey);
if (!injected) {
    throw new Error('GhostMentionOption must be used inside GhostMention');
}
const context = injected;
const host = useTemplateRef('host');
const optionId = useGhostId('ghost-mention-option');
const option = {
    // The element's own id, because an `id` attribute replaces the default.
    id: () => host.value?.id ?? optionId.value,
    value: () => props.value,
    text: () => props.textValue,
    insertText: () => props.insertText,
    disabled: () => props.disabled,
    element: () => host.value,
};
const isHighlighted = computed(() => context.highlighted.value === option);
onMounted(() => {
    context.options.add(option);
});
onBeforeUnmount(() => {
    context.options.delete(option);
});
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
});
const __VLS_defaults = { insertText: undefined, disabled: false };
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
    __VLS_withDotValue(context, {});
    __VLS_withDotValue(isHighlighted, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (context.value.choose(__VLS_unwrap(option, {})));
                // @ts-ignore
                [context, option,];
            } },
        ...{ onPointermove: (...[$event]) => {
                void $event;
                return (context.value.highlight(__VLS_unwrap(option, {})));
                // @ts-ignore
                [context, option,];
            } },
        id: (__VLS_unwrap(optionId, {})),
        ref: "host",
        ...{ class: "ghost-mention-option" },
        role: "option",
        'aria-selected': (isHighlighted.value),
        'aria-disabled': (__VLS_ctx.disabled || undefined),
        'data-part': "option",
        'data-highlighted': (isHighlighted.value ? '' : undefined),
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-mention-option']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        highlighted: (isHighlighted.value),
    });
    (__VLS_ctx.textValue);
    // @ts-ignore
    [optionId, isHighlighted, isHighlighted, isHighlighted, disabled, disabled, textValue,];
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
