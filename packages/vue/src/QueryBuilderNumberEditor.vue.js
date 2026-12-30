import { computed } from 'vue';
import GhostNumberInput from './GhostNumberInput.vue';
import { useQueryRuleEditor } from './query-builder-context';
/*
 * Number value editor (spec §Composition): one GhostNumberInput, or two
 * labelled "From" and "To" for `between`. The field's `min`, `max` and `step`
 * pass through, so Arrow Up/Down step as GhostNumberInput defines.
 *
 * Clearing an input removes `value` instead of storing `0`, so an empty
 * input reports `value-required` and `0` stays an ordinary value (spec
 * §Missing, empty, zero and false). A range with one end set holds
 * `{ min, max: null }` and reports `value-incomplete`; clearing both ends
 * removes the value.
 *
 * GhostNumberInput commits typed text on blur and on Enter, before a form
 * submits, so it never holds text an Apply could miss and needs no pending
 * state. A value of the wrong shape for the operator (a single number for
 * `between`) is kept and reports `value-invalid` on Apply (spec §Draft); the
 * inputs show it as empty until the user types.
 */
const { ctx, editor } = useQueryRuleEditor();
const range = computed(() => editor.rule.value.operator === 'between');
/** The field's `min`, `max` and `step`, omitting the ones it leaves unset. */
const limits = computed(() => {
    const field = editor.field.value;
    const result = {};
    if (field?.type !== 'number')
        return result;
    if (field.min !== undefined)
        result.min = field.min;
    if (field.max !== undefined)
        result.max = field.max;
    if (field.step !== undefined)
        result.step = field.step;
    return result;
});
const single = computed(() => {
    const value = editor.rule.value.value;
    return typeof value === 'number' ? value : null;
});
const ends = computed(() => {
    const value = editor.rule.value.value;
    if (typeof value === 'object' && 'min' in value && 'max' in value) {
        return { min: value.min, max: value.max };
    }
    return { min: null, max: null };
});
const invalid = computed(() => editor.controlProps.value['aria-invalid'] === 'true');
function onSingle(value) {
    ctx.setValue(editor.rule.value.id, value ?? undefined);
}
function onEnd(end, value) {
    const next = { ...ends.value, [end]: value };
    ctx.setValue(editor.rule.value.id, next.min === null && next.max === null ? undefined : next);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(range, {});
    __VLS_withDotValue(editor, {});
    __VLS_withDotValue(ctx, {});
    __VLS_withDotValue(ends, {});
    if (range.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            role: "group",
            'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (editor.value.ids.value.valueStartLabel),
            'data-part': "label",
        });
        (ctx.value.message('rangeStart'));
        const __VLS_0 = GhostNumberInput;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, id: (editor.value.controlProps.value.id), 'aria-labelledby': (editor.value.ids.value.valueStartLabel), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']), modelValue: (ends.value.min), ...(__VLS_unwrap(limits, {})), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            id: (editor.value.controlProps.value.id),
            'aria-labelledby': (editor.value.ids.value.valueStartLabel),
            'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            modelValue: (ends.value.min),
            ...(__VLS_unwrap(limits, {})),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                if (!(range.value))
                    throw 0;
                return (onEnd('min', $event));
                // @ts-ignore
                [range, editor, editor, editor, editor, editor, editor, ctx, ends, limits, invalid,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (editor.value.ids.value.valueEndLabel),
            'data-part': "label",
        });
        (ctx.value.message('rangeEnd'));
        const __VLS_7 = GhostNumberInput;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, id: (editor.value.ids.value.valueEnd), 'aria-labelledby': (editor.value.ids.value.valueEndLabel), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']), modelValue: (ends.value.max), ...(__VLS_unwrap(limits, {})), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onUpdate:modelValue': {} },
            id: (editor.value.ids.value.valueEnd),
            'aria-labelledby': (editor.value.ids.value.valueEndLabel),
            'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            modelValue: (ends.value.max),
            ...(__VLS_unwrap(limits, {})),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                if (!(range.value))
                    throw 0;
                return (onEnd('max', $event));
                // @ts-ignore
                [editor, editor, editor, editor, editor, ctx, ends, limits, invalid,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
    }
    else {
        const __VLS_14 = GhostNumberInput;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, id: (editor.value.controlProps.value.id), 'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']), modelValue: (__VLS_unwrap(single, {})), ...(__VLS_unwrap(limits, {})), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_16 = __VLS_15({
            ...{ 'onUpdate:modelValue': {} },
            id: (editor.value.controlProps.value.id),
            'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
            'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            modelValue: (__VLS_unwrap(single, {})),
            ...(__VLS_unwrap(limits, {})),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        let __VLS_19;
        const __VLS_20 = {
            /** @type {typeof __VLS_19.'update:modelValue'} */
            'onUpdate:modelValue': (onSingle),
        };
        void __VLS_20;
        var __VLS_17;
        var __VLS_18;
    }
    // @ts-ignore
    [editor, editor, editor, editor, limits, invalid, single,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
