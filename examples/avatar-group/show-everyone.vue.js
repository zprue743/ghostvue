import { GhostAvatar, GhostAvatarGroup, GhostButton, GhostPopover, GhostPopoverContent, GhostPopoverTrigger, } from '@ghostvue/themes';
const reviewers = [
    { id: 'priya', name: 'Priya Patel', role: 'Design' },
    { id: 'marcus', name: 'Marcus Chen', role: 'Engineering' },
    { id: 'lena', name: 'Lena Vogel', role: 'Accessibility' },
    { id: 'omar', name: 'Omar Said', role: 'Product' },
    { id: 'ines', name: 'Ines Duarte', role: 'Engineering' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAvatarGroup | typeof GhostAvatarGroup} */
    GhostAvatarGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        items: (__VLS_unwrap(reviewers, {})), max: (3), 'aria-label': "Reviewers",
    }));
    const __VLS_2 = __VLS_1({
        items: (__VLS_unwrap(reviewers, {})),
        max: (3),
        'aria-label': "Reviewers",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { overflow: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ hiddenItems, hiddenCount, label }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
        GhostPopover;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
        GhostPopoverTrigger;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), ...{ class: "reviewers__more" }, variant: "soft", tone: "neutral", 'aria-label': (`Show ${label}`),
        }));
        const __VLS_15 = __VLS_14({
            as: (__VLS_unwrap(GhostButton, {})),
            ...{ class: "reviewers__more" },
            variant: "soft",
            tone: "neutral",
            'aria-label': (`Show ${label}`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        /** @type {__VLS_StyleScopedClasses['reviewers__more']} */ ;
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (hiddenCount);
        // @ts-ignore
        [reviewers, GhostButton,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
        GhostPopoverContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            'aria-label': "More reviewers", placement: "bottom-start", offset: (8),
        }));
        const __VLS_21 = __VLS_20({
            'aria-label': "More reviewers",
            placement: "bottom-start",
            offset: (8),
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "reviewers__list" },
        });
        /** @type {__VLS_StyleScopedClasses['reviewers__list']} */ ;
        const __VLS_25 = __VLS_tryAsConstant((hiddenItems));
        for (const [reviewer] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (reviewer.id),
                ...{ class: "reviewers__item" },
            });
            /** @type {__VLS_StyleScopedClasses['reviewers__item']} */ ;
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostAvatar} */
            GhostAvatar;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                name: (reviewer.name), size: "sm", 'aria-hidden': "true",
            }));
            const __VLS_28 = __VLS_27({
                name: (reviewer.name),
                size: "sm",
                'aria-hidden': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (reviewer.name);
            (reviewer.role);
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
