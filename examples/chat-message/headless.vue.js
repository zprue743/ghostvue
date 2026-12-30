import { GhostAvatar, GhostChatMessage } from '@ghostvue/vue';
const messages = [
    {
        id: 1,
        author: 'Maya Okafor',
        mine: false,
        at: '2026-03-02T14:05:00Z',
        time: '14:05',
        text: 'Is checkout-api live in eu-west yet?',
    },
    {
        id: 2,
        author: 'You',
        mine: true,
        at: '2026-03-02T14:06:00Z',
        time: '14:06',
        text: 'Yes, it went live five minutes ago. Health checks are green.',
        delivery: 'Read',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-chat-message']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "chat-headless" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['chat-headless']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.id),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
        GhostChatMessage;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            side: (message.mine ? 'end' : 'start'),
        }));
        const __VLS_3 = __VLS_2({
            side: (message.mine ? 'end' : 'start'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        if (!message.mine) {
            {
                const { avatar: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
                let __VLS_8;
                /** @ts-ignore @type { | typeof GhostAvatar} */
                GhostAvatar;
                // @ts-ignore
                const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                    // @ts-ignore
                    ...{ class: "chat-headless__avatar" }, name: (message.author), 'aria-hidden': "true",
                }));
                const __VLS_10 = __VLS_9({
                    ...{ class: "chat-headless__avatar" },
                    name: (message.author),
                    'aria-hidden': "true",
                }, ...__VLS_functionalComponentArgsRest(__VLS_9));
                /** @type {__VLS_StyleScopedClasses['chat-headless__avatar']} */ ;
                // @ts-ignore
                [messages,];
            }
        }
        {
            const { header: __VLS_13 } = __VLS_nonNull(__VLS_4.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chat-headless__author" },
            });
            /** @type {__VLS_StyleScopedClasses['chat-headless__author']} */ ;
            (message.author);
            __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
                datetime: (message.at),
            });
            (message.time);
            // @ts-ignore
            [];
        }
        (message.text);
        if ('delivery' in message) {
            {
                const { footer: __VLS_14 } = __VLS_nonNull(__VLS_4.slots);
                (message.delivery);
                // @ts-ignore
                [];
            }
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
    GhostChatMessage;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        status: "typing", typingLabel: "Maya Okafor is typing",
    }));
    const __VLS_17 = __VLS_16({
        status: "typing",
        typingLabel: "Maya Okafor is typing",
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    {
        const { avatar: __VLS_21 } = __VLS_nonNull(__VLS_18.slots);
        let __VLS_22;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
            // @ts-ignore
            ...{ class: "chat-headless__avatar" }, name: "Maya Okafor", 'aria-hidden': "true",
        }));
        const __VLS_24 = __VLS_23({
            ...{ class: "chat-headless__avatar" },
            name: "Maya Okafor",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_23));
        /** @type {__VLS_StyleScopedClasses['chat-headless__avatar']} */ ;
        // @ts-ignore
        [];
    }
    {
        const { header: __VLS_27 } = __VLS_nonNull(__VLS_18.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chat-headless__author" },
        });
        /** @type {__VLS_StyleScopedClasses['chat-headless__author']} */ ;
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
