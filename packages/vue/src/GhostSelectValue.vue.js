import { computed, inject } from 'vue';
import { ghostSelectContextKey, } from './ghost-select';
import { trackReactiveReads } from './track-reactive-reads';
const { defineProps, defineSlots, } = {};
const __VLS_props = defineProps();
const injected = inject(ghostSelectContextKey);
if (!injected) {
    throw new Error('GhostSelectValue must be used inside GhostSelect');
}
const context = injected;
const __VLS_slots = defineSlots();
void __VLS_slots;
const slotProps = computed(() => {
    trackReactiveReads(context.optionOrder, context.labelVersion);
    const values = context.selectedValues.value;
    const labels = values.map((value) => context.getOptionText(value) ?? value);
    return { values, labels };
});
const displayText = computed(() => {
    const { labels } = slotProps.value;
    if (labels.length === 0) {
        return context.placeholder.value;
    }
    const separator = context.messages.value?.listSeparator ?? ', ';
    return labels.join(separator);
});
const hasSelection = computed(() => context.selectedValues.value.length > 0);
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
    __VLS_withDotValue(hasSelection, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'data-part': "value",
        'data-state': (hasSelection.value ? 'checked' : undefined),
    });
    if (hasSelection.value) {
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            ...(__VLS_unwrap(slotProps, {})),
        });
        (__VLS_unwrap(displayText, {}));
    }
    else {
        const __VLS_3 = __VLS_asFunctionalSlot(__VLS_slots.placeholder);
        __VLS_3({});
        (__VLS_unwrap(displayText, {}));
    }
    // @ts-ignore
    [hasSelection, hasSelection, slotProps, displayText, displayText,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
});
const __VLS_export = {};
export default {};
