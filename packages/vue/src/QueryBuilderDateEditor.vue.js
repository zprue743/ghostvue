import { computed } from 'vue';
import { isPickerDate, parseIsoDate, toIsoDate } from './date-picker-value';
import GhostDatePicker from './GhostDatePicker.vue';
import GhostDatePickerContent from './GhostDatePickerContent.vue';
import GhostDatePickerInput from './GhostDatePickerInput.vue';
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue';
import { useQueryRuleEditor } from './query-builder-context';
import { QueryBuilderPendingProbe } from './query-builder-pending-probe';
const { ctx, editor } = useQueryRuleEditor();
const range = computed(() => editor.rule.value.operator === 'between');
const bounds = computed(() => {
    const field = editor.field.value;
    const read = (bound) => bound === undefined ? undefined : (parseIsoDate(bound) ?? undefined);
    return field?.type === 'date'
        ? { min: read(field.min), max: read(field.max) }
        : { min: undefined, max: undefined };
});
/** A draft date as the picker's controlled value; `null` is empty. */
function toPicker(value) {
    return typeof value === 'string' ? parseIsoDate(value) : null;
}
const single = computed(() => toPicker(editor.rule.value.value));
const ends = computed(() => {
    const value = editor.rule.value.value;
    if (typeof value === 'object' && 'start' in value && 'end' in value) {
        return { start: value.start, end: value.end };
    }
    return { start: null, end: null };
});
const invalid = computed(() => editor.controlProps.value['aria-invalid'] === 'true');
function isoOf(value) {
    // Single-mode pickers commit a CalendarDate or null.
    return isPickerDate(value) ? toIsoDate(value) : null;
}
function onSingle(value) {
    ctx.setValue(editor.rule.value.id, isoOf(value) ?? undefined);
}
/** Clearing both ends removes the value; one end keeps a partial range. */
function onEnd(end, value) {
    const next = { ...ends.value, [end]: isoOf(value) };
    ctx.setValue(editor.rule.value.id, next.start === null && next.end === null ? undefined : next);
}
/*
 * Pending text per picker. The rule is pending while either picker is, with
 * the first picker's message. `null` is only sent after a message was, so an
 * editor that unmounts with its rule never addresses a removed rule.
 */
