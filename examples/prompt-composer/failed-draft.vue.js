import { onBeforeUnmount, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostInlineAlert, GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerSubmit, } from '@ghostvue/themes';
const draft = ref('Is the harbor open on Sunday?');
const log = ref([]);
const notice = ref('');
const composer = useTemplateRef('composer');
const timers = new Set();
let nextId = 1;
/** A stand-in for your request: everything but a retry fails. */
function request(id, done) {
    const timer = setTimeout(() => {
        timers.delete(timer);
        done();
    }, 700);
    timers.add(timer);
    setStatus(id, 'sending');
}
function setStatus(id, status) {
    const entry = log.value.find((candidate) => candidate.id === id);
    if (entry)
        entry.status = status;
}
function send({ text }) {
    const id = nextId++;
    notice.value = '';
    log.value.push({ id, text, status: 'sending' });
    request(id, () => {
        if (draft.value === '') {
            // Nothing new was written: put the draft back where it came from.
            log.value = log.value.filter((entry) => entry.id !== id);
            draft.value = text;
            notice.value = 'Not sent. Your message is back in the field.';
        }
        else {
            // Never replace what the person is writing now.
            setStatus(id, 'failed');
            notice.value = 'Not sent. You can retry it above.';
        }
    });
}
function retry(id, event) {
    const button = event.currentTarget;
    // The button goes away. A key press moves focus to the field first; a tap
    // leaves it alone, so that no on-screen keyboard opens.
    if (button instanceof HTMLElement && button.matches(':focus-visible')) {
        composer.value?.focus();
    }
    notice.value = '';
    request(id, () => {
        setStatus(id, 'sent');
    });
}
onBeforeUnmount(() => {
    for (const timer of timers)
        clearTimeout(timer);
});
const labels = { sending: 'Sending…', sent: 'Sent', failed: 'Not sent' };
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(labels, {});
    __VLS_withDotValue(notice, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['composer-failed__log']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-failed__log']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-failed" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-failed']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "composer-failed__log" },
        role: "list",
        'aria-label': "Messages",
    });
    /** @type {__VLS_StyleScopedClasses['composer-failed__log']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(log, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (entry.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "composer-failed__text" },
        });
        /** @type {__VLS_StyleScopedClasses['composer-failed__text']} */ ;
        (entry.text);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "composer-failed__status" },
        });
        /** @type {__VLS_StyleScopedClasses['composer-failed__status']} */ ;
        (labels.value[entry.status]);
        if (entry.status === 'failed') {
            let __VLS_1;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`Retry: ${entry.text}`),
            }));
            const __VLS_3 = __VLS_2({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
                tone: "neutral",
                'aria-label': (`Retry: ${entry.text}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_2));
            let __VLS_6;
            const __VLS_7 = {
                /** @type {typeof __VLS_6.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(entry.status === 'failed'))
                        throw 0;
                    return (retry(entry.id, $event));
                    // @ts-ignore
                    [log, labels,];
                },
            };
            void __VLS_7;
            var __VLS_4;
            var __VLS_5;
            const { default: __VLS_8 } = __VLS_nonNull(__VLS_4.slots);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    if (notice.value) {
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            tone: "danger", role: "alert",
        }));
        const __VLS_11 = __VLS_10({
            tone: "danger",
            role: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        {
            const { message: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            (notice.value);
            // @ts-ignore
            [notice, notice,];
        }
        // @ts-ignore
        [];
    }
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onSend': {} }, ref: "composer", modelValue: (__VLS_unwrap(draft, {})),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onSend': {} },
        ref: "composer",
        modelValue: (__VLS_unwrap(draft, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.send} */
        onSend: (send),
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostPromptComposerInput} */
    GhostPromptComposerInput;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        'aria-label': "Message", placeholder: "Write a message", enterkeyhint: "send",
    }));
    const __VLS_26 = __VLS_25({
        'aria-label': "Message",
        placeholder: "Write a message",
        enterkeyhint: "send",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-failed__tools" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-failed__tools']} */ ;
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
    GhostPromptComposerSubmit;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    // @ts-ignore
    [draft,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
