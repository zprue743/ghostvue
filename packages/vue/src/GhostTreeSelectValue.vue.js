import { inject, useTemplateRef } from 'vue';
import { ghostTreeSelectContextKey, } from './ghost-tree-select';
import { treeSelectPath } from './tree-select-view';
const { defineProps, defineExpose, } = {};
const __VLS_props = defineProps();
const injected = inject(ghostTreeSelectContextKey);
if (!injected) {
    throw new Error('GhostTreeSelectValue must be used inside GhostTreeSelect');
}
const { value, chosen, chosenLabel, slots, placeholder: emptyText } = injected;
const element = useTemplateRef('element');
/** Renders the `value` slot of the root, or the label. */
const Choice = () => value.value === undefined
    ? emptyText.value
    : (slots().value?.({
        item: chosen.value?.item,
        value: value.value,
        path: treeSelectPath(chosen.value),
    }) ?? chosenLabel.value);
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
});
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
    __VLS_withDotValue(value, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ref: "element",
        ...{ class: "ghost-tree-select-value" },
        'data-part': "value",
        'data-state': (value.value === undefined ? undefined : 'checked'),
        'data-placeholder': (value.value === undefined ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-tree-select-value']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof Choice} */
    Choice;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [value, value,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
export default {};
