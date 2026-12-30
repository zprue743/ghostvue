import { ref } from 'vue';
import { GhostButton, GhostInlineAlert } from '@ghostvue/themes';
const status = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "service-health" },
        'aria-labelledby': "service-health-title",
    });
    /** @type {__VLS_StyleScopedClasses['service-health']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "service-health-title",
        ...{ class: "service-health__title" },
    });
    /** @type {__VLS_StyleScopedClasses['service-health__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "service-health__stack" },
    });
    /** @type {__VLS_StyleScopedClasses['service-health__stack']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        tone: "neutral",
    }));
    const __VLS_2 = __VLS_1({
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { title: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
    }
    {
        const { message: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    }
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        tone: "success",
    }));
    const __VLS_10 = __VLS_9({
        tone: "success",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    {
        const { title: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
    }
    {
        const { message: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    }
    {
        const { actions: __VLS_16 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "ghost",
        }));
        const __VLS_19 = __VLS_18({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "ghost",
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        let __VLS_22;
        const __VLS_23 = {
            /** @type {typeof __VLS_22.click} */
            onClick: (...[$event]) => {
                void $event;
                return (status.value = 'Opened the uptime report.');
                // @ts-ignore
                [status,];
            },
        };
        void __VLS_23;
        var __VLS_20;
        var __VLS_21;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_20.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        tone: "warning",
    }));
    const __VLS_27 = __VLS_26({
        tone: "warning",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    {
        const { title: __VLS_31 } = __VLS_nonNull(__VLS_28.slots);
        // @ts-ignore
        [];
    }
    {
        const { message: __VLS_32 } = __VLS_nonNull(__VLS_28.slots);
        // @ts-ignore
        [];
    }
    {
        const { actions: __VLS_33 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "outline",
        }));
        const __VLS_36 = __VLS_35({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        let __VLS_39;
        const __VLS_40 = {
            /** @type {typeof __VLS_39.click} */
            onClick: (...[$event]) => {
                void $event;
                return (status.value = 'Opened the replica dashboard.');
                // @ts-ignore
                [status,];
            },
        };
        void __VLS_40;
        var __VLS_37;
        var __VLS_38;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_37.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
    GhostInlineAlert;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        tone: "danger",
    }));
    const __VLS_44 = __VLS_43({
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    {
        const { title: __VLS_48 } = __VLS_nonNull(__VLS_45.slots);
        // @ts-ignore
        [];
    }
    {
        const { message: __VLS_49 } = __VLS_nonNull(__VLS_45.slots);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "service-health__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['service-health__status']} */ ;
    (status.value);
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
