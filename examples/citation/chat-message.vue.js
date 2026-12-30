import { computed, ref } from 'vue';
import { GhostAvatar, GhostButton, GhostChatMessage, GhostCitation, GhostLink, } from '@ghostvue/themes';
const rotate = {
    index: 1,
    href: 'https://docs.example.com/exports/keys',
    title: 'Rotate a storage key',
    description: 'Exports stop until the new key is added to the destination.',
};
const incident = {
    index: 2,
    href: 'https://status.example.com/incidents/118',
    title: 'Incident 118: exports delayed',
};
const history = {
    index: 1,
    href: 'https://docs.example.com/exports/history',
    title: 'Read the export history',
};
const firstReply = {
    id: 'first',
    parts: [
        'The nightly export stopped because its storage key was rotated on Monday ',
        rotate,
        '. The outage on Sunday was a different problem ',
        incident,
        '.',
    ],
};
const secondReply = {
    id: 'second',
    parts: [
        'The storage key is no longer valid. The export history shows the last run that worked ',
        history,
        '.',
    ],
};
const reply = ref(firstReply);
const sources = computed(() => reply.value.parts.filter((part) => typeof part !== 'string'));
function answerAgain() {
    reply.value = reply.value.id === 'first' ? secondReply : firstReply;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reply, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['cited-reply__sources']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cited-reply" },
    });
    /** @type {__VLS_StyleScopedClasses['cited-reply']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
    GhostChatMessage;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        key: (reply.value.id),
    }));
    const __VLS_2 = __VLS_1({
        key: (reply.value.id),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { avatar: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            name: "Assistant", size: "sm", 'aria-hidden': "true",
        }));
        const __VLS_9 = __VLS_8({
            name: "Assistant",
            size: "sm",
            'aria-hidden': "true",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        // @ts-ignore
        [reply,];
    }
    {
        const { header: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [];
    }
    const __VLS_13 = __VLS_tryAsConstant((reply.value.parts));
    for (const [part, position] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (position),
        });
        if (typeof part === 'string') {
            (part);
        }
        else {
            let __VLS_14;
            /** @ts-ignore @type { | typeof GhostCitation} */
            GhostCitation;
            // @ts-ignore
            const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
                // @ts-ignore
                ...(part), target: "_blank",
            }));
            const __VLS_16 = __VLS_15({
                ...(part),
                target: "_blank",
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        }
        // @ts-ignore
        [reply,];
    }
    {
        const { footer: __VLS_19 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "cited-reply__sources" },
            'aria-label': "Sources",
        });
        /** @type {__VLS_StyleScopedClasses['cited-reply__sources']} */ ;
        const __VLS_20 = __VLS_tryAsConstant((__VLS_unwrap(sources, {})));
        for (const [source] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (source.index),
            });
            let __VLS_21;
            /** @ts-ignore @type { | typeof GhostLink | typeof GhostLink} */
            GhostLink;
            // @ts-ignore
            const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                // @ts-ignore
                href: (source.href), target: "_blank",
            }));
            const __VLS_23 = __VLS_22({
                href: (source.href),
                target: "_blank",
            }, ...__VLS_functionalComponentArgsRest(__VLS_22));
            var __VLS_24;
            const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
            (source.title);
            // @ts-ignore
            [sources,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_29 = __VLS_28({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    let __VLS_32;
    const __VLS_33 = {
        /** @type {typeof __VLS_32.click} */
        onClick: (answerAgain),
    };
    void __VLS_33;
    var __VLS_30;
    var __VLS_31;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