const pendingByPicker = new Map();
let sent = null;
function report(picker, message) {
    if (message === null)
        pendingByPicker.delete(picker);
    else
        pendingByPicker.set(picker, message);
    const holder = ['single', 'start', 'end'].find((name) => pendingByPicker.has(name));
    const next = holder === undefined ? null : (pendingByPicker.get(holder) ?? '');
    ctx.setPendingControl(editor.rule.value.id, holder === 'end' ? editor.ids.value.valueEnd : null);
    if (next === sent)
        return;
    sent = next;
    ctx.setPending(editor.rule.value.id, next);
}
/** The picker's shown error explains pending text; else the default message. */
function pendingMessage(pending, errors) {
    if (!pending)
        return null;
    return (errors.find((error) => error.code !== 'external-invalid')?.message ?? '');
}
const reporters = {
    single: (message) => {
        report('single', message);
    },
    start: (message) => {
        report('start', message);
    },
    end: (message) => {
        report('end', message);
    },
};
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
    __VLS_withDotValue(bounds, {});
    __VLS_withDotValue(reporters, {});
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
        const __VLS_0 = GhostDatePicker || GhostDatePicker;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (toPicker(ends.value.start)), minValue: (bounds.value.min), maxValue: (bounds.value.max), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (toPicker(ends.value.start)),
            minValue: (bounds.value.min),
            maxValue: (bounds.value.max),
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
                return (onEnd('start', $event));
                // @ts-ignore
                [range, editor, editor, editor, ctx, ends, bounds, bounds, invalid,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        {
            const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
            const [{ pending, errors }] = __VLS_vSlot(__VLS_nonNull(__VLS_7));
            const __VLS_8 = GhostDatePickerInput;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                id: (editor.value.controlProps.value.id), 'aria-labelledby': (editor.value.ids.value.valueStartLabel), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }));
            const __VLS_10 = __VLS_9({
                id: (editor.value.controlProps.value.id),
                'aria-labelledby': (editor.value.ids.value.valueStartLabel),
                'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }, ...__VLS_functionalComponentArgsRest(__VLS_9));
            const __VLS_13 = GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                id: (`${editor.value.controlProps.value.id}-calendar`), 'aria-describedby': (editor.value.ids.value.valueStartLabel),
            }));
            const __VLS_15 = __VLS_14({
                id: (`${editor.value.controlProps.value.id}-calendar`),
                'aria-describedby': (editor.value.ids.value.valueStartLabel),
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            const __VLS_18 = GhostDatePickerContent;
            // @ts-ignore
            const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                // @ts-ignore
                ...{ class: "ghost-query-builder-calendar" },
            }));
            const __VLS_20 = __VLS_19({
                ...{ class: "ghost-query-builder-calendar" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_19));
            /** @type {__VLS_StyleScopedClasses['ghost-query-builder-calendar']} */ ;
            let __VLS_23;
            /** @ts-ignore @type { | typeof QueryBuilderPendingProbe} */
            QueryBuilderPendingProbe;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                message: (pendingMessage(pending, errors)), report: (reporters.value.start),
            }));
            const __VLS_25 = __VLS_24({
                message: (pendingMessage(pending, errors)),
                report: (reporters.value.start),
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            // @ts-ignore
            [editor, editor, editor, editor, editor, reporters,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (editor.value.ids.value.valueEndLabel),
            'data-part': "label",
        });
        (ctx.value.message('rangeEnd'));
        const __VLS_28 = GhostDatePicker || GhostDatePicker;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (toPicker(ends.value.end)), minValue: (bounds.value.min), maxValue: (bounds.value.max), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_30 = __VLS_29({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (toPicker(ends.value.end)),
            minValue: (bounds.value.min),
            maxValue: (bounds.value.max),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_29));
        let __VLS_33;
        const __VLS_34 = {
            /** @type {typeof __VLS_33.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                if (!(range.value))
                    throw 0;
                return (onEnd('end', $event));
                // @ts-ignore
                [editor, editor, ctx, ends, bounds, bounds, invalid,];
            },
        };
        void __VLS_34;
        var __VLS_31;
        var __VLS_32;
        {
            const { default: __VLS_35 } = __VLS_nonNull(__VLS_31.slots);
            const [{ pending, errors }] = __VLS_vSlot(__VLS_nonNull(__VLS_35));
            const __VLS_36 = GhostDatePickerInput;
            // @ts-ignore
            const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
                // @ts-ignore
                id: (editor.value.ids.value.valueEnd), 'aria-labelledby': (editor.value.ids.value.valueEndLabel), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }));
            const __VLS_38 = __VLS_37({
                id: (editor.value.ids.value.valueEnd),
                'aria-labelledby': (editor.value.ids.value.valueEndLabel),
                'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }, ...__VLS_functionalComponentArgsRest(__VLS_37));
            const __VLS_41 = GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
                // @ts-ignore
                id: (`${editor.value.ids.value.valueEnd}-calendar`), 'aria-describedby': (editor.value.ids.value.valueEndLabel),
            }));
            const __VLS_43 = __VLS_42({
                id: (`${editor.value.ids.value.valueEnd}-calendar`),
                'aria-describedby': (editor.value.ids.value.valueEndLabel),
            }, ...__VLS_functionalComponentArgsRest(__VLS_42));
            const __VLS_46 = GhostDatePickerContent;
            // @ts-ignore
            const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                // @ts-ignore
                ...{ class: "ghost-query-builder-calendar" },
            }));
            const __VLS_48 = __VLS_47({
                ...{ class: "ghost-query-builder-calendar" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_47));
            /** @type {__VLS_StyleScopedClasses['ghost-query-builder-calendar']} */ ;
            let __VLS_51;
            /** @ts-ignore @type { | typeof QueryBuilderPendingProbe} */
            QueryBuilderPendingProbe;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                message: (pendingMessage(pending, errors)), report: (reporters.value.end),
            }));
            const __VLS_53 = __VLS_52({
                message: (pendingMessage(pending, errors)),
                report: (reporters.value.end),
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            // @ts-ignore
            [editor, editor, editor, editor, editor, reporters,];
        }
    }
    else {
        const __VLS_56 = GhostDatePicker || GhostDatePicker;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(single, {})), minValue: (bounds.value.min), maxValue: (bounds.value.max), disabled: (editor.value.controlProps.value.disabled), invalid: (__VLS_unwrap(invalid, {})),
        }));
        const __VLS_58 = __VLS_57({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(single, {})),
            minValue: (bounds.value.min),
            maxValue: (bounds.value.max),
            disabled: (editor.value.controlProps.value.disabled),
            invalid: (__VLS_unwrap(invalid, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        let __VLS_61;
        const __VLS_62 = {
            /** @type {typeof __VLS_61.'update:modelValue'} */
            'onUpdate:modelValue': (onSingle),
        };
        void __VLS_62;
        var __VLS_59;
        var __VLS_60;
        {
            const { default: __VLS_63 } = __VLS_nonNull(__VLS_59.slots);
            const [{ pending, errors }] = __VLS_vSlot(__VLS_nonNull(__VLS_63));
            const __VLS_64 = GhostDatePickerInput;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                id: (editor.value.controlProps.value.id), 'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']), 'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }));
            const __VLS_66 = __VLS_65({
                id: (editor.value.controlProps.value.id),
                'aria-labelledby': (editor.value.controlProps.value['aria-labelledby']),
                'aria-describedby': (editor.value.controlProps.value['aria-describedby']),
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            const __VLS_69 = GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
                // @ts-ignore
                id: (`${editor.value.controlProps.value.id}-calendar`),
            }));
            const __VLS_71 = __VLS_70({
                id: (`${editor.value.controlProps.value.id}-calendar`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_70));
            const __VLS_74 = GhostDatePickerContent;
            // @ts-ignore
            const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
                // @ts-ignore
                ...{ class: "ghost-query-builder-calendar" },
            }));
            const __VLS_76 = __VLS_75({
                ...{ class: "ghost-query-builder-calendar" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_75));
            /** @type {__VLS_StyleScopedClasses['ghost-query-builder-calendar']} */ ;
            let __VLS_79;
            /** @ts-ignore @type { | typeof QueryBuilderPendingProbe} */
            QueryBuilderPendingProbe;
            // @ts-ignore
            const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
                // @ts-ignore
                message: (pendingMessage(pending, errors)), report: (reporters.value.single),
            }));
            const __VLS_81 = __VLS_80({
                message: (pendingMessage(pending, errors)),
                report: (reporters.value.single),
            }, ...__VLS_functionalComponentArgsRest(__VLS_80));
            // @ts-ignore
            [editor, editor, editor, editor, editor, bounds, bounds, invalid, reporters, single,];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
