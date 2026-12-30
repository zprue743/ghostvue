import { computed } from 'vue';
import GhostRadioGroup from './GhostRadioGroup.vue';
import GhostRadioGroupItem from './GhostRadioGroupItem.vue';
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context';
/*
 * Yes/no value editor (spec §Composition): a GhostRadioGroup with Yes and No,
 * so arrow keys select (GhostRadioGroup contract). It has no selection until
 * the user picks one, and "No" stores `false`, an ordinary value (spec
 * §Missing, empty, zero and false). The option text comes from
 * `messages.value`, the same formatter that prints a stored yes/no value.
 *
 * The radio group is seeded rather than controlled (see
 * useQueryEditorSeed). The group itself carries the control id: a failed
 * Apply focuses its checked radio, else its first radio. The radios take
 * ids derived from the rule, so focus returns to the same radio when the
 * group remounts (a native form reset, a reseed).
 */
const { ctx, editor } = useQueryRuleEditor();
const selected = useQueryEditorSeed(() => {
    const value = editor.rule.value.value;
    return typeof value === 'boolean' ? String(value) : undefined;
});
const yes = computed(() => ctx.valueText(true, editor.field.value));
const no = computed(() => ctx.valueText(false, editor.field.value));
function onChange(value) {
    selected.propose(value);
    ctx.setValue(editor.rule.value.id, value === 'true');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(editor, {});
    __VLS_withDotValue(selected, {});
    const __VLS_0 = GhostRadioGroup || GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, id: (editor.value.controlProps.value.id), key: (selected.value.key.value), as: "div", orientation: "horizontal", name: (`${editor.value.controlProps.value.id}-input`), defaultValue: (selected.value.seed.value), disabled: (editor.value.controlProps.value.disabled), invalid: (editor.value.controlProps.value['aria-invalid'] === 'true'), 'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']), 'aria-invalid': (editor.value.controlProps.value['aria-invalid']),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        id: (editor.value.controlProps.value.id),
        key: (selected.value.key.value),
        as: "div",
        orientation: "horizontal",
        name: (`${editor.value.controlProps.value.id}-input`),
        defaultValue: (selected.value.seed.value),
        disabled: (editor.value.controlProps.value.disabled),
        invalid: (editor.value.controlProps.value['aria-invalid'] === 'true'),
        'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
        'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
        'aria-invalid': (editor.value.controlProps.value['aria-invalid']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (onChange),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    const __VLS_8 = GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        id: (`${editor.value.controlProps.value.id}-yes`), value: "true",
    }));
    const __VLS_10 = __VLS_9({
        id: (`${editor.value.controlProps.value.id}-yes`),
        value: "true",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    (__VLS_unwrap(yes, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    const __VLS_13 = GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        id: (`${editor.value.controlProps.value.id}-no`), value: "false",
    }));
    const __VLS_15 = __VLS_14({
        id: (`${editor.value.controlProps.value.id}-no`),
        value: "false",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    (__VLS_unwrap(no, {}));
    // @ts-ignore
    [editor, editor, editor, editor, editor, editor, editor, editor, editor, selected, selected, yes, no,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
