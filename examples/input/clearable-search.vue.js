import { computed, ref, useTemplateRef, watch } from 'vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldLabel, GhostInput, } from '@ghostvue/themes';
// Deterministic local data; a real app would query its own source.
const reports = [
    'Q3 revenue forecast',
    'Churn by region',
    'Forecast accuracy, trailing twelve months',
    'Seat expansion by plan',
];
const query = ref('');
const readonly = ref(false);
const disabled = ref(false);
const submitted = ref('');
const group = useTemplateRef('group');
const input = useTemplateRef('input');
// Clearing is an edit, so the button exists only while the field is editable.
const canClear = computed(() => query.value !== '' && !disabled.value && !readonly.value);
const matches = computed(() => {
    const needle = query.value.trim().toLowerCase();
    return needle === ''
        ? reports
        : reports.filter((report) => report.toLowerCase().includes(needle));
});
function clear() {
    query.value = '';
    // Focus before the button unmounts so focus never falls to <body>.
    input.value?.focus();
}
/*
 * The button can also disappear while it holds focus, for example when the
 * field becomes read-only. It is the group's only other focusable part, so
 * move focus to the input before the render removes it.
 */
watch(canClear, (next) => {
    const active = document.activeElement;
    if (!next &&
        active !== input.value?.element &&
        group.value?.contains(active))
        input.value?.focus();
}, { flush: 'pre' });
function search(event) {
    if (!(event.currentTarget instanceof HTMLFormElement))
        return;
    submitted.value =
        Array.from(new FormData(event.currentTarget), ([name, value]) => `${name}=${typeof value === 'string' ? value : value.name}`).join(', ') || 'No search fields submitted.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    __VLS_withDotValue(canClear, {});
    __VLS_withDotValue(matches, {});
    __VLS_withDotValue(reports, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['report-search__group']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-search" },
    });
    /** @type {__VLS_StyleScopedClasses['report-search']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (search) },
        ...{ onReset: (...[$event]) => {
                void $event;
                return (submitted.value = '');
                // @ts-ignore
                [submitted,];
            } },
        role: "search",
        'aria-label': "Reports",
        ...{ class: "report-search__form" },
    });
    /** @type {__VLS_StyleScopedClasses['report-search__form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        disabled: __VLS_unwrap(disabled, {}),
    }));
    const __VLS_2 = __VLS_1({
        disabled: __VLS_unwrap(disabled, {}),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [disabled,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    {
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ref: "group",
            ...{ class: "report-search__group" },
        });
        /** @type {__VLS_StyleScopedClasses['report-search__group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "report-search__icon" },
            'aria-hidden': "true",
            focusable: "false",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        /** @type {__VLS_StyleScopedClasses['report-search__icon']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "7",
            cy: "7",
            r: "4.5",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "1.5",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m10.5 10.5 3.5 3.5",
            stroke: "currentColor",
            'stroke-width': "1.5",
            'stroke-linecap': "round",
        });
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            ref: "input", ...(field), modelValue: (__VLS_unwrap(query, {})), type: "search", name: "q", placeholder: "Forecast", readonly: __VLS_unwrap(readonly, {}), block: true,
        }));
        const __VLS_20 = __VLS_19({
            ref: "input",
            ...(field),
            modelValue: (__VLS_unwrap(query, {})),
            type: "search",
            name: "q",
            placeholder: "Forecast",
            readonly: __VLS_unwrap(readonly, {}),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        if (canClear.value) {
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", iconOnly: true, 'aria-label': "Clear search",
            }));
            const __VLS_25 = __VLS_24({
                ...{ 'onClick': {} },
                variant: "ghost",
                tone: "neutral",
                iconOnly: true,
                'aria-label': "Clear search",
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            let __VLS_28;
            const __VLS_29 = {
                /** @type {typeof __VLS_28.click} */
                onClick: (clear),
            };
            void __VLS_29;
            var __VLS_26;
            var __VLS_27;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_26.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "icon",
                'aria-hidden': "true",
            });
            // @ts-ignore
            [query, readonly, canClear,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "report-search__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['report-search__actions']} */ ;
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_33 = __VLS_32({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    // @ts-ignore
    [];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        type: "reset", variant: "ghost", tone: "neutral",
    }));
    const __VLS_39 = __VLS_38({
        type: "reset",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "report-search__meta" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['report-search__meta']} */ ;
    (matches.value.length);
    (reports.value.length);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "report-search__results" },
        'aria-label': "Matching reports",
    });
    /** @type {__VLS_StyleScopedClasses['report-search__results']} */ ;
    const __VLS_43 = __VLS_tryAsConstant((matches.value));
    for (const [report] of __VLS_vFor(__VLS_nonNull(__VLS_43))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (report),
        });
        (report);
        // @ts-ignore
        [matches, matches, reports,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Submitted entries",
        ...{ class: "report-search__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['report-search__meta']} */ ;
    (submitted.value);
    __VLS_asFunctionalElement1(__VLS_intrinsics.details, __VLS_intrinsics.details)({
        ...{ class: "report-search__settings" },
    });
    /** @type {__VLS_StyleScopedClasses['report-search__settings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.summary, __VLS_intrinsics.summary)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(readonly, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(disabled, {}));
    // @ts-ignore
    [submitted, disabled, readonly,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
