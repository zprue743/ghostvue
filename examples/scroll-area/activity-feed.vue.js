import { GhostAvatar, GhostBadge, GhostCard, GhostScrollArea, } from '@ghostvue/themes';
const events = [
    {
        id: 'evt-1',
        actor: 'Ada Lovelace',
        summary: 'Published @ghostvue/themes v2.14.0',
        time: '10:42',
        tone: 'accent',
        tag: 'Release',
    },
    {
        id: 'evt-2',
        actor: 'Grace Hopper',
        summary: 'Updated contrast tokens for dark surface elevation',
        time: '10:18',
        tone: 'neutral',
        tag: 'Tokens',
    },
    {
        id: 'evt-3',
        actor: 'Alan Turing',
        summary: 'Verified Linux visual baselines across 17 showcases',
        time: '09:54',
        tone: 'neutral',
        tag: 'QA',
    },
    {
        id: 'evt-4',
        actor: 'Katherine Johnson',
        summary: 'Rotated staging deploy key for us-west-2',
        time: '09:12',
        tone: 'danger',
        tag: 'Security',
    },
    {
        id: 'evt-5',
        actor: 'Margaret Hamilton',
        summary: 'Enabled automatic rollback guard on canary cluster',
        time: '08:40',
        tone: 'accent',
        tag: 'Infra',
    },
    {
        id: 'evt-6',
        actor: 'Barbara Liskov',
        summary: 'Archived legacy icon sprite pipeline',
        time: '08:05',
        tone: 'neutral',
        tag: 'Cleanup',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(events, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['activity-feed__row']} */ ;
    /** @type {__VLS_StyleScopedClasses['activity-feed__meta']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "activity-feed" },
    });
    /** @type {__VLS_StyleScopedClasses['activity-feed']} */ ;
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
            ...{ class: "activity-feed__header" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "activity-feed__title" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            tone: "neutral", variant: "outline", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            tone: "neutral",
            variant: "outline",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        (events.value.length);
        // @ts-ignore
        [events,];
        // @ts-ignore
        [];
    }
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        label: "Recent workspace events", ...{ class: "activity-feed__scroll" },
    }));
    const __VLS_15 = __VLS_14({
        label: "Recent workspace events",
        ...{ class: "activity-feed__scroll" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    /** @type {__VLS_StyleScopedClasses['activity-feed__scroll']} */ ;
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "activity-feed__list" },
    });
    /** @type {__VLS_StyleScopedClasses['activity-feed__list']} */ ;
    const __VLS_19 = __VLS_tryAsConstant((events.value));
    for (const [event] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (event.id),
            ...{ class: "activity-feed__row" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__row']} */ ;
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            name: (event.actor), size: "sm",
        }));
        const __VLS_22 = __VLS_21({
            name: (event.actor),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "activity-feed__content" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__content']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "activity-feed__actor" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__actor']} */ ;
        (event.actor);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "activity-feed__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__summary']} */ ;
        (event.summary);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "activity-feed__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__meta']} */ ;
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            tone: (event.tone), variant: "soft", size: "sm",
        }));
        const __VLS_27 = __VLS_26({
            tone: (event.tone),
            variant: "soft",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        (event.tag);
        // @ts-ignore
        [events,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "activity-feed__time" },
        });
        /** @type {__VLS_StyleScopedClasses['activity-feed__time']} */ ;
        (event.time);
        // @ts-ignore
        [];
    }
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
