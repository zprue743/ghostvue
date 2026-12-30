import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import GhostRadioGroupItem from './GhostRadioGroupItem.vue';
import { splitChoiceCardAttrs } from './choice-card-attrs';
import { ghostRadioGroupContextKey, } from './ghost-radio-group';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * A card-shaped member of GhostRadioGroup. The root is a native <label> around
 * the existing GhostRadioGroupItem, so a click anywhere on the card activates
 * the radio with no script, and registration, keyboard, restore and form reset
 * all stay with the item. The card only mirrors the group state onto its root
 * for styling.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), { disabled: false });
const slots = defineSlots();
const injected = inject(ghostRadioGroupContextKey, null);
if (!injected) {
    throw new Error('GhostRadioCard must be used inside GhostRadioGroup');
}
const context = injected;
const attrs = useAttrs();
const root = useTemplateRef('root');
const item = useTemplateRef('item');
const labelId = useGhostId('ghost-radio-card-label');
const descriptionId = useGhostId('ghost-radio-card-description');
// Same source as the item's own data-state, so the root and the input agree
// after every render, including a controlled refusal that restores the input.
const selected = computed(() => context.isSelected(props.value));
// Only the card's and the group's props. A <fieldset disabled> ancestor is
// matched in the theme with :has(> input:disabled) instead.
const disabled = computed(() => props.disabled || context.disabled.value);
// Slot presence is not reactive, so a computed would keep a stale
// aria-describedby when a conditional description slot is added or removed.
// The split runs during render instead, where slot changes always land.
function splitAttrs() {
    return splitChoiceCardAttrs(attrs, {
        label: labelId.value,
        description: slots.description ? descriptionId.value : undefined,
    });
}
function rootBindings(rootAttrs) {
    return {
        ...rootAttrs,
        class: ['ghost-radio-card', rootAttrs['class']],
        'data-part': 'root',
        'data-state': selected.value ? 'checked' : undefined,
        'data-disabled': disabled.value ? '' : undefined,
    };
}
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    get inputElement() {
        return item.value?.element ?? null;
    },
    focus(options) {
        item.value?.focus(options);
    },
    blur() {
        item.value?.blur();
    },
});
const __VLS_defaults = { disabled: false };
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ref: "root",
        ...(rootBindings(splitAttrs().root)),
    });
    const __VLS_0 = GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "item", ...(splitAttrs().input), value: (props.value), disabled: (props.disabled),
    }));
    const __VLS_2 = __VLS_1({
        ref: "item",
        ...(splitAttrs().input),
        value: (props.value),
        disabled: (props.disabled),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(labelId, {})),
        'data-part': "label",
    });
    const __VLS_6 = __VLS_asFunctionalSlot(slots['default']);
    __VLS_6({});
    if (slots.description) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(descriptionId, {})),
            'data-part': "description",
        });
        const __VLS_8 = __VLS_asFunctionalSlot(slots.description);
        __VLS_8({});
    }
    // @ts-ignore
    [labelId, descriptionId,];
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
