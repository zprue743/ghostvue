import { GhostAvatar, GhostChatMessage } from '@ghostvue/themes';
const messages = [
    {
        id: 1,
        author: 'Ada Lovelace',
        mine: false,
        at: '2026-03-02T10:42:00Z',
        time: '10:42',
        text: 'Can you review the release notes before the 2 PM cut?',
    },
    {
        id: 2,
        author: 'You',
        mine: true,
        at: '2026-03-02T10:44:00Z',
        time: '10:44',
        text: 'On it. I will leave comments in the draft by 1:30.',
    },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['chat-sides']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "chat-sides" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['chat-sides']} */ ;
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
        {
            const { avatar: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            let __VLS_8;
            /** @ts-ignore @type { | typeof GhostAvatar} */
            GhostAvatar;
            // @ts-ignore
            const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                name: (message.author), size: "sm", 'aria-hidden': "true",
            }));
            const __VLS_10 = __VLS_9({
                name: (message.author),
                size: "sm",
                'aria-hidden': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_9));
            // @ts-ignore
            [messages,];
        }
        {
            const { header: __VLS_13 } = __VLS_nonNull(__VLS_4.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chat-sides__author" },
            });
            /** @type {__VLS_StyleScopedClasses['chat-sides__author']} */ ;
            (message.author);
            __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
                datetime: (message.at),
            });
            (message.time);
            // @ts-ignore
            [];
        }
        (message.text);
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
