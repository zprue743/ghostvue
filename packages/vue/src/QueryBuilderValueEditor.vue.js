import { computed, provide } from 'vue';
import GhostInput from './GhostInput.vue';
import QueryBuilderBooleanEditor from './QueryBuilderBooleanEditor.vue';
import QueryBuilderChoiceEditor from './QueryBuilderChoiceEditor.vue';
import QueryBuilderDateEditor from './QueryBuilderDateEditor.vue';
import QueryBuilderNumberEditor from './QueryBuilderNumberEditor.vue';
import QueryBuilderPeriodEditor from './QueryBuilderPeriodEditor.vue';
import { queryBuilderRuleEditorKey, queryEditorShowsValue, useQueryRuleEditor, } from './query-builder-context';
/*
 * Built-in value editor, passed to the `value` slot as `DefaultEditor` and
 * rendered when there is no slot. It takes no props: it reads the rule that
 * renders it through injection, so `<component :is="slot.DefaultEditor" />`
 * works unchanged inside the slot. It picks the editor for the field's type
 * (spec §Composition); the text editor lives here, the others in their own
 * private components.
 *
 * A retained value that the editor cannot show in its control (a restored
 * unparseable date, a string on a number field, a value kept across an
 * operator change) is printed next to it as `value-text` and added to the
 * control's description, so the user sees what the `value-invalid` issue
 * is about until their first edit replaces it.
 */
const { ctx, editor } = useQueryRuleEditor();
const value = computed(() => editor.rule.value.value);
const type = computed(() => editor.field.value?.type);
const storedText = computed(() => {
    const current = value.value;
    const fieldType = type.value;
    if (current === undefined || fieldType === undefined)
        return null;
    return queryEditorShowsValue(current, fieldType, editor.rule.value.operator)
        ? null
        : ctx.valueText(current, editor.field.value);
});
const controlProps = computed(() => {
    const base = editor.controlProps.value;
    if (storedText.value === null)
        return base;
    const describedBy = [base['aria-describedby'], editor.ids.value.valueStored]
        .filter((id) => id !== undefined)
        .join(' ');
    return { ...base, 'aria-describedby': describedBy };
});
provide(queryBuilderRuleEditorKey, { ...editor, controlProps });
/*
 * An empty input removes `value` rather than storing `""`, so a text rule
 * with nothing typed reports `value-required` and points to "is empty text"
 * (spec §Missing, empty, zero and false).
 */
function onText(next) {
    ctx.setValue(editor.rule.value.id, next === '' ? undefined : next);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(type, {});
    __VLS_withDotValue(controlProps, {});
    __VLS_withDotValue(value, {});
    __VLS_withDotValue(editor, {});
    __VLS_withDotValue(storedText, {});
    if (type.value === 'text') {
        const __VLS_0 = GhostInput;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(controlProps.value), invalid: (controlProps.value['aria-invalid'] === 'true'), modelValue: (typeof value.value === 'string' ? value.value : ''),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            ...(controlProps.value),
            invalid: (controlProps.value['aria-invalid'] === 'true'),
            modelValue: (typeof value.value === 'string' ? value.value : ''),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (onText),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
    }
    else if (type.value === 'choice') {
        const __VLS_7 = QueryBuilderChoiceEditor;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
    }
    else if (type.value === 'boolean') {
        const __VLS_12 = QueryBuilderBooleanEditor;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    }
    else if (type.value === 'number') {
        const __VLS_17 = QueryBuilderNumberEditor;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        }));
        const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    }
    else if (type.value === 'date' && editor.value.rule.value.operator === 'during') {
        const __VLS_22 = QueryBuilderPeriodEditor;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        }));
        const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    }
    else if (type.value === 'date') {
        const __VLS_27 = QueryBuilderDateEditor;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        }));
        const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    }
    if (storedText.value !== null) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (editor.value.ids.value.valueStored),
            'data-part': "value-text",
        });
        (storedText.value);
    }
    // @ts-ignore
    [type, type, type, type, type, type, controlProps, controlProps, value, value, editor, editor, storedText, storedText,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
