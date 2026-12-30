import { computed, ref } from 'vue';
import { GhostButton, GhostTag, GhostTagGroup } from '@ghostvue/themes';
const allFilters = [
    { id: 'status', label: 'Status: Open' },
    { id: 'assignee', label: 'Assignee: Priya' },
    { id: 'label', label: 'Label: Billing' },
    { id: 'due', label: 'Due: This week' },
];
const filters = ref([...allFilters]);
const summary = computed(() => {
    const count = filters.value.length;
    if (count === 0)
        return 'Showing every issue in Website.';
    return `${String(count)} ${count === 1 ? 'filter' : 'filters'} applied to Website.`;
});
function removeFilter(id) {
    filters.value = filters.value.filter((filter) => filter.id !== id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(filters, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['tag-filters']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tag-filters" },
    });
    /** @type {__VLS_StyleScopedClasses['tag-filters']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTagGroup | typeof GhostTagGroup} */
    GhostTagGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "Active filters",
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Active filters",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
    GhostTag;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_12 = __VLS_tryAsConstant((filters.value));
    for (const [filter] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTag | typeof GhostTag} */
        GhostTag;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onRemove': {} }, key: (filter.id), removable: true,
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onRemove': {} },
            key: (filter.id),
            removable: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.remove} */
            onRemove: (...[$event]) => {
                void $event;
                return (removeFilter(filter.id));
                // @ts-ignore
                [filters,];
            },
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
        (filter.label);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(summary, {}));
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.click} */
        onClick: (...[$event]) => {
            void $event;
            return (filters.value = [...__VLS_unwrap(allFilters, {})]);
            // @ts-ignore
            [filters, summary, allFilters,];
        },
    };
    void __VLS_27;
    var __VLS_24;
    var __VLS_25;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
