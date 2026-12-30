import { ref } from 'vue';
import { GhostButton, GhostDropdownMenu, GhostDropdownMenuCheckboxItem, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostSubmenu, GhostSubmenuContent, GhostSubmenuTrigger, } from '@ghostvue/themes';
const includeNotes = ref(false);
const message = ref('Choose a format to export this report.');
function exportReport(format) {
    message.value = `Prepared ${format}${includeNotes.value ? ' with notes' : ''}.`;
}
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
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        'aria-label': "Report actions",
    }));
    const __VLS_14 = __VLS_13({
        'aria-label': "Report actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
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
            return (message.value = 'Report copied.');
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
        portal: true,
    }));
    const __VLS_40 = __VLS_39({
        portal: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_39));
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostDropdownMenuCheckboxItem | typeof GhostDropdownMenuCheckboxItem} */
    GhostDropdownMenuCheckboxItem;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        checked: (__VLS_unwrap(includeNotes, {})),
    }));
    const __VLS_46 = __VLS_45({
        checked: (__VLS_unwrap(includeNotes, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_45));
    var __VLS_47;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
    // @ts-ignore
    [includeNotes,];
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_52 = __VLS_51({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    let __VLS_55;
    const __VLS_56 = {
        /** @type {typeof __VLS_55.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (exportReport('PDF'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_56;
    var __VLS_53;
    var __VLS_54;
    const { default: __VLS_57 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [];
    let __VLS_58;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_60 = __VLS_59({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_59));
    let __VLS_63;
    const __VLS_64 = {
        /** @type {typeof __VLS_63.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (exportReport('CSV'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_64;
    var __VLS_61;
    var __VLS_62;
    const { default: __VLS_65 } = __VLS_nonNull(__VLS_61.slots);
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
