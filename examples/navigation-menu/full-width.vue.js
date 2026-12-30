import { GhostNavigationMenu, GhostNavigationMenuContent, GhostNavigationMenuItem, GhostNavigationMenuList, GhostNavigationMenuTrigger, } from '@ghostvue/themes';
const groups = [
    {
        title: 'Get paid',
        links: [
            { label: 'Invoices', text: 'Send and track', href: '#invoices' },
            { label: 'Subscriptions', text: 'Bill every month', href: '#plans' },
        ],
    },
    {
        title: 'Stay on top',
        links: [
            { label: 'Reports', text: 'Revenue and churn', href: '#reports' },
            { label: 'Taxes', text: 'Rates for 40 countries', href: '#taxes' },
        ],
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    /** @type {__VLS_StyleScopedClasses['featured']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "shop-header" },
    });
    /** @type {__VLS_StyleScopedClasses['shop-header']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNavigationMenu | typeof GhostNavigationMenu} */
    GhostNavigationMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "Shop", ...{ class: "wide-menu" },
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Shop",
        ...{ class: "wide-menu" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['wide-menu']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostNavigationMenuList | typeof GhostNavigationMenuList} */
    GhostNavigationMenuList;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostNavigationMenuItem | typeof GhostNavigationMenuItem} */
    GhostNavigationMenuItem;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        value: "products",
    }));
    const __VLS_14 = __VLS_13({
        value: "products",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostNavigationMenuTrigger | typeof GhostNavigationMenuTrigger} */
    GhostNavigationMenuTrigger;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostNavigationMenuContent | typeof GhostNavigationMenuContent} */
    GhostNavigationMenuContent;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        dataWidth: "full",
    }));
    const __VLS_26 = __VLS_25({
        dataWidth: "full",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "columns" },
    });
    /** @type {__VLS_StyleScopedClasses['columns']} */ ;
    const __VLS_30 = __VLS_tryAsConstant((__VLS_unwrap(groups, {})));
    for (const [group] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            key: (group.title),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (group.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
        const __VLS_31 = __VLS_tryAsConstant((group.links));
        for (const [link] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (link.href),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                href: (link.href),
            });
            (link.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (link.text);
            // @ts-ignore
            [groups,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...{ class: "featured" },
        href: "#release",
    });
    /** @type {__VLS_StyleScopedClasses['featured']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostNavigationMenuItem | typeof GhostNavigationMenuItem} */
    GhostNavigationMenuItem;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        href: "#customers",
    });
    // @ts-ignore
    [];
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostNavigationMenuItem | typeof GhostNavigationMenuItem} */
    GhostNavigationMenuItem;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
    // @ts-ignore
    }));
    const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        href: "#docs",
    });
    // @ts-ignore
    [];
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
