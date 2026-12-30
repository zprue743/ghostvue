import { ref } from 'vue';
import { GhostButton, GhostSeparator, GhostToolbar } from '@ghostvue/themes';
const action = ref('No annotation added');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(action, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "toolbar-themed-example" },
    });
    /** @type {__VLS_StyleScopedClasses['toolbar-themed-example']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Annotation tools", orientation: "vertical",
    }));
    const __VLS_2 = __VLS_1({
        label: "Annotation tools",
        orientation: "vertical",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm",
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onClick': {} },
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.click} */
        onClick: (...[$event]) => {
            void $event;
            return (action.value = 'Added a text annotation');
            // @ts-ignore
            [action,];
        },
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm",
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onClick': {} },
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.click} */
        onClick: (...[$event]) => {
            void $event;
            return (action.value = 'Added a highlight');
            // @ts-ignore
            [action,];
        },
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostSeparator} */
    GhostSeparator;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        orientation: "horizontal", decorative: (false),
    }));
    const __VLS_24 = __VLS_23({
        orientation: "horizontal",
        decorative: (false),
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_29 = __VLS_28({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    let __VLS_32;
    const __VLS_33 = {
        /** @type {typeof __VLS_32.click} */
        onClick: (...[$event]) => {
            void $event;
            return (action.value = 'No annotation added');
            // @ts-ignore
            [action,];
        },
    };
    void __VLS_33;
    var __VLS_30;
    var __VLS_31;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (action.value);
    // @ts-ignore
    [action,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
