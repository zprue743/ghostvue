import { ref } from 'vue';
import { GhostBadge, GhostCard, GhostCollapsible, GhostCollapsibleContent, GhostCollapsibleTrigger, } from '@ghostvue/themes';
const open = ref(true);
const checks = [
    { name: 'Unit & accessibility suite', duration: '18s', status: 'Passed' },
    { name: 'Bundle size budget', duration: '4s', status: 'Passed' },
    { name: 'Visual regression (Linux)', duration: '42s', status: 'Passed' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['release-disclosure__header']} */ ;
    /** @type {__VLS_StyleScopedClasses['release-disclosure__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "release-disclosure" },
    });
    /** @type {__VLS_StyleScopedClasses['release-disclosure']} */ ;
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
            ...{ class: "release-disclosure__header" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "release-disclosure__title-group" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__title-group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "release-disclosure__title" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "release-disclosure__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__meta']} */ ;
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
            ...{ class: "release-disclosure__body" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__body']} */ ;
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostCollapsibleTrigger | typeof GhostCollapsibleTrigger} */
        GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        (isOpen ? 'Hide verification log' : 'Show verification log');
        // @ts-ignore
        [open,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostCollapsibleContent | typeof GhostCollapsibleContent} */
        GhostCollapsibleContent;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        }));
        const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "release-disclosure__list" },
        });
        /** @type {__VLS_StyleScopedClasses['release-disclosure__list']} */ ;
        const __VLS_31 = __VLS_tryAsConstant((__VLS_unwrap(checks, {})));
        for (const [check] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (check.name),
                ...{ class: "release-disclosure__item" },
            });
            /** @type {__VLS_StyleScopedClasses['release-disclosure__item']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "release-disclosure__check-name" },
            });
            /** @type {__VLS_StyleScopedClasses['release-disclosure__check-name']} */ ;
            (check.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "release-disclosure__check-meta" },
            });
            /** @type {__VLS_StyleScopedClasses['release-disclosure__check-meta']} */ ;
            (check.duration);
            (check.status);
            // @ts-ignore
            [checks,];
        }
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
