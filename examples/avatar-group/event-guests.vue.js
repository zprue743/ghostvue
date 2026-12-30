import { GhostAvatarGroup } from '@ghostvue/themes';
// The server sends the first few guests and the size of the whole list.
const guests = [
    { id: 'g-1', name: 'Noor Haddad' },
    { id: 'g-2', name: 'Ben Ortiz' },
    { id: 'g-3', name: 'Cara Ngo' },
];
const guestCount = 128;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "event" },
    });
    /** @type {__VLS_StyleScopedClasses['event']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAvatarGroup} */
    GhostAvatarGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        size: "sm", items: (__VLS_unwrap(guests, {})), total: (__VLS_unwrap(guestCount, {})), messages: ({ overflow: (count) => `${count} more guests` }), 'aria-label': "Guests",
    }));
    const __VLS_2 = __VLS_1({
        size: "sm",
        items: (__VLS_unwrap(guests, {})),
        total: (__VLS_unwrap(guestCount, {})),
        messages: ({ overflow: (count) => `${count} more guests` }),
        'aria-label': "Guests",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "event__text" },
    });
    /** @type {__VLS_StyleScopedClasses['event__text']} */ ;
    (__VLS_unwrap(guestCount, {}));
    // @ts-ignore
    [guests, guestCount, guestCount,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
