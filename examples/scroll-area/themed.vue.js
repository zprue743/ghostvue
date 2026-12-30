import { GhostScrollArea } from '@ghostvue/themes';
const messages = [
    { from: 'Billing', subject: 'Invoice INV-2048 is ready' },
    { from: 'Ada Lovelace', subject: 'Review requested on the tokens PR' },
    { from: 'Status', subject: 'Scheduled maintenance on Saturday' },
    { from: 'Grace Hopper', subject: 'Release notes draft for v2.15' },
    { from: 'Security', subject: 'New sign-in from Berlin' },
    { from: 'Alan Turing', subject: 'Visual baselines updated' },
    { from: 'Support', subject: 'Ticket 3141 was resolved' },
    { from: 'Margaret Hamilton', subject: 'Canary rollback guard enabled' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "scroll-area-themed-example" },
    });
    /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Inbox", ...{ class: "scroll-area-themed-example__box" }, dataTestid: "scroll-area-themed",
    }));
    const __VLS_2 = __VLS_1({
        label: "Inbox",
        ...{ class: "scroll-area-themed-example__box" },
        dataTestid: "scroll-area-themed",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example__box']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "scroll-area-themed-example__list" },
    });
    /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example__list']} */ ;
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.subject),
            ...{ class: "scroll-area-themed-example__message" },
        });
        /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example__message']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "scroll-area-themed-example__from" },
        });
        /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example__from']} */ ;
        (message.from);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "scroll-area-themed-example__subject" },
        });
        /** @type {__VLS_StyleScopedClasses['scroll-area-themed-example__subject']} */ ;
        (message.subject);
        // @ts-ignore
        [messages,];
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
