import { onBeforeUnmount, ref, useId, useTemplateRef } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostAvatar, GhostButton, GhostChatMessage, GhostCheckbox, GhostInlineAlert, GhostReasoning, GhostScrollArea, GhostTextarea, } from '@ghostvue/themes';
const ASSISTANT = 'Assistant';
const ME = 'You';
const REPLY = 'Thanks for the details. I checked your workspace: the nightly export ' +
    'stopped after the storage key was rotated on Monday. Open Settings, then ' +
    'Integrations, and reconnect the storage bucket with the new key. The next ' +
    'export runs at 02:00 UTC and will include every report you missed this ' +
    'week. Reply here if the export still fails after that.';
const STEPS = ['Read the export log', 'Checked the storage settings'];
/** Milliseconds between simulated progress summaries. */
const STEP_MS = 600;
/** Milliseconds between simulated chunks of a streamed reply. */
const CHUNK_MS = 120;
const headingId = useId();
const hintId = useId();
let nextId = 1;
const messages = ref([
    message(ASSISTANT, false, 'Hi! How can I help with your workspace today?'),
    message(ME, true, 'Our nightly report export did not arrive this morning.'),
    message(ASSISTANT, false, 'Sorry about that. Which workspace is it, and when did the last export arrive?'),
    message(ME, true, 'Workspace "Northwind ops". The last one came on Sunday night.'),
    message(ASSISTANT, false, 'Thanks. Is anything else failing, or only the export?'),
    message(ME, true, 'Only the export. Dashboards still load fine.'),
]);
const draft = ref('');
const sending = ref(false);
const following = ref(true);
const unread = ref(0);
const announcement = ref('');
const dropNextReply = ref(false);
const composer = useTemplateRef('composer');
const timers = new Set();
function later(callback, delay) {
    const timer = setTimeout(() => {
        timers.delete(timer);
        callback();
    }, delay);
    timers.add(timer);
}
onBeforeUnmount(() => {
    for (const timer of timers)
        clearTimeout(timer);
    timers.clear();
});
function message(author, mine, text, status = 'complete') {
    const minutes = 30 + nextId;
    return {
        id: nextId++,
        author,
        mine,
        status,
        text,
        steps: [],
        at: `2026-03-02T09:${String(minutes).padStart(2, '0')}:00Z`,
    };
}
const timeFormat = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
});
function formatTime(iso) {
    return timeFormat.format(new Date(iso));
}
function nowIso() {
    return new Date().toISOString();
}
let clearAnnouncement;
/**
 * One polite status region for the whole log. Each announcement is a fresh
 * change (clear, then write on a later tick), so two identical messages in a
 * row are both spoken, and it is cleared again so browse mode does not find
 * a stale copy after the log.
 */
