import { GhostCard, GhostHoverCard, GhostHoverCardContent, GhostHoverCardTrigger, } from '@ghostvue/themes';
const failures = {
    'Color contrast': '3 labels below 4.5:1',
    'Focus order': 'Toolbar comes after the table',
};
const checks = [
    'Page title',
    'Page language',
    'Landmarks',
    'Heading levels',
    'Skip link',
    'Link names',
    'Button names',
    'Color contrast',
    'Text resize',
    'Reflow',
    'Text spacing',
    'Focus visible',
    'Focus order',
    'Keyboard access',
    'No keyboard trap',
    'Form labels',
    'Error messages',
    'Input purpose',
    'Image text',
    'Table headers',
    'Status messages',
    'Reduced motion',
    'Target size',
    'Session timeout',
].map((title) => {
    const failure = failures[title];
    return {
        id: title.toLowerCase().replaceAll(' ', '-'),
        title,
        result: failure ? 'Failed' : 'Passed',
        note: failure ?? 'No issues on 12 pages',
    };
});
const checksById = new Map(checks.map((check) => [check.id, check]));
function findCheck(id) {
    return id === undefined ? undefined : checksById.get(id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['checks__summary']} */ ;
    /** @type {__VLS_StyleScopedClasses['checks__cell']} */ ;
    /** @type {__VLS_StyleScopedClasses['check-details']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "checks" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "checks" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['checks']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "checks__title" },
        });
        /** @type {__VLS_StyleScopedClasses['checks__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "checks__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['checks__summary']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostHoverCard | typeof GhostHoverCard} */
    GhostHoverCard;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        openDelay: (150), closeDelay: (150),
    }));
    const __VLS_9 = __VLS_8({
        openDelay: (150),
        closeDelay: (150),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    {
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        const [{ activeValue }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "checks__strip" },
        });
        /** @type {__VLS_StyleScopedClasses['checks__strip']} */ ;
        const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(checks, {})));
        for (const [check] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (check.id),
                ...{ class: "checks__item" },
            });
            /** @type {__VLS_StyleScopedClasses['checks__item']} */ ;
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostHoverCardTrigger} */
            GhostHoverCardTrigger;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                as: "a", href: (`#${check.id}`), triggerValue: (check.id), 'aria-label': (`${check.title}: ${check.result}`), ...{ class: "checks__cell" }, ...{ class: ({ 'checks__cell--failed': check.result === 'Failed', 'checks__cell--active': check.id === activeValue, }) },
            }));
            const __VLS_16 = __VLS_15({
                as: "a",
                href: (`#${check.id}`),
                triggerValue: (check.id),
                'aria-label': (`${check.title}: ${check.result}`),
                ...{ class: "checks__cell" },
                ...{ class: ({
                        'checks__cell--failed': check.result === 'Failed',
                        'checks__cell--active': check.id === activeValue,
                    }) },
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            /** @type {__VLS_StyleScopedClasses['checks__cell']} */ ;
            /** @type {__VLS_StyleScopedClasses['checks__cell--failed']} */ ;
            /** @type {__VLS_StyleScopedClasses['checks__cell--active']} */ ;
            // @ts-ignore
            [checks,];
        }
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostHoverCardContent | typeof GhostHoverCardContent} */
        GhostHoverCardContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            offset: (8),
        }));
        const __VLS_21 = __VLS_20({
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        {
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
            if (findCheck(value)) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "check-details" },
                });
                /** @type {__VLS_StyleScopedClasses['check-details']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                (findCheck(value)?.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (findCheck(value)?.note);
                __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                    href: (`#${value}-history`),
                });
            }
            // @ts-ignore
            [];
        }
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
