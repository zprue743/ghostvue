import { GhostButton, GhostDrawer, GhostDrawerClose, GhostDrawerContent, GhostDrawerOverlay, GhostDrawerTitle, GhostDrawerTrigger, GhostNavigationMenu, GhostNavigationMenuContent, GhostNavigationMenuItem, GhostNavigationMenuList, GhostNavigationMenuTrigger, } from '@ghostvue/themes';
import { ref } from 'vue';
const isOpen = ref(false);
const sections = [
    { value: 'products', label: 'Products', links: ['Billing', 'Invoices'] },
    { value: 'resources', label: 'Resources', links: ['Guides', 'Status'] },
];
function closeOnLink(event) {
    if (event.target instanceof Element && event.target.closest('a')) {
        isOpen.value = false;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDrawer | typeof GhostDrawer} */
    GhostDrawer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (__VLS_unwrap(isOpen, {})),
    }));
    const __VLS_2 = __VLS_1({
        open: (__VLS_unwrap(isOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDrawerTrigger | typeof GhostDrawerTrigger} */
    GhostDrawerTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [isOpen, GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDrawerOverlay} */
    GhostDrawerOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDrawerContent | typeof GhostDrawerContent} */
    GhostDrawerContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDrawerTitle | typeof GhostDrawerTitle} */
    GhostDrawerTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostNavigationMenu | typeof GhostNavigationMenu} */
    GhostNavigationMenu;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        ...{ 'onClick': {} }, 'aria-label': "Main", orientation: "vertical",
    }));
    const __VLS_31 = __VLS_30({
        ...{ 'onClick': {} },
        'aria-label': "Main",
        orientation: "vertical",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    let __VLS_34;
    const __VLS_35 = {
        /** @type {typeof __VLS_34.click} */
        onClick: (closeOnLink),
    };
    void __VLS_35;
    var __VLS_32;
    var __VLS_33;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostNavigationMenuList | typeof GhostNavigationMenuList} */
    GhostNavigationMenuList;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
    // @ts-ignore
    }));
    const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
    const __VLS_43 = __VLS_tryAsConstant((__VLS_unwrap(sections, {})));
    for (const [section] of __VLS_vFor(__VLS_nonNull(__VLS_43))) {
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostNavigationMenuItem | typeof GhostNavigationMenuItem} */
        GhostNavigationMenuItem;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
            // @ts-ignore
            key: (section.value), value: (section.value),
        }));
        const __VLS_46 = __VLS_45({
            key: (section.value),
            value: (section.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostNavigationMenuTrigger | typeof GhostNavigationMenuTrigger} */
        GhostNavigationMenuTrigger;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        }));
        const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        (section.label);
        // @ts-ignore
        [sections,];
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostNavigationMenuContent | typeof GhostNavigationMenuContent} */
        GhostNavigationMenuContent;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        }));
        const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
        const __VLS_62 = __VLS_tryAsConstant((section.links));
        for (const [link] of __VLS_vFor(__VLS_nonNull(__VLS_62))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (link),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                href: (`#${link.toLowerCase()}`),
            });
            (link);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_63;
    /** @ts-ignore @type { | typeof GhostNavigationMenuItem | typeof GhostNavigationMenuItem} */
    GhostNavigationMenuItem;
    // @ts-ignore
    const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
    // @ts-ignore
    }));
    const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
    var __VLS_66;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        href: "#pricing",
    });
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
    GhostDrawerClose;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
    }));
    const __VLS_71 = __VLS_70({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
    var __VLS_72;
    const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
    // @ts-ignore
    [GhostButton,];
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
