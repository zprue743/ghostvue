import { computed, ref } from 'vue';
import { GhostBadge, GhostButton, GhostNavigationShell, GhostNavigationShellContent, GhostNavigationShellPanel, GhostNavigationShellTrigger, } from '@ghostvue/themes';
const pages = [
    { id: 'inbox', title: 'Inbox', summary: '4 orders need a reply today.' },
    { id: 'orders', title: 'Orders', summary: '128 orders shipped this week.' },
    {
        id: 'customers',
        title: 'Customers',
        summary: '36 new customers this month.',
    },
    {
        id: 'reports',
        title: 'Reports',
        summary: 'The November report is ready to send.',
    },
];
const currentId = ref('orders');
const currentPage = computed(() => pages.find((page) => page.id === currentId.value));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(currentId, {});
    __VLS_withDotValue(currentPage, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['shop']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__page']} */ ;
    /** @type {__VLS_StyleScopedClasses['shop__page']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostNavigationShell | typeof GhostNavigationShell} */
    GhostNavigationShell;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "shop" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "shop" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['shop']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostNavigationShellPanel | typeof GhostNavigationShellPanel} */
    GhostNavigationShellPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        label: "Shop", ...{ class: "shop__nav" },
    }));
    const __VLS_8 = __VLS_7({
        label: "Shop",
        ...{ class: "shop__nav" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['shop__nav']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "shop__links" },
    });
    /** @type {__VLS_StyleScopedClasses['shop__links']} */ ;
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(pages, {})));
    for (const [page] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (page.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (currentId.value = page.id);
                    // @ts-ignore
                    [pages, currentId,];
                } },
            ...{ class: "shop__link" },
            href: (`#${page.id}`),
            'aria-current': (page.id === currentId.value ? 'page' : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['shop__link']} */ ;
        (page.title);
        if (page.id === 'inbox') {
            let __VLS_13;
            /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
            GhostBadge;
            // @ts-ignore
            const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                size: "sm",
            }));
            const __VLS_15 = __VLS_14({
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_14));
            var __VLS_16;
            const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
            // @ts-ignore
            [currentId,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostNavigationShellContent | typeof GhostNavigationShellContent} */
    GhostNavigationShellContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "shop__header" },
    });
    /** @type {__VLS_StyleScopedClasses['shop__header']} */ ;
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostNavigationShellTrigger | typeof GhostNavigationShellTrigger} */
    GhostNavigationShellTrigger;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_27 = __VLS_26({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [GhostButton,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    if (currentPage.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "shop__page" },
        });
        /** @type {__VLS_StyleScopedClasses['shop__page']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (currentPage.value.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (currentPage.value.summary);
    }
    // @ts-ignore
    [currentPage, currentPage, currentPage,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
