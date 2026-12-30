import { shallowRef } from 'vue';
import { GhostBreadcrumb, GhostBreadcrumbEllipsis, GhostBreadcrumbItem, GhostBreadcrumbLink, GhostBreadcrumbList, GhostBreadcrumbPage, GhostBreadcrumbSeparator, GhostButton, GhostSwitch, } from '@ghostvue/themes';
const folders = [
    { name: 'Documents', href: '#documents' },
    { name: 'Contracts', href: '#contracts' },
    { name: 'Suppliers in Europe', href: '#suppliers' },
];
const narrow = shallowRef(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "demo" },
    });
    /** @type {__VLS_StyleScopedClasses['demo']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "toggle" },
    });
    /** @type {__VLS_StyleScopedClasses['toggle']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(narrow, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(narrow, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "header" },
        ...{ class: ({ narrow: __VLS_unwrap(narrow, {}) }) },
    });
    /** @type {__VLS_StyleScopedClasses['header']} */ ;
    /** @type {__VLS_StyleScopedClasses['narrow']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostBreadcrumb | typeof GhostBreadcrumb} */
    GhostBreadcrumb;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ class: "trail" }, 'aria-label': "Folder path",
    }));
    const __VLS_7 = __VLS_6({
        ...{ class: "trail" },
        'aria-label': "Folder path",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    /** @type {__VLS_StyleScopedClasses['trail']} */ ;
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostBreadcrumbList | typeof GhostBreadcrumbList} */
    GhostBreadcrumbList;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
    // @ts-ignore
    }));
    const __VLS_13 = __VLS_12({}, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostBreadcrumbItem | typeof GhostBreadcrumbItem} */
    GhostBreadcrumbItem;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostBreadcrumbLink | typeof GhostBreadcrumbLink} */
    GhostBreadcrumbLink;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        href: "#home",
    }));
    const __VLS_25 = __VLS_24({
        href: "#home",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [narrow, narrow,];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostBreadcrumbSeparator} */
    GhostBreadcrumbSeparator;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    // @ts-ignore
    [];
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostBreadcrumbItem | typeof GhostBreadcrumbItem} */
    GhostBreadcrumbItem;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        ...{ class: "collapsed" },
    }));
    const __VLS_36 = __VLS_35({
        ...{ class: "collapsed" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    /** @type {__VLS_StyleScopedClasses['collapsed']} */ ;
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostBreadcrumbEllipsis | typeof GhostBreadcrumbEllipsis} */
    GhostBreadcrumbEllipsis;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        label: "Show parent folders",
    }));
    const __VLS_42 = __VLS_41({
        label: "Show parent folders",
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
    const __VLS_46 = __VLS_tryAsConstant((__VLS_unwrap(folders, {})));
    for (const [folder] of __VLS_vFor(__VLS_nonNull(__VLS_46))) {
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostBreadcrumbLink | typeof GhostBreadcrumbLink} */
        GhostBreadcrumbLink;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
            // @ts-ignore
            key: (folder.href), href: (folder.href),
        }));
        const __VLS_49 = __VLS_48({
            key: (folder.href),
            href: (folder.href),
        }, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        (folder.name);
        // @ts-ignore
        [folders,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostBreadcrumbSeparator} */
    GhostBreadcrumbSeparator;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
    // @ts-ignore
    }));
    const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
    // @ts-ignore
    [];
    const __VLS_58 = __VLS_tryAsConstant((__VLS_unwrap(folders, {})));
    for (const [folder] of __VLS_vFor(__VLS_nonNull(__VLS_58))) {
        let __VLS_59;
        /** @ts-ignore @type { | typeof GhostBreadcrumbItem | typeof GhostBreadcrumbItem} */
        GhostBreadcrumbItem;
        // @ts-ignore
        const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
            // @ts-ignore
            key: (folder.href), ...{ class: "middle" },
        }));
        const __VLS_61 = __VLS_60({
            key: (folder.href),
            ...{ class: "middle" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_60));
        /** @type {__VLS_StyleScopedClasses['middle']} */ ;
        var __VLS_62;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
        let __VLS_65;
        /** @ts-ignore @type { | typeof GhostBreadcrumbLink | typeof GhostBreadcrumbLink} */
        GhostBreadcrumbLink;
        // @ts-ignore
        const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
            // @ts-ignore
            ...{ class: "name" }, href: (folder.href),
        }));
        const __VLS_67 = __VLS_66({
            ...{ class: "name" },
            href: (folder.href),
        }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        /** @type {__VLS_StyleScopedClasses['name']} */ ;
        var __VLS_68;
        const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
        (folder.name);
        // @ts-ignore
        [folders,];
        let __VLS_71;
        /** @ts-ignore @type { | typeof GhostBreadcrumbSeparator} */
        GhostBreadcrumbSeparator;
        // @ts-ignore
        const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        }));
        const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_76;
    /** @ts-ignore @type { | typeof GhostBreadcrumbItem | typeof GhostBreadcrumbItem} */
    GhostBreadcrumbItem;
    // @ts-ignore
    const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
    // @ts-ignore
    }));
    const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
    var __VLS_79;
    const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
    let __VLS_82;
    /** @ts-ignore @type { | typeof GhostBreadcrumbPage | typeof GhostBreadcrumbPage} */
    GhostBreadcrumbPage;
    // @ts-ignore
    const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
        // @ts-ignore
        ...{ class: "name" },
    }));
    const __VLS_84 = __VLS_83({
        ...{ class: "name" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_83));
    /** @type {__VLS_StyleScopedClasses['name']} */ ;
    var __VLS_85;
    const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_88;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
        // @ts-ignore
        size: "sm", variant: "outline",
    }));
    const __VLS_90 = __VLS_89({
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_89));
    var __VLS_91;
    const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
