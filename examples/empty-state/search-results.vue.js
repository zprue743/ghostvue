import { computed, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostEmptyState, GhostInput, } from '@ghostvue/themes';
const query = ref('canary-eu');
const deployments = [
    'production-us-west',
    'production-eu-central',
    'staging-us-east',
];
const matches = computed(() => {
    const normalized = query.value.trim().toLowerCase();
    if (!normalized)
        return deployments;
    return deployments.filter((item) => item.includes(normalized));
});
// The empty state is static copy, so the count below is the live result: it
// stays mounted and its text changes in place as the filter narrows or clears.
const resultText = computed(() => {
    const total = deployments.length;
    const count = matches.value.length;
    if (!query.value.trim())
        return `Showing all ${String(total)} environments`;
    return `${String(count)} of ${String(total)} environments match`;
});
const filterInput = useTemplateRef('filterInput');
function clearSearch() {
    query.value = '';
    // Both clear buttons unmount once the filter is empty. Return focus to the
    // filter so keyboard users keep their place and can type a new query.
    filterInput.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(query, {});
    __VLS_withDotValue(matches, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "empty-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['empty-showcase']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "empty-showcase__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['empty-showcase__toolbar']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ref: "filterInput", modelValue: (query.value), 'aria-label': "Filter deployments", placeholder: "Filter deployments", size: "sm", ...{ class: "empty-showcase__input" },
        }));
        const __VLS_9 = __VLS_8({
            ref: "filterInput",
            modelValue: (query.value),
            'aria-label': "Filter deployments",
            placeholder: "Filter deployments",
            size: "sm",
            ...{ class: "empty-showcase__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        /** @type {__VLS_StyleScopedClasses['empty-showcase__input']} */ ;
        if (query.value) {
            let __VLS_12;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
            }));
            const __VLS_14 = __VLS_13({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            let __VLS_17;
            const __VLS_18 = {
                /** @type {typeof __VLS_17.click} */
                onClick: (clearSearch),
            };
            void __VLS_18;
            var __VLS_15;
            var __VLS_16;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
            // @ts-ignore
            [query, query,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "empty-showcase__count" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['empty-showcase__count']} */ ;
    (__VLS_unwrap(resultText, {}));
    if (matches.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "empty-showcase__list" },
        });
        /** @type {__VLS_StyleScopedClasses['empty-showcase__list']} */ ;
        const __VLS_20 = __VLS_tryAsConstant((matches.value));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (item),
                ...{ class: "empty-showcase__item" },
            });
            /** @type {__VLS_StyleScopedClasses['empty-showcase__item']} */ ;
            (item);
            // @ts-ignore
            [resultText, matches, matches,];
        }
    }
    else {
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostEmptyState | typeof GhostEmptyState} */
        GhostEmptyState;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            as: "section", headingLevel: (2),
        }));
        const __VLS_23 = __VLS_22({
            as: "section",
            headingLevel: (2),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        var __VLS_24;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        {
            const { visual: __VLS_27 } = __VLS_nonNull(__VLS_24.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'aria-hidden': "true",
                viewBox: "0 0 48 48",
                width: "40",
                height: "40",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
                cx: "21",
                cy: "21",
                r: "13",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "2",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "m31 31 9 9",
                stroke: "currentColor",
                'stroke-width': "2",
                'stroke-linecap': "round",
            });
            // @ts-ignore
            [];
        }
        {
            const { title: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
            // @ts-ignore
            [];
        }
        {
            const { description: __VLS_29 } = __VLS_nonNull(__VLS_24.slots);
            (query.value);
            // @ts-ignore
            [query,];
        }
        {
            const { actions: __VLS_30 } = __VLS_nonNull(__VLS_24.slots);
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline",
            }));
            const __VLS_33 = __VLS_32({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            let __VLS_36;
            const __VLS_37 = {
                /** @type {typeof __VLS_36.click} */
                onClick: (clearSearch),
            };
            void __VLS_37;
            var __VLS_34;
            var __VLS_35;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
