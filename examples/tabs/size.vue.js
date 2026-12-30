import { ref } from 'vue';
import { GhostButton, GhostInput, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
const views = [
    { value: 'all', label: 'All', summary: '42 invoices this quarter.' },
    {
        value: 'open',
        label: 'Open',
        summary: '7 invoices are waiting on payment.',
    },
    { value: 'paid', label: 'Paid', summary: '35 invoices are paid in full.' },
];
const search = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        defaultValue: "all",
    }));
    const __VLS_2 = __VLS_1({
        defaultValue: "all",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invoice-header" },
    });
    /** @type {__VLS_StyleScopedClasses['invoice-header']} */ ;
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        size: "sm", 'aria-label': "Invoice status",
    }));
    const __VLS_8 = __VLS_7({
        size: "sm",
        'aria-label': "Invoice status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(views, {})));
    for (const [view] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
        GhostTabsTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            key: (view.value), value: (view.value),
        }));
        const __VLS_15 = __VLS_14({
            key: (view.value),
            value: (view.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (view.label);
        // @ts-ignore
        [views,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        modelValue: (__VLS_unwrap(search, {})), size: "sm", type: "search", 'aria-label': "Search invoices", placeholder: "Search invoices",
    }));
    const __VLS_21 = __VLS_20({
        modelValue: (__VLS_unwrap(search, {})),
        size: "sm",
        type: "search",
        'aria-label': "Search invoices",
        placeholder: "Search invoices",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        size: "sm",
    }));
    const __VLS_26 = __VLS_25({
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [search,];
    const __VLS_30 = __VLS_tryAsConstant((__VLS_unwrap(views, {})));
    for (const [view] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
        GhostTabsContent;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            key: (view.value), value: (view.value),
        }));
        const __VLS_33 = __VLS_32({
            key: (view.value),
            value: (view.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        (view.summary);
        // @ts-ignore
        [views,];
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
