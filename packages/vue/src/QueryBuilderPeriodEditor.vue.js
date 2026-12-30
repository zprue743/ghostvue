import { computed } from 'vue';
import GhostSelect from './GhostSelect.vue';
import GhostSelectContent from './GhostSelectContent.vue';
import GhostSelectOption from './GhostSelectOption.vue';
import GhostSelectTrigger from './GhostSelectTrigger.vue';
import GhostSelectValue from './GhostSelectValue.vue';
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context';
import { isQueryPeriod } from '@ghostvue/core/query';
/*
 * Value editor of the date operator `during` (spec §Relative dates): a
 * GhostSelect of the field's periods. A saved period that the field no longer
 * offers is valid, so it stays an ordinary option while it is selected.
 *
 * The option texts come from `messages.value`, so the select, the names of
 * Remove buttons and read-only text always agree. The trigger carries the
 * `ghost-select-trigger` recipe class for the reason given in
 * QueryBuilderChoiceEditor.vue.
 */
const { ctx, editor } = useQueryRuleEditor();
const selected = computed(() => {
    const value = editor.rule.value.value;
    return isQueryPeriod(value) ? value : undefined;
});
/** Seeded rather than controlled (see useQueryEditorSeed). */
const seed = useQueryEditorSeed(() => selected.value);
const periods = computed(() => {
    const id = editor.rule.value.field;
    const offered = id === null ? [] : (ctx.schema.value.byId.get(id)?.periods ?? []);
    return selected.value === undefined || offered.includes(selected.value)
        ? offered
        : [selected.value, ...offered];
});
function onSelect(value) {
    if (!isQueryPeriod(value))
        return;
    seed.propose(value);
    ctx.setValue(editor.rule.value.id, value);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(seed, {});
    __VLS_withDotValue(editor, {});
    __VLS_withDotValue(ctx, {});
    const __VLS_0 = GhostSelect || GhostSelect;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, key: (seed.value.key.value), defaultValue: (seed.value.seed.value), disabled: (editor.value.controlProps.value.disabled), invalid: (editor.value.controlProps.value['aria-invalid'] === 'true'),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        key: (seed.value.key.value),
        defaultValue: (seed.value.seed.value),
        disabled: (editor.value.controlProps.value.disabled),
        invalid: (editor.value.controlProps.value['aria-invalid'] === 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (onSelect),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_8 = GhostSelectTrigger || GhostSelectTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        id: (editor.value.controlProps.value.id), ...{ class: "ghost-select-trigger" }, 'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
    }));
    const __VLS_10 = __VLS_9({
        id: (editor.value.controlProps.value.id),
        ...{ class: "ghost-select-trigger" },
        'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
        'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    const __VLS_14 = GhostSelectValue;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    // @ts-ignore
    [seed, seed, editor, editor, editor, editor, editor,];
    const __VLS_19 = GhostSelectContent || GhostSelectContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "ghost-query-builder-listbox" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "ghost-query-builder-listbox" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['ghost-query-builder-listbox']} */ ;
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(periods, {})));
    for (const [period] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
        const __VLS_26 = GhostSelectOption || GhostSelectOption;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            key: (period), value: (period),
        }));
        const __VLS_28 = __VLS_27({
            key: (period),
            value: (period),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        (ctx.value.valueText(period, editor.value.field.value));
        // @ts-ignore
        [editor, periods, ctx,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
