import { GhostBadge, GhostInteractiveSurface, GhostLink, } from '@ghostvue/themes';
const capabilities = [
    {
        title: 'Pointer tracking',
        tag: 'Ambient',
        description: 'Updates --ghost-pointer-x and --ghost-pointer-y smoothly on pointer move.',
        action: 'Read the styling hooks',
        href: '/components/interactive-surface#styling',
    },
    {
        title: 'Reduced motion',
        tag: 'Accessible',
        description: 'Disables spotlight tracking automatically when prefers-reduced-motion is active.',
        action: 'Review accessibility behavior',
        href: '/components/interactive-surface#accessibility-and-environment-behavior',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['surface-showcase']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "surface-showcase-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['surface-showcase-frame']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "surface-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['surface-showcase']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(capabilities, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostInteractiveSurface | typeof GhostInteractiveSurface} */
        GhostInteractiveSurface;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (item.title), ...{ class: "surface-showcase__tile" },
        }));
        const __VLS_3 = __VLS_2({
            key: (item.title),
            ...{ class: "surface-showcase__tile" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['surface-showcase__tile']} */ ;
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "surface-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['surface-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "surface-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['surface-showcase__title']} */ ;
        (item.title);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "neutral", variant: "soft", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            tone: "neutral",
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (item.tag);
        // @ts-ignore
        [capabilities,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "surface-showcase__copy" },
        });
        /** @type {__VLS_StyleScopedClasses['surface-showcase__copy']} */ ;
        (item.description);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "surface-showcase__action" },
        });
        /** @type {__VLS_StyleScopedClasses['surface-showcase__action']} */ ;
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
        GhostLink;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            href: (item.href),
        }));
        const __VLS_15 = __VLS_14({
            href: (item.href),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (item.action);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
