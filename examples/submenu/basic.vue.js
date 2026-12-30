import { ref } from 'vue';
import { GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostSubmenu, GhostSubmenuContent, GhostSubmenuTrigger, } from '@ghostvue/vue';
const message = ref('No file shared yet.');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(message, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "share-menu" }, offset: (8), placement: "bottom-start",
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "share-menu" },
        offset: (8),
        placement: "bottom-start",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['share-menu']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_20 = __VLS_19({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    let __VLS_23;
    const __VLS_24 = {
        /** @type {typeof __VLS_23.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (message.value = 'Link copied.');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_24;
    var __VLS_21;
    var __VLS_22;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_21.slots);
    // @ts-ignore
    [];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
    GhostSubmenu;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    var __VLS_29;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
    GhostSubmenuTrigger;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
    // @ts-ignore
    }));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    var __VLS_35;
    const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
    // @ts-ignore
    [];
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
    GhostSubmenuContent;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        // @ts-ignore
        ...{ class: "share-menu" },
    }));
    const __VLS_40 = __VLS_39({
        ...{ class: "share-menu" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_39));
    /** @type {__VLS_StyleScopedClasses['share-menu']} */ ;
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_46 = __VLS_45({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    let __VLS_49;
    const __VLS_50 = {
        /** @type {typeof __VLS_49.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (message.value = 'Sent by email.');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_50;
    var __VLS_47;
    var __VLS_48;
    const { default: __VLS_51 } = __VLS_nonNull(__VLS_47.slots);
    // @ts-ignore
    [];
    let __VLS_52;
    /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
    GhostSubmenu;
    // @ts-ignore
    const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
    // @ts-ignore
    }));
    const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
    var __VLS_55;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
    GhostSubmenuTrigger;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
    // @ts-ignore
    }));
    const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
    var __VLS_61;
    const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
    // @ts-ignore
    [];
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
    GhostSubmenuContent;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        ...{ class: "share-menu" },
    }));
    const __VLS_66 = __VLS_65({
        ...{ class: "share-menu" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_65));
    /** @type {__VLS_StyleScopedClasses['share-menu']} */ ;
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_72 = __VLS_71({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    let __VLS_75;
    const __VLS_76 = {
        /** @type {typeof __VLS_75.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (message.value = 'Sent to Design.');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_76;
    var __VLS_73;
    var __VLS_74;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    let __VLS_78;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_80 = __VLS_79({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_79));
    let __VLS_83;
    const __VLS_84 = {
        /** @type {typeof __VLS_83.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (message.value = 'Sent to Support.');
            // @ts-ignore
            [message,];
        },
    };
    void __VLS_84;
    var __VLS_81;
    var __VLS_82;
    const { default: __VLS_85 } = __VLS_nonNull(__VLS_81.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_86;
    /** @ts-ignore @type { | typeof GhostSubmenu | typeof GhostSubmenu} */
    GhostSubmenu;
    // @ts-ignore
    const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
    // @ts-ignore
    }));
    const __VLS_88 = __VLS_87({}, ...__VLS_functionalComponentArgsRest(__VLS_87));
    var __VLS_89;
    const { default: __VLS_91 } = __VLS_nonNull(__VLS_89.slots);
    let __VLS_92;
    /** @ts-ignore @type { | typeof GhostSubmenuTrigger | typeof GhostSubmenuTrigger} */
    GhostSubmenuTrigger;
    // @ts-ignore
    const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
        // @ts-ignore
        disabled: true,
    }));
    const __VLS_94 = __VLS_93({
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_93));
    var __VLS_95;
    const { default: __VLS_97 } = __VLS_nonNull(__VLS_95.slots);
    // @ts-ignore
    [];
    let __VLS_98;
    /** @ts-ignore @type { | typeof GhostSubmenuContent | typeof GhostSubmenuContent} */
    GhostSubmenuContent;
    // @ts-ignore
    const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
        // @ts-ignore
        ...{ class: "share-menu" },
    }));
    const __VLS_100 = __VLS_99({
        ...{ class: "share-menu" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_99));
    /** @type {__VLS_StyleScopedClasses['share-menu']} */ ;
    var __VLS_101;
    const { default: __VLS_103 } = __VLS_nonNull(__VLS_101.slots);
    let __VLS_104;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_105 = __VLS_asFunctionalComponent1(__VLS_104, new __VLS_104({
    // @ts-ignore
    }));
    const __VLS_106 = __VLS_105({}, ...__VLS_functionalComponentArgsRest(__VLS_105));
    var __VLS_107;
    const { default: __VLS_109 } = __VLS_nonNull(__VLS_107.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (message.value);
    // @ts-ignore
    [message,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
