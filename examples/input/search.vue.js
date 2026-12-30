import { computed, ref } from 'vue';
import { GhostInput } from '@ghostvue/themes';
const { defineProps, } = {};
const __VLS_props = defineProps();
const { size = 'md', disabled, invalid, } = __VLS_props;
// Deterministic local data; a real app would query its own source.
const reports = [
    'Q3 revenue forecast',
    'Churn by region',
    'Forecast accuracy, trailing twelve months',
    'Seat expansion by plan',
];
const query = ref('');
const matches = computed(() => {
    const needle = query.value.trim().toLowerCase();
    return needle === ''
        ? reports
        : reports.filter((report) => report.toLowerCase().includes(needle));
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
    __VLS_withDotValue(matches, {});
    __VLS_withDotValue(reports, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "search" },
    });
    /** @type {__VLS_StyleScopedClasses['search']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "search__field" },
    });
    /** @type {__VLS_StyleScopedClasses['search__field']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "search__label" },
    });
    /** @type {__VLS_StyleScopedClasses['search__label']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(query, {})), type: "search", name: "q", placeholder: "Forecast", block: true, size: size, disabled: disabled, invalid: invalid,
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(query, {})),
        type: "search",
        name: "q",
        placeholder: "Forecast",
        block: true,
        size: size,
        disabled: disabled,
        invalid: invalid,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "search__count" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['search__count']} */ ;
    (matches.value.length);
    (reports.value.length);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "search__results" },
        'aria-label': "Matching reports",
    });
    /** @type {__VLS_StyleScopedClasses['search__results']} */ ;
    const __VLS_5 = __VLS_tryAsConstant((matches.value));
    for (const [report] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (report),
        });
        (report);
        // @ts-ignore
        [query, matches, matches, reports,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
