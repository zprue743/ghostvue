import { useId } from 'vue';
import { GhostCard, GhostIcon } from '@ghostvue/themes';
const titleId = useId();
const icons = {
    Passed: 'M5 12.5 10 17.5 19 7',
    Failed: 'M6 6l12 12M18 6 6 18',
    Note: 'M4 6h16v10H9l-5 4z',
};
// Oldest first, which is the order that an ordered list announces.
const events = [
    {
        kind: 'Passed',
        title: 'Build finished',
        detail: 'All 48 integration checks are green.',
        at: '2026-11-03T09:12:00Z',
        time: 'Nov 3, 09:12 UTC',
    },
    {
        kind: 'Failed',
        title: 'Rollout stopped at 10%',
        detail: 'Checkout errors rose to 2.3% in eu-west.',
        at: '2026-11-03T09:40:00Z',
        time: 'Nov 3, 09:40 UTC',
    },
    {
        kind: 'Note',
        title: 'Priya Natarajan wrote a note',
        detail: 'The payment timeout was too short. Raised it to 8 seconds.',
        at: '2026-11-03T10:05:00Z',
        time: 'Nov 3, 10:05 UTC',
    },
    {
        kind: 'Passed',
        title: 'Rollout reached 100%',
        detail: 'Errors are back to 0.1% in every region.',
        at: '2026-11-04T08:30:00Z',
        time: 'Nov 4, 08:30 UTC',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(icons, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['history__event']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__event']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__event']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__marker']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__event']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__marker']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__title']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__meta']} */ ;
    /** @type {__VLS_StyleScopedClasses['history__detail']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "history" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "history" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['history']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(titleId, {})),
            ...{ class: "history__heading" },
        });
        /** @type {__VLS_StyleScopedClasses['history__heading']} */ ;
        // @ts-ignore
        [titleId,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "history__list" },
        role: "list",
        'aria-labelledby': (__VLS_unwrap(titleId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['history__list']} */ ;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(events, {})));
    for (const [event] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (event.at),
            ...{ class: "history__event" },
            'data-kind': (event.kind),
        });
        /** @type {__VLS_StyleScopedClasses['history__event']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "history__marker" },
        });
        /** @type {__VLS_StyleScopedClasses['history__marker']} */ ;
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostIcon} */
        GhostIcon;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            path: (icons.value[event.kind]),
        }));
        const __VLS_10 = __VLS_9({
            path: (icons.value[event.kind]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "history__body" },
        });
        /** @type {__VLS_StyleScopedClasses['history__body']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "history__title" },
        });
        /** @type {__VLS_StyleScopedClasses['history__title']} */ ;
        (event.title);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "history__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['history__meta']} */ ;
        (event.kind);
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (event.at),
        });
        (event.time);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "history__detail" },
        });
        /** @type {__VLS_StyleScopedClasses['history__detail']} */ ;
        (event.detail);
        // @ts-ignore
        [titleId, events, icons,];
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
