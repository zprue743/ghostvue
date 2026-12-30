import { GhostAvatar, GhostChatMessage } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['chat-typing']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "chat-typing" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['chat-typing']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
    GhostChatMessage;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        side: "end",
    }));
    const __VLS_2 = __VLS_1({
        side: "end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chat-typing__author" },
        });
        /** @type {__VLS_StyleScopedClasses['chat-typing__author']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: "2026-03-02T10:44:00Z",
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({});
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
    GhostChatMessage;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        status: "typing", typingLabel: "Grace Hopper is typing",
    }));
    const __VLS_9 = __VLS_8({
        status: "typing",
        typingLabel: "Grace Hopper is typing",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    {
        const { avatar: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            name: "Grace Hopper", size: "sm", 'aria-hidden': "true",
        }));
        const __VLS_16 = __VLS_15({
            name: "Grace Hopper",
            size: "sm",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    }
    {
        const { header: __VLS_19 } = __VLS_nonNull(__VLS_10.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chat-typing__author" },
        });
        /** @type {__VLS_StyleScopedClasses['chat-typing__author']} */ ;
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
