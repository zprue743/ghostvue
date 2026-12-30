import { computed, ref } from 'vue';
import { GhostButton, GhostTabs, GhostTabsContent, GhostTabsList, GhostTabsTrigger, } from '@ghostvue/themes';
/*
 * A small address and history of its own, so that this example leaves the
 * page's alone. In an app they come from Vue Router:
 *
 *   const route = useRoute()
 *   const router = useRouter()
 */
const entries = ref([{ month: 'june' }]);
const position = ref(0);
const route = {
    get query() {
        return entries.value[position.value] ?? {};
    },
};
const router = {
    push({ query }) {
        entries.value = [...entries.value.slice(0, position.value + 1), query];
        position.value += 1;
    },
    back() {
        position.value = Math.max(position.value - 1, 0);
    },
    forward() {
        position.value = Math.min(position.value + 1, entries.value.length - 1);
    },
};
const tabs = [
    { value: 'overview', label: 'Overview', text: 'Revenue grew in June.' },
    { value: 'usage', label: 'Usage', text: '18.4 GB of storage in June.' },
    { value: 'invoices', label: 'Invoices', text: 'Three invoices in June.' },
    { value: 'audit', label: 'Audit log', text: '', disabled: true },
];
/** The value, if it names a tab that can be opened. */
function known(value) {
    return tabs.find((tab) => tab.value === value && !tab.disabled)?.value;
}
// The address is the only state. An old link opens the default tab.
const tab = computed({
    get: () => known(route.query['tab']) ?? 'overview',
    set: (value) => {
        router.push({ query: { ...route.query, tab: value } });
    },
});
const address = computed(() => `/reports?${new URLSearchParams(route.query).toString()}`);
/** Looks disabled at either end of the history, and keeps focus there. */
const disabledIf = (isAtEnd) => isAtEnd ? { 'aria-disabled': 'true' } : {};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(position, {});
    __VLS_withDotValue(router, {});
    __VLS_withDotValue(entries, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "address" },
    });
    /** @type {__VLS_StyleScopedClasses['address']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "address__bar" },
    });
    /** @type {__VLS_StyleScopedClasses['address__bar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", ...(__VLS_unwrap(disabledIf, {})(position.value === 0)),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        ...(__VLS_unwrap(disabledIf, {})(position.value === 0)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (...[$event]) => {
            void $event;
            return (router.value.back());
            // @ts-ignore
            [disabledIf, position, router,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", ...(__VLS_unwrap(disabledIf, {})(position.value === entries.value.length - 1)),
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        ...(__VLS_unwrap(disabledIf, {})(position.value === entries.value.length - 1)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (...[$event]) => {
            void $event;
            return (router.value.forward());
            // @ts-ignore
            [disabledIf, position, router, entries,];
        },
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({
        ...{ class: "address__url" },
    });
    /** @type {__VLS_StyleScopedClasses['address__url']} */ ;
    (__VLS_unwrap(address, {}));
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostTabs | typeof GhostTabs} */
    GhostTabs;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        modelValue: (__VLS_unwrap(tab, {})), activationMode: "manual",
    }));
    const __VLS_18 = __VLS_17({
        modelValue: (__VLS_unwrap(tab, {})),
        activationMode: "manual",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostTabsList | typeof GhostTabsList} */
    GhostTabsList;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        'aria-label': "Report",
    }));
    const __VLS_24 = __VLS_23({
        'aria-label': "Report",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    const __VLS_28 = __VLS_tryAsConstant((__VLS_unwrap(tabs, {})));
    for (const [{ value, label, disabled }] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostTabsTrigger | typeof GhostTabsTrigger} */
        GhostTabsTrigger;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            key: (value), value: (value), disabled: (disabled ?? false),
        }));
        const __VLS_31 = __VLS_30({
            key: (value),
            value: (value),
            disabled: (disabled ?? false),
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        var __VLS_32;
        const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
        (label);
        // @ts-ignore
        [address, tab, tabs,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    const __VLS_35 = __VLS_tryAsConstant((__VLS_unwrap(tabs, {})));
    for (const [{ value, text }] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostTabsContent | typeof GhostTabsContent} */
        GhostTabsContent;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            key: (value), value: (value), lazy: true,
        }));
        const __VLS_38 = __VLS_37({
            key: (value),
            value: (value),
            lazy: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        (text);
        // @ts-ignore
        [tabs,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "address__links" },
    });
    /** @type {__VLS_StyleScopedClasses['address__links']} */ ;
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost",
    }));
    const __VLS_44 = __VLS_43({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    let __VLS_47;
    const __VLS_48 = {
        /** @type {typeof __VLS_47.click} */
        onClick: (...[$event]) => {
            void $event;
            return (router.value.push({ query: { month: 'june', tab: 'exports' } }));
            // @ts-ignore
            [router,];
        },
    };
    void __VLS_48;
    var __VLS_45;
    var __VLS_46;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_45.slots);
    // @ts-ignore
    [];
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost",
    }));
    const __VLS_52 = __VLS_51({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    let __VLS_55;
    const __VLS_56 = {
        /** @type {typeof __VLS_55.click} */
        onClick: (...[$event]) => {
            void $event;
            return (router.value.push({ query: { month: 'june', tab: 'audit' } }));
            // @ts-ignore
            [router,];
        },
    };
    void __VLS_56;
    var __VLS_53;
    var __VLS_54;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
