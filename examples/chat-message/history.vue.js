import { computed, ref } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostAvatar, GhostButton, GhostChatMessage } from '@ghostvue/themes';
const ADA = 'Ada Lovelace';
const ME = 'You';
const messages = ref([
    {
        id: 3,
        author: ADA,
        at: '2026-03-02T23:41:00Z',
        versions: [
            { id: 1, text: 'The export finished, but the totals look wrong.' },
        ],
    },
    {
        id: 4,
        author: ADA,
        at: '2026-03-02T23:43:00Z',
        versions: [{ id: 1, text: 'March is counted twice.' }],
    },
    {
        id: 5,
        author: ADA,
        at: '2026-03-03T00:02:00Z',
        versions: [{ id: 1, text: 'It happens in the preview too.' }],
    },
    {
        id: 6,
        author: ME,
        at: '2026-03-03T08:15:00Z',
        versions: [{ id: 1, text: 'Can you sum this up for the release notes?' }],
    },
    {
        id: 7,
        author: 'Assistant',
        at: '2026-03-03T08:16:00Z',
        versions: [
            { id: 1, text: 'Totals are wrong.' },
            { id: 2, text: 'Exports count the last month twice.' },
            { id: 3, text: 'Fixed: exports no longer count the last month twice.' },
        ],
    },
]);
const dayFormat = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
});
/** The version id someone chose, by message id. */
const chosen = ref(new Map());
/** Until someone chooses, the newest version is shown. */
function shownIndex(message) {
    const index = message.versions.findIndex(({ id }) => id === chosen.value.get(message.id));
    return index === -1 ? message.versions.length - 1 : index;
}
const days = computed(() => {
    const result = [];
    for (const message of messages.value) {
        const date = new Date(message.at);
        const name = dayFormat.format(date);
        let day = result.at(-1);
        if (day?.name !== name) {
            day = { name, items: [] };
            result.push(day);
        }
        day.items.push({
            message,
            time: timeFormat.format(date),
            continues: day.items.at(-1)?.message.author === message.author,
        });
    }
    return result;
});
/** A new key renders new text, so the same words twice are spoken twice. */
const announcement = ref({ key: 0, text: '' });
function choose(message, index) {
    const version = message.versions[index];
    // The button at either end keeps focus and does nothing.
    if (!version)
        return;
    chosen.value.set(message.id, version.id);
    announcement.value = {
        key: announcement.value.key + 1,
        text: `Version ${String(index + 1)} of ${String(message.versions.length)}`,
    };
}
let nextId = 8;
/** Someone who asks for a new version gets to see it. */
function rewrite(message) {
    message.versions.push({
        id: nextId++,
        text: 'Fixed: the last month is counted once, in exports and previews.',
    });
    choose(message, message.versions.length - 1);
}
/** Shows the next version, or the one before at the end. */
function removeVersion(message) {
    if (message.versions.length === 1)
        return;
    const index = shownIndex(message);
    message.versions.splice(index, 1);
    choose(message, Math.min(index, message.versions.length - 1));
}
/* The rest stands in for what the server and other people do. */
function loadEarlier() {
    messages.value.unshift({
        id: nextId++,
        author: ME,
        at: '2026-03-02T23:30:00Z',
        versions: [{ id: 1, text: 'How is the export going?' }],
    }, {
        id: nextId++,
        author: ADA,
        at: '2026-03-02T23:39:00Z',
        versions: [{ id: 1, text: 'Two minutes left.' }],
    });
}
/** A version from elsewhere does not replace a chosen one. */
function receive() {
    const reply = messages.value.find(({ id }) => id === 7);
    reply?.versions.push({ id: nextId++, text: 'Fixed: export totals.' });
    messages.value.push({
        id: nextId++,
        author: ADA,
        at: '2026-03-03T08:20:00Z',
        versions: [{ id: 1, text: 'I added a shorter one.' }],
    });
}
function retract() {
    const index = messages.value.findIndex(({ author }) => author === ADA);
    if (index !== -1)
        messages.value.splice(index, 1);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(ME, {});
    __VLS_withDotValue(announcement, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['chat-history__messages']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-history__messages']} */ ;
    /** @type {__VLS_StyleScopedClasses['chat-history__messages']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat-history" },
    });
    /** @type {__VLS_StyleScopedClasses['chat-history']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "chat-history__note" },
    });
    /** @type {__VLS_StyleScopedClasses['chat-history__note']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(days, {})));
    for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            key: (day.name),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "chat-history__day" },
        });
        /** @type {__VLS_StyleScopedClasses['chat-history__day']} */ ;
        (day.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "chat-history__messages" },
            role: "list",
        });
        /** @type {__VLS_StyleScopedClasses['chat-history__messages']} */ ;
        const __VLS_1 = __VLS_tryAsConstant((day.items));
        for (const [{ message, time, continues }] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (message.id),
                ...{ class: ({ 'chat-history__continued': continues }) },
            });
            /** @type {__VLS_StyleScopedClasses['chat-history__continued']} */ ;
            let __VLS_2;
            /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
            GhostChatMessage;
            // @ts-ignore
            const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                // @ts-ignore
                side: (message.author === ME.value ? 'end' : 'start'), 'aria-label': (continues ? `${message.author}, ${time}` : undefined),
            }));
            const __VLS_4 = __VLS_3({
                side: (message.author === ME.value ? 'end' : 'start'),
                'aria-label': (continues ? `${message.author}, ${time}` : undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_3));
            var __VLS_5;
            const { default: __VLS_7 } = __VLS_nonNull(__VLS_5.slots);
            {
                const { avatar: __VLS_8 } = __VLS_nonNull(__VLS_5.slots);
                if (continues) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                        ...{ class: "chat-history__no-avatar" },
                    });
                    /** @type {__VLS_StyleScopedClasses['chat-history__no-avatar']} */ ;
                }
                else {
                    let __VLS_9;
                    /** @ts-ignore @type { | typeof GhostAvatar} */
                    GhostAvatar;
                    // @ts-ignore
                    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                        // @ts-ignore
                        name: (message.author), size: "sm", 'aria-hidden': "true",
                    }));
                    const __VLS_11 = __VLS_10({
                        name: (message.author),
                        size: "sm",
                        'aria-hidden': "true",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
                }
                // @ts-ignore
                [days, ME,];
            }
            if (!continues) {
                {
                    const { header: __VLS_14 } = __VLS_nonNull(__VLS_5.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "chat-history__author" },
                    });
                    /** @type {__VLS_StyleScopedClasses['chat-history__author']} */ ;
                    (message.author);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
                        datetime: (message.at),
                    });
                    (time);
                    // @ts-ignore
                    [];
                }
            }
            (message.versions[shownIndex(message)]?.text);
            if (message.author === 'Assistant') {
                {
                    const { footer: __VLS_15 } = __VLS_nonNull(__VLS_5.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ...{ class: "chat-history__versions" },
                    });
                    /** @type {__VLS_StyleScopedClasses['chat-history__versions']} */ ;
                    let __VLS_16;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                        // @ts-ignore
                        ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': "Previous version", 'aria-disabled': (shownIndex(message) === 0 ? 'true' : undefined),
                    }));
                    const __VLS_18 = __VLS_17({
                        ...{ 'onClick': {} },
                        iconOnly: true,
                        size: "sm",
                        tone: "neutral",
                        variant: "ghost",
                        'aria-label': "Previous version",
                        'aria-disabled': (shownIndex(message) === 0 ? 'true' : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
                    let __VLS_21;
                    const __VLS_22 = {
                        /** @type {typeof __VLS_21.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(message.author === 'Assistant'))
                                throw 0;
                            return (choose(message, shownIndex(message) - 1));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_22;
                    var __VLS_19;
                    var __VLS_20;
                    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "chat-history__arrow" },
                        'aria-hidden': "true",
                    });
                    /** @type {__VLS_StyleScopedClasses['chat-history__arrow']} */ ;
                    // @ts-ignore
                    [];
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                    (shownIndex(message) + 1);
                    (message.versions.length);
                    let __VLS_24;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
                        // @ts-ignore
                        ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': "Next version", 'aria-disabled': (shownIndex(message) === message.versions.length - 1 ? 'true' : undefined),
                    }));
                    const __VLS_26 = __VLS_25({
                        ...{ 'onClick': {} },
                        iconOnly: true,
                        size: "sm",
                        tone: "neutral",
                        variant: "ghost",
                        'aria-label': "Next version",
                        'aria-disabled': (shownIndex(message) === message.versions.length - 1
                            ? 'true'
                            : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
                    let __VLS_29;
                    const __VLS_30 = {
                        /** @type {typeof __VLS_29.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(message.author === 'Assistant'))
                                throw 0;
                            return (choose(message, shownIndex(message) + 1));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_30;
                    var __VLS_27;
                    var __VLS_28;
                    const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "chat-history__arrow" },
                        'aria-hidden': "true",
                    });
                    /** @type {__VLS_StyleScopedClasses['chat-history__arrow']} */ ;
                    // @ts-ignore
                    [];
                    let __VLS_32;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                        // @ts-ignore
                        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "ghost",
                    }));
                    const __VLS_34 = __VLS_33({
                        ...{ 'onClick': {} },
                        size: "sm",
                        tone: "neutral",
                        variant: "ghost",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
                    let __VLS_37;
                    const __VLS_38 = {
                        /** @type {typeof __VLS_37.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(message.author === 'Assistant'))
                                throw 0;
                            return (rewrite(message));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_38;
                    var __VLS_35;
                    var __VLS_36;
                    const { default: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
                    // @ts-ignore
                    [];
                    let __VLS_40;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                        // @ts-ignore
                        ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "ghost", 'aria-disabled': (message.versions.length === 1 ? 'true' : undefined),
                    }));
                    const __VLS_42 = __VLS_41({
                        ...{ 'onClick': {} },
                        size: "sm",
                        tone: "neutral",
                        variant: "ghost",
                        'aria-disabled': (message.versions.length === 1 ? 'true' : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
                    let __VLS_45;
                    const __VLS_46 = {
                        /** @type {typeof __VLS_45.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(message.author === 'Assistant'))
                                throw 0;
                            return (removeVersion(message));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_46;
                    var __VLS_43;
                    var __VLS_44;
                    const { default: __VLS_47 } = __VLS_nonNull(__VLS_43.slots);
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
    }
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        role: "status",
    }));
    const __VLS_50 = __VLS_49({
        role: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        key: (announcement.value.key),
    });
    (announcement.value.text);
    // @ts-ignore
    [announcement, announcement,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat-history__simulate" },
        role: "group",
        'aria-label': "Simulate changes",
    });
    /** @type {__VLS_StyleScopedClasses['chat-history__simulate']} */ ;
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_56 = __VLS_55({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    let __VLS_59;
    const __VLS_60 = {
        /** @type {typeof __VLS_59.click} */
        onClick: (loadEarlier),
    };
    void __VLS_60;
    var __VLS_57;
    var __VLS_58;
    const { default: __VLS_61 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [];
    let __VLS_62;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_64 = __VLS_63({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_63));
    let __VLS_67;
    const __VLS_68 = {
        /** @type {typeof __VLS_67.click} */
        onClick: (receive),
    };
    void __VLS_68;
    var __VLS_65;
    var __VLS_66;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_65.slots);
    // @ts-ignore
    [];
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_72 = __VLS_71({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    let __VLS_75;
    const __VLS_76 = {
        /** @type {typeof __VLS_75.click} */
        onClick: (retract),
    };
    void __VLS_76;
    var __VLS_73;
    var __VLS_74;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_73.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
