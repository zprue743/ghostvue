import { ref } from 'vue';
import { GhostButton, GhostDrawer, GhostDrawerClose, GhostDrawerContent, GhostDrawerDescription, GhostDrawerTitle, GhostDrawerTrigger, } from '@ghostvue/themes';
const open = ref(false);
const selections = ref(0);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(selections, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "drawer-non-modal" },
    });
    /** @type {__VLS_StyleScopedClasses['drawer-non-modal']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDrawer | typeof GhostDrawer} */
    GhostDrawer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        open: (open.value), modal: (false),
    }));
    const __VLS_2 = __VLS_1({
        open: (open.value),
        modal: (false),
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
    (open.value ? 'Hide' : 'Show');
    // @ts-ignore
    [open, open, GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDrawerContent | typeof GhostDrawerContent} */
    GhostDrawerContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDrawerTitle | typeof GhostDrawerTitle} */
    GhostDrawerTitle;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    // @ts-ignore
    [];
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostDrawerDescription | typeof GhostDrawerDescription} */
    GhostDrawerDescription;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostDrawerClose | typeof GhostDrawerClose} */
    GhostDrawerClose;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), size: "sm",
    }));
    const __VLS_32 = __VLS_31({
        as: (__VLS_unwrap(GhostButton, {})),
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [GhostButton,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "soft", tone: "neutral",
    }));
    const __VLS_38 = __VLS_37({
        ...{ 'onClick': {} },
        variant: "soft",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    let __VLS_41;
    const __VLS_42 = {
        /** @type {typeof __VLS_41.click} */
        onClick: (...[$event]) => {
            void $event;
            return (selections.value += 1);
            // @ts-ignore
            [selections,];
        },
    };
    void __VLS_42;
    var __VLS_39;
    var __VLS_40;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_39.slots);
    (selections.value);
    // @ts-ignore
    [selections,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
