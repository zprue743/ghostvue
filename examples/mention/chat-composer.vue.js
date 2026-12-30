import { computed, ref } from 'vue';
import { GhostMention, GhostMentionContent, GhostMentionEmpty, GhostMentionInput, GhostMentionOption, } from '@ghostvue/themes';
const triggers = [
    { char: '@' },
    { char: '/', at: 'line' },
];
const people = ['mary', 'mark', 'jamal', 'priya'];
const commands = [
    { id: 'mute', name: 'mute', hint: 'Stop notifications for this channel' },
    { id: 'clear', name: 'clear', hint: 'Empty the message field' },
];
const message = ref('');
const query = ref('');
const sent = ref(['Welcome to the channel.']);
const status = ref('');
const matchingPeople = computed(() => people.filter((handle) => handle.startsWith(query.value.toLowerCase())));
const matchingCommands = computed(() => commands.filter(({ name }) => name.startsWith(query.value.toLowerCase())));
function search(event) {
    query.value = event.query;
}
function run(selection) {
    if (selection.trigger !== '/')
        return;
    if (selection.value === 'clear') {
        message.value = '';
        status.value = 'Message field emptied.';
    }
    else {
        status.value = 'Notifications are off.';
    }
}
function send() {
    const text = message.value.trim();
    if (text === '')
        return;
    sent.value = [...sent.value, text];
    message.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['messages']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat" },
    });
    /** @type {__VLS_StyleScopedClasses['chat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "messages" },
        'aria-label': "Messages",
    });
    /** @type {__VLS_StyleScopedClasses['messages']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(sent, {})));
    for (const [text, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (index),
        });
        (text);
        // @ts-ignore
        [sent,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (send) },
    });
    let __VLS_1;
    /** @ts-ignore @type { | typeof GhostMention | typeof GhostMention} */
    GhostMention;
    // @ts-ignore
    const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        ...{ 'onSearch': {} }, ...{ 'onSelect': {} }, modelValue: (__VLS_unwrap(message, {})), triggers: (__VLS_unwrap(triggers, {})),
    }));
    const __VLS_3 = __VLS_2({
        ...{ 'onSearch': {} },
        ...{ 'onSelect': {} },
        modelValue: (__VLS_unwrap(message, {})),
        triggers: (__VLS_unwrap(triggers, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_2));
    let __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_6.search} */
        onSearch: (search),
    };
    void __VLS_7;
    const __VLS_8 = {
        /** @type {typeof __VLS_6.select} */
        onSelect: (run),
    };
    void __VLS_8;
    var __VLS_4;
    var __VLS_5;
    const { default: __VLS_9 } = __VLS_nonNull(__VLS_4.slots);
    {
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_4.slots);
        const [{ trigger }] = __VLS_vSlot(__VLS_nonNull(__VLS_10));
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostMentionInput} */
        GhostMentionInput;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            'aria-label': "Message", placeholder: "Message, @ for people, / for commands", rows: (1), maxRows: (6), autoResize: true, submitOnEnter: true,
        }));
        const __VLS_13 = __VLS_12({
            'aria-label': "Message",
            placeholder: "Message, @ for people, / for commands",
            rows: (1),
            maxRows: (6),
            autoResize: true,
            submitOnEnter: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostMentionContent | typeof GhostMentionContent} */
        GhostMentionContent;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        }));
        const __VLS_18 = __VLS_17({}, ...__VLS_functionalComponentArgsRest(__VLS_17));
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        if (trigger === '@') {
            const __VLS_22 = __VLS_tryAsConstant((__VLS_unwrap(matchingPeople, {})));
            for (const [handle] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                let __VLS_23;
                /** @ts-ignore @type { | typeof GhostMentionOption} */
                GhostMentionOption;
                // @ts-ignore
                const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                    // @ts-ignore
                    key: (handle), value: (handle), textValue: (handle),
                }));
                const __VLS_25 = __VLS_24({
                    key: (handle),
                    value: (handle),
                    textValue: (handle),
                }, ...__VLS_functionalComponentArgsRest(__VLS_24));
                // @ts-ignore
                [message, triggers, matchingPeople,];
            }
        }
        else {
            const __VLS_28 = __VLS_tryAsConstant((__VLS_unwrap(matchingCommands, {})));
            for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                let __VLS_29;
                /** @ts-ignore @type { | typeof GhostMentionOption | typeof GhostMentionOption} */
                GhostMentionOption;
                // @ts-ignore
                const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                    // @ts-ignore
                    key: (command.id), value: (command.id), textValue: (command.name), insertText: "",
                }));
                const __VLS_31 = __VLS_30({
                    key: (command.id),
                    value: (command.id),
                    textValue: (command.name),
                    insertText: "",
                }, ...__VLS_functionalComponentArgsRest(__VLS_30));
                var __VLS_32;
                const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "command" },
                });
                /** @type {__VLS_StyleScopedClasses['command']} */ ;
                (command.name);
                (command.hint);
                // @ts-ignore
                [matchingCommands,];
                // @ts-ignore
                [];
            }
        }
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostMentionEmpty | typeof GhostMentionEmpty} */
        GhostMentionEmpty;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
        // @ts-ignore
        }));
        const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
