import { ref } from 'vue';
import { GhostButton, GhostCard, GhostSeparator, GhostToolbar, } from '@ghostvue/themes';
const lastAction = ref('No formatting action applied yet');
function runAction(name) {
    lastAction.value = `Applied: ${name}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['toolbar-showcase__header']} */ ;
    /** @type {__VLS_StyleScopedClasses['toolbar-showcase__status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toolbar-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar-showcase']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "toolbar-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['toolbar-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "toolbar-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['toolbar-showcase__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "toolbar-showcase__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['toolbar-showcase__status']} */ ;
        (__VLS_unwrap(lastAction, {}));
        // @ts-ignore
        [lastAction,];
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        label: "Document formatting",
    }));
    const __VLS_9 = __VLS_8({
        label: "Document formatting",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_15 = __VLS_14({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    const __VLS_19 = {
        /** @type {typeof __VLS_18.click} */
        onClick: (...[$event]) => {
            void $event;
            return (runAction('Bold'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_19;
    var __VLS_16;
    var __VLS_17;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [];
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_23 = __VLS_22({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    let __VLS_26;
    const __VLS_27 = {
        /** @type {typeof __VLS_26.click} */
        onClick: (...[$event]) => {
            void $event;
            return (runAction('Italic'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_27;
    var __VLS_24;
    var __VLS_25;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_31 = __VLS_30({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    let __VLS_34;
    const __VLS_35 = {
        /** @type {typeof __VLS_34.click} */
        onClick: (...[$event]) => {
            void $event;
            return (runAction('Code'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_35;
    var __VLS_32;
    var __VLS_33;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostSeparator} */
    GhostSeparator;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        orientation: "vertical",
    }));
    const __VLS_39 = __VLS_38({
        orientation: "vertical",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_44 = __VLS_43({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    let __VLS_47;
    const __VLS_48 = {
        /** @type {typeof __VLS_47.click} */
        onClick: (...[$event]) => {
            void $event;
            return (runAction('Insert link'));
            // @ts-ignore
            [];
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
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "danger",
    }));
    const __VLS_52 = __VLS_51({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_51));
    let __VLS_55;
    const __VLS_56 = {
        /** @type {typeof __VLS_55.click} */
        onClick: (...[$event]) => {
            void $event;
            return (runAction('Clear formatting'));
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
