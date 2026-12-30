import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostChatMessage, GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerStop, GhostPromptComposerSubmit, } from '@ghostvue/themes';
let nextId = 3;
const messages = ref([
    {
        id: 1,
        author: 'You',
        text: 'Can we walk to the island today?',
        status: 'complete',
    },
    {
        id: 2,
        author: 'Assistant',
        text: 'Yes, at low tide. When do you leave?',
        status: 'complete',
    },
]);
const announcement = ref('');
const reply = shallowRef(null);
/** Stands in for a streamed response: chunks of uneven size and spacing. */
async function* fetchReply() {
    const chunks = [
        [600, 'Low'],
        [90, ' tide is at 14:20 today'],
        [320, ' and at'],
        [40, ' 02:45 tomorrow.'],
        [500, ' The sandbar is dry for about an hour'],
        [120, ' on either side,'],
        [280, ' so leave the island'],
        [60, ' by'],
        [420, ' 15:15 at the latest.'],
    ];
    for (const [delay, text] of chunks) {
        await new Promise((resolve) => setTimeout(resolve, delay));
        yield text;
    }
}
async function send({ text }) {
    messages.value.push({
        id: nextId++,
        author: 'You',
        text: text.trim(),
        status: 'complete',
    });
    const messageId = nextId++;
    const controller = new AbortController();
    messages.value.push({
        id: messageId,
        author: 'Assistant',
        text: '',
        status: 'typing',
    });
    reply.value = { messageId, controller };
    announcement.value = 'Assistant is replying';
    // A real app passes `controller.signal` to `fetch` as well.
    for await (const chunk of fetchReply()) {
        if (controller.signal.aborted)
            return;
        const message = messages.value.find(({ id }) => id === messageId);
        if (!message)
            return;
        message.status = 'streaming';
        message.text += chunk;
    }
    if (controller.signal.aborted)
        return;
    const message = messages.value.find(({ id }) => id === messageId);
    if (message)
        message.status = 'complete';
    reply.value = null;
    announcement.value = 'Assistant replied';
}
/** Stop can come twice for one reply; the second time there is no reply. */
function stop() {
    if (!reply.value)
        return;
    const { messageId, controller } = reply.value;
    controller.abort();
    reply.value = null;
    const message = messages.value.find(({ id }) => id === messageId);
    if (message?.status === 'typing') {
        // Nothing has arrived, so there is nothing to keep.
        messages.value = messages.value.filter(({ id }) => id !== messageId);
    }
    else if (message) {
        message.status = 'complete';
        message.stopped = true;
    }
    announcement.value = 'Reply stopped';
}
onBeforeUnmount(() => {
    reply.value?.controller.abort();
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reply, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['composer-text__log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "composer-text" },
        'aria-label': "Tide chat",
    });
    /** @type {__VLS_StyleScopedClasses['composer-text']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "composer-text__log" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['composer-text__log']} */ ;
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
            side: (message.author === 'You' ? 'end' : 'start'), status: (message.status), typingLabel: "Assistant is typing",
        }));
        const __VLS_3 = __VLS_2({
            side: (message.author === 'You' ? 'end' : 'start'),
            status: (message.status),
            typingLabel: "Assistant is typing",
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        {
            const { header: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            (message.author);
            // @ts-ignore
            [messages,];
        }
        (message.text);
        if (message.stopped) {
            {
                const { footer: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
                // @ts-ignore
                [];
            }
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        role: "status",
    }));
    const __VLS_11 = __VLS_10({
        role: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [announcement,];
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        ...{ 'onSend': {} }, ...{ 'onStop': {} }, busy: (reply.value !== null),
    }));
    const __VLS_17 = __VLS_16({
        ...{ 'onSend': {} },
        ...{ 'onStop': {} },
        busy: (reply.value !== null),
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    let __VLS_20;
    const __VLS_21 = {
        /** @type {typeof __VLS_20.send} */
        onSend: (send),
    };
    void __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_20.stop} */
        onStop: (stop),
    };
    void __VLS_22;
    var __VLS_18;
    var __VLS_19;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostPromptComposerInput} */
    GhostPromptComposerInput;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        'aria-label': "Message", placeholder: "Ask about the tides", enterkeyhint: "send",
    }));
    const __VLS_26 = __VLS_25({
        'aria-label': "Message",
        placeholder: "Ask about the tides",
        enterkeyhint: "send",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-text__tools" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-text__tools']} */ ;
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostPromptComposerStop} */
    GhostPromptComposerStop;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
    GhostPromptComposerSubmit;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    // @ts-ignore
    [reply,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
