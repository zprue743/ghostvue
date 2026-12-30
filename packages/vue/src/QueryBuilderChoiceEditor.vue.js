import { computed } from 'vue';
import GhostSelect from './GhostSelect.vue';
import GhostSelectContent from './GhostSelectContent.vue';
import GhostSelectOption from './GhostSelectOption.vue';
import GhostSelectTrigger from './GhostSelectTrigger.vue';
import GhostSelectValue from './GhostSelectValue.vue';
import { useQueryEditorSeed, useQueryRuleEditor } from './query-builder-context';
import { isQueryListOperator } from '@ghostvue/core/query';
/*
 * Choice value editor (spec §Composition): a GhostSelect for `is` and
 * `isNot`, and a GhostSelect with `multiple` for the operators that take a
 * list of options (`isAnyOf`, `isNoneOf` and the three `includes` operators).
 * `multiple` is read once at setup, so the select is keyed by mode and an
 * operator change between the two remounts only the select.
 *
 * Only active options are offered (spec §Field schema: a retired option is
 * kept for saved filters but not offered for new values). A stored value
 * that is not an active option (retired, or unknown to the schema) still
 * renders as an option while it is selected, so the trigger shows its label
 * next to the `option-retired` or `value-invalid` issue. In single mode it is
 * disabled, so it cannot be picked again; in multiple mode it stays enabled
 * so the user can deselect it, and it disappears once deselected. With
 * `partialOptions`, a value that is not in the schema is valid, so it is an
 * ordinary option while it is selected.
 *
 * A value of the wrong shape for the operator (an array for `is`, after an
 * operator change) is kept in the draft and reports `value-invalid` on
 * Apply (spec §Draft); the select shows no selection until the user picks.
 *
 * Both triggers carry the standalone `ghost-select-trigger` recipe class, as
 * the Field and Operator triggers do (see QueryBuilderRule.vue).
 */
const { ctx, editor } = useQueryRuleEditor();
const many = computed(() => isQueryListOperator(editor.rule.value.operator));
const options = computed(() => {
    const field = editor.field.value;
    return field?.type === 'choice' ? field.options : [];
});
const partial = computed(() => {
    const field = editor.field.value;
    return field?.type === 'choice' && field.partialOptions === true;
});
const singleValue = computed(() => {
    const value = editor.rule.value.value;
    return typeof value === 'string' ? value : undefined;
});
/** The single select is seeded rather than controlled (see useQueryEditorSeed). */
const single = useQueryEditorSeed(() => singleValue.value);
const list = computed(() => {
    const value = editor.rule.value.value;
    return Array.isArray(value)
        ? value.filter((item) => typeof item === 'string')
        : [];
});
const active = computed(() => options.value.filter((option) => !option.retired));
/** Selected values that are not active options, with their best label. */
const unavailable = computed(() => {
    const selected = many.value
        ? list.value
        : singleValue.value === undefined
            ? []
            : [singleValue.value];
    return [...new Set(selected)]
        .filter((value) => !active.value.some((option) => option.value === value))
        .map((value) => {
        const option = options.value.find((entry) => entry.value === value);
        return {
            value,
            label: option?.label ?? value,
            disabled: !partial.value || option !== undefined,
        };
    });
});
const invalid = computed(() => editor.controlProps.value['aria-invalid'] === 'true');
function onSingle(value) {
    if (value === undefined)
        return;
    single.propose(value);
    ctx.setValue(editor.rule.value.id, value);
}
/** An empty list stays `[]`, which reports `value-required` (spec §Draft). */
function onMany(value) {
    ctx.setValue(editor.rule.value.id, value);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(many, {});
    __VLS_withDotValue(editor, {});
    __VLS_withDotValue(single, {});
    if (many.value) {
        const __VLS_0 = GhostSelect || GhostSelect;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, key: "many", multiple: true, modelValue: (__VLS_unwrap(list, {})), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            key: "many",
            multiple: true,
            modelValue: (__VLS_unwrap(list, {})),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (onMany),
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
        [many, list, editor, editor, editor, editor, invalid,];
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
        const __VLS_25 = __VLS_tryAsConstant((__VLS_unwrap(unavailable, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            const __VLS_26 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                key: (`stored:${option.value}`), value: (option.value),
            }));
            const __VLS_28 = __VLS_27({
                key: (`stored:${option.value}`),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            (option.label);
            // @ts-ignore
            [unavailable,];
            // @ts-ignore
            [];
        }
        const __VLS_32 = __VLS_tryAsConstant((__VLS_unwrap(active, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_32))) {
            const __VLS_33 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_35 = __VLS_34({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_34));
            var __VLS_36;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
            (option.label);
            // @ts-ignore
            [active,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    else {
        const __VLS_39 = GhostSelect || GhostSelect;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, key: (`single:${String(single.value.key.value)}`), defaultValue: (single.value.seed.value), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_41 = __VLS_40({
            ...{ 'onUpdate:modelValue': {} },
            key: (`single:${String(single.value.key.value)}`),
            defaultValue: (single.value.seed.value),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        const __VLS_45 = {
            /** @type {typeof __VLS_44.'update:modelValue'} */
            'onUpdate:modelValue': (onSingle),
        };
        void __VLS_45;
        var __VLS_42;
        var __VLS_43;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
        const __VLS_47 = GhostSelectTrigger || GhostSelectTrigger;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            id: (editor.value.controlProps.value.id), ...{ class: "ghost-select-trigger" }, 'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
        }));
        const __VLS_49 = __VLS_48({
            id: (editor.value.controlProps.value.id),
            ...{ class: "ghost-select-trigger" },
            'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
            'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        /** @type {__VLS_StyleScopedClasses['ghost-select-trigger']} */ ;
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        const __VLS_53 = GhostSelectValue;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        }));
        const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
        // @ts-ignore
        [editor, editor, editor, editor, invalid, single, single,];
        const __VLS_58 = GhostSelectContent || GhostSelectContent;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
            // @ts-ignore
            ...{ class: "ghost-query-builder-listbox" },
        }));
        const __VLS_60 = __VLS_59({
            ...{ class: "ghost-query-builder-listbox" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_59));
        /** @type {__VLS_StyleScopedClasses['ghost-query-builder-listbox']} */ ;
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        const __VLS_64 = __VLS_tryAsConstant((__VLS_unwrap(unavailable, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_64))) {
            const __VLS_65 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
                // @ts-ignore
                key: (`stored:${option.value}`), value: (option.value), disabled: (option.disabled),
            }));
            const __VLS_67 = __VLS_66({
                key: (`stored:${option.value}`),
                value: (option.value),
                disabled: (option.disabled),
            }, ...__VLS_functionalComponentArgsRest(__VLS_66));
            var __VLS_68;
            const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
            (option.label);
            // @ts-ignore
            [unavailable,];
            // @ts-ignore
            [];
        }
        const __VLS_71 = __VLS_tryAsConstant((__VLS_unwrap(active, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_71))) {
            const __VLS_72 = GhostSelectOption || GhostSelectOption;
            // @ts-ignore
            const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_74 = __VLS_73({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_73));
            var __VLS_75;
            const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
            (option.label);
            // @ts-ignore
            [active,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