function announce(text) {
    announcement.value = '';
    if (clearAnnouncement)
        clearTimeout(clearAnnouncement);
    later(() => {
        announcement.value = text;
        clearAnnouncement = setTimeout(() => {
            announcement.value = '';
        }, 5000);
        timers.add(clearAnnouncement);
    }, 100);
}
function preview(text) {
    const words = text.split(/\s+/).slice(0, 6).join(' ');
    return `${words}…`;
}
function send() {
    const text = draft.value.trim();
    if (!text || sending.value)
        return;
    messages.value.push({ ...message(ME, true, text), at: nowIso() });
    draft.value = '';
    sending.value = true;
    // The user's own message is not announced; they just typed it.
    later(startReply, 600);
}
function startReply() {
    sending.value = false;
    const reply = {
        ...message(ASSISTANT, false, '', 'typing'),
        at: nowIso(),
    };
    messages.value.push(reply);
    announce(`${ASSISTANT} is replying`);
    const words = REPLY.split(' ');
    const drop = dropNextReply.value;
    dropNextReply.value = false;
    let index = 0;
    const findReply = () => messages.value.find((entry) => entry.id === reply.id);
    const streamNext = () => {
        const current = findReply();
        if (!current)
            return;
        if (drop && index === 12) {
            current.status = 'complete';
            current.failed = true;
            // Replaces this message's arrival announcement.
            announce('Reply failed');
            return;
        }
        if (index >= words.length) {
            current.status = 'complete';
            announce(`${ASSISTANT} replied: ${preview(current.text)}`);
            if (!following.value)
                unread.value += 1;
            return;
        }
        current.text =
            index === 0 ? (words[0] ?? '') : `${current.text} ${words[index] ?? ''}`;
        index += 1;
        later(streamNext, CHUNK_MS);
    };
    const showStep = (step) => {
        const current = findReply();
        if (!current)
            return;
        const text = STEPS[step];
        if (text === undefined) {
            streamNext();
            return;
        }
        // The first summary ends typing: a typing message hides its content.
        current.status = 'streaming';
        current.steps.push(text);
        later(() => {
            showStep(step + 1);
        }, STEP_MS);
    };
    later(() => {
        showStep(0);
    }, 900);
}
function jumpToLatest(event) {
    const button = event.currentTarget;
    // Keyboard activation moves focus to the composer before the button hides;
    // a click or tap leaves focus alone so no virtual keyboard opens.
    if (button instanceof HTMLElement && button.matches(':focus-visible')) {
        composer.value?.focus();
    }
    // Setting the model scrolls to the bottom instantly and resumes following.
    following.value = true;
    unread.value = 0;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(following, {});
    __VLS_withDotValue(unread, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['chat__messages']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat__steps']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "chat" },
        'aria-labelledby': (__VLS_unwrap(headingId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['chat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: (__VLS_unwrap(headingId, {})),
        ...{ class: "chat__title" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat__log-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__log-frame']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        stuck: (following.value), stickToBottom: true, label: "Conversation", ...{ class: "chat__log" },
    }));
    const __VLS_2 = __VLS_1({
        stuck: (following.value),
        stickToBottom: true,
        label: "Conversation",
        ...{ class: "chat__log" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['chat__log']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "chat__messages" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['chat__messages']} */ ;
    const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (entry.id),
        });
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
        GhostChatMessage;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            side: (entry.mine ? 'end' : 'start'), status: (entry.status), typingLabel: (`${entry.author} is typing`),
        }));
        const __VLS_9 = __VLS_8({
            side: (entry.mine ? 'end' : 'start'),
            status: (entry.status),
            typingLabel: (`${entry.author} is typing`),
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
                name: (entry.author), size: "sm", 'aria-hidden': "true",
            }));
            const __VLS_16 = __VLS_15({
                name: (entry.author),
                size: "sm",
                'aria-hidden': "true",
            }, ...__VLS_functionalComponentArgsRest(__VLS_15));
            // @ts-ignore
            [headingId, headingId, following, messages,];
        }
        {
            const { header: __VLS_19 } = __VLS_nonNull(__VLS_10.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chat__author" },
            });
            /** @type {__VLS_StyleScopedClasses['chat__author']} */ ;
            (entry.author);
            __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
                datetime: (entry.at),
            });
            (formatTime(entry.at));
            // @ts-ignore
            [];
        }
        if (entry.steps.length) {
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostReasoning | typeof GhostReasoning} */
            GhostReasoning;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                ...{ class: "chat__reasoning" }, status: (entry.status === 'streaming' && !entry.text ? 'streaming' : 'complete'),
            }));
            const __VLS_22 = __VLS_21({
                ...{ class: "chat__reasoning" },
                status: (entry.status === 'streaming' && !entry.text
                    ? 'streaming'
                    : 'complete'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_21));
            /** @type {__VLS_StyleScopedClasses['chat__reasoning']} */ ;
            var __VLS_23;
            const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "chat__steps" },
            });
            /** @type {__VLS_StyleScopedClasses['chat__steps']} */ ;
            const __VLS_26 = __VLS_tryAsConstant((entry.steps));
            for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (step),
                });
                (step);
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "chat__text" },
        });
        /** @type {__VLS_StyleScopedClasses['chat__text']} */ ;
        (entry.text);
        if (entry.failed) {
            {
                const { footer: __VLS_27 } = __VLS_nonNull(__VLS_10.slots);
                let __VLS_28;
                /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
                GhostInlineAlert;
                // @ts-ignore
                const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
                    // @ts-ignore
                    tone: "danger",
                }));
                const __VLS_30 = __VLS_29({
                    tone: "danger",
                }, ...__VLS_functionalComponentArgsRest(__VLS_29));
                var __VLS_31;
                const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
                {
                    const { message: __VLS_34 } = __VLS_nonNull(__VLS_31.slots);
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    if (!following.value) {
        let __VLS_35;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "chat__jump" }, size: "sm", variant: "soft", tone: "neutral",
        }));
        const __VLS_37 = __VLS_36({
            ...{ 'onClick': {} },
            ...{ class: "chat__jump" },
            size: "sm",
            variant: "soft",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        let __VLS_40;
        const __VLS_41 = {
            /** @type {typeof __VLS_40.click} */
            onClick: (jumpToLatest),
        };
        void __VLS_41;
        /** @type {__VLS_StyleScopedClasses['chat__jump']} */ ;
        var __VLS_38;
        var __VLS_39;
        const { default: __VLS_42 } = __VLS_nonNull(__VLS_38.slots);
        if (unread.value) {
            (unread.value);
        }
        // @ts-ignore
        [following, unread, unread,];
    }
    let __VLS_43;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
        // @ts-ignore
        role: "status", 'aria-atomic': "true",
    }));
    const __VLS_45 = __VLS_44({
        role: "status",
        'aria-atomic': "true",
    }, ...__VLS_functionalComponentArgsRest(__VLS_44));
    var __VLS_46;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [announcement,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (send) },
        ...{ class: "chat__composer" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__composer']} */ ;
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        ref: "composer", modelValue: (__VLS_unwrap(draft, {})), ...{ class: "chat__input" }, submitOnEnter: true, autoResize: true, rows: (1), maxRows: (6), readonly: (__VLS_unwrap(sending, {})), enterkeyhint: "send", 'aria-label': "Message", 'aria-describedby': (__VLS_unwrap(hintId, {})),
    }));
    const __VLS_51 = __VLS_50({
        ref: "composer",
        modelValue: (__VLS_unwrap(draft, {})),
        ...{ class: "chat__input" },
        submitOnEnter: true,
        autoResize: true,
        rows: (1),
        maxRows: (6),
        readonly: (__VLS_unwrap(sending, {})),
        enterkeyhint: "send",
        'aria-label': "Message",
        'aria-describedby': (__VLS_unwrap(hintId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    /** @type {__VLS_StyleScopedClasses['chat__input']} */ ;
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        type: "submit", loading: (__VLS_unwrap(sending, {})),
    }));
    const __VLS_56 = __VLS_55({
        type: "submit",
        loading: (__VLS_unwrap(sending, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [draft, sending, sending, hintId,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(hintId, {})),
        ...{ class: "chat__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "chat__option" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__option']} */ ;
    let __VLS_60;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        modelValue: (__VLS_unwrap(dropNextReply, {})), size: "sm",
    }));
    const __VLS_62 = __VLS_61({
        modelValue: (__VLS_unwrap(dropNextReply, {})),
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_61));
    // @ts-ignore
    [hintId, dropNextReply,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
