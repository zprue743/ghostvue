import { GhostButton, GhostCard, GhostHoverCard, GhostHoverCardContent, GhostHoverCardTrigger, GhostPopover, GhostPopoverContent, GhostPopoverTrigger, } from '@ghostvue/themes';
const reviewers = [
    {
        id: 'priya',
        name: 'Priya Patel',
        status: 'Approved',
        details: [
            { term: 'Role', value: 'Design systems lead' },
            { term: 'Hours', value: '9:00 to 17:00, London' },
            { term: 'Open reviews', value: '2' },
        ],
    },
    {
        id: 'marcus',
        name: 'Marcus Chen',
        status: 'Waiting',
        details: [
            { term: 'Role', value: 'Accessibility engineer' },
            { term: 'Hours', value: '8:00 to 16:00, Toronto' },
            { term: 'Open reviews', value: '5' },
        ],
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['reviewers__link']} */ ;
    /** @type {__VLS_StyleScopedClasses['reviewer-details']} */ ;
    /** @type {__VLS_StyleScopedClasses['reviewer-details']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "reviewers" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "reviewers" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['reviewers']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "reviewers__list" },
    });
    /** @type {__VLS_StyleScopedClasses['reviewers__list']} */ ;
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(reviewers, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (person.id),
            ...{ class: "reviewers__row" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewers__row']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostHoverCard | typeof GhostHoverCard} */
        GhostHoverCard;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            openDelay: (150), closeDelay: (120),
        }));
        const __VLS_9 = __VLS_8({
            openDelay: (150),
            closeDelay: (120),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostHoverCardTrigger | typeof GhostHoverCardTrigger} */
        GhostHoverCardTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            as: "a", href: (`#${person.id}`), ...{ class: "reviewers__link" },
        }));
        const __VLS_15 = __VLS_14({
            as: "a",
            href: (`#${person.id}`),
            ...{ class: "reviewers__link" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        /** @type {__VLS_StyleScopedClasses['reviewers__link']} */ ;
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (person.name);
        // @ts-ignore
        [reviewers,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostHoverCardContent | typeof GhostHoverCardContent} */
        GhostHoverCardContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            placement: "bottom-start", offset: (8),
        }));
        const __VLS_21 = __VLS_20({
            placement: "bottom-start",
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "reviewer-details" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewer-details']} */ ;
        const __VLS_25 = __VLS_tryAsConstant((person.details));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (item.term),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
            (item.term);
            __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
            (item.value);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "reviewers__status" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewers__status']} */ ;
        (person.status);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
        GhostPopover;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        }));
        const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
        GhostPopoverTrigger;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", 'aria-label': (`Details for ${person.name}`),
        }));
        const __VLS_34 = __VLS_33({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            'aria-label': (`Details for ${person.name}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
        GhostPopoverContent;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            placement: "bottom-end", offset: (8),
        }));
        const __VLS_40 = __VLS_39({
            placement: "bottom-end",
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "reviewer-details" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewer-details']} */ ;
        const __VLS_44 = __VLS_tryAsConstant((person.details));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_44))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (item.term),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
            (item.term);
            __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
            (item.value);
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
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
