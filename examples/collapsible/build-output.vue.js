import { ref } from 'vue';
import { GhostBadge, GhostCard, GhostCollapsible, GhostCollapsibleContent, GhostCollapsibleTrigger, GhostLink, } from '@ghostvue/themes';
const open = ref(true);
const steps = [
    { name: 'Install dependencies', duration: '12s' },
    { name: 'Type check', duration: '21s' },
    { name: 'Bundle client and server', duration: '38s' },
    { name: 'Upload to edge cache', duration: '6s' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['build-output__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "build-output" },
    });
    /** @type {__VLS_StyleScopedClasses['build-output']} */ ;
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
            ...{ class: "build-output__header" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "build-output__titles" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__titles']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "build-output__title" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "build-output__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__meta']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "success", variant: "soft", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            tone: "success",
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    }
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostCollapsible | typeof GhostCollapsible} */
    GhostCollapsible;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_15 = __VLS_14({
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    {
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        const [{ open: isOpen }] = __VLS_vSlot(__VLS_nonNull(__VLS_18));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "build-output__body" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__body']} */ ;
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostCollapsibleTrigger | typeof GhostCollapsibleTrigger} */
        GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            dataThemed: true,
        }));
        const __VLS_21 = __VLS_20({
            dataThemed: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        (isOpen ? 'Hide build steps' : 'Show build steps');
        // @ts-ignore
        [open,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostCollapsibleContent | typeof GhostCollapsibleContent} */
        GhostCollapsibleContent;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            dataThemed: true, variant: "plain",
        }));
        const __VLS_27 = __VLS_26({
            dataThemed: true,
            variant: "plain",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "build-output__steps" },
        });
        /** @type {__VLS_StyleScopedClasses['build-output__steps']} */ ;
        const __VLS_31 = __VLS_tryAsConstant((__VLS_unwrap(steps, {})));
        for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (step.name),
                ...{ class: "build-output__step" },
            });
            /** @type {__VLS_StyleScopedClasses['build-output__step']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "build-output__step-name" },
            });
            /** @type {__VLS_StyleScopedClasses['build-output__step-name']} */ ;
            (step.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "build-output__step-time" },
            });
            /** @type {__VLS_StyleScopedClasses['build-output__step-time']} */ ;
            (step.duration);
            // @ts-ignore
            [steps,];
        }
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
        GhostLink;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            href: "#build-1482-log",
        }));
        const __VLS_34 = __VLS_33({
            href: "#build-1482-log",
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
