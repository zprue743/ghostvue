import { GhostBadge, GhostCard } from '@ghostvue/themes';
const channels = [
    {
        name: 'v2.14.0-stable',
        notes: 'Promoted across all production edges',
        label: 'Recommended',
        variant: 'solid',
        tone: 'accent',
    },
    {
        name: 'v2.15.0-rc.2',
        notes: 'Canary validation in staging cluster',
        label: 'Preview',
        variant: 'soft',
        tone: 'neutral',
    },
    {
        name: 'v2.13.4-lts',
        notes: 'Security maintenance window ends Dec 31',
        label: 'Deprecated',
        variant: 'outline',
        tone: 'danger',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['badge-showcase__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "badge-showcase" },
    });
    /** @type {__VLS_StyleScopedClasses['badge-showcase']} */ ;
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
            ...{ class: "badge-showcase__header" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "badge-showcase__title" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            variant: "ghost", tone: "neutral", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            variant: "ghost",
            tone: "neutral",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "badge-showcase__list" },
    });
    /** @type {__VLS_StyleScopedClasses['badge-showcase__list']} */ ;
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(channels, {})));
    for (const [channel] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (channel.name),
            ...{ class: "badge-showcase__row" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "badge-showcase__info" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__info']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "badge-showcase__name" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__name']} */ ;
        (channel.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "badge-showcase__notes" },
        });
        /** @type {__VLS_StyleScopedClasses['badge-showcase__notes']} */ ;
        (channel.notes);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            variant: (channel.variant), tone: (channel.tone), size: "sm",
        }));
        const __VLS_16 = __VLS_15({
            variant: (channel.variant),
            tone: (channel.tone),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        (channel.label);
        // @ts-ignore
        [channels,];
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
