import { computed, ref, useId } from 'vue';
import { GhostButton, GhostContextMenu, GhostContextMenuContent, GhostContextMenuItem, GhostContextMenuTrigger, GhostListbox, GhostListboxOption, GhostToolbar, } from '@ghostvue/themes';
const messages = ref([
    {
        id: 'invoice-4821',
        sender: 'Billing',
        subject: 'Invoice 4821',
        snippet: 'Your November invoice is ready to download.',
        date: 'Nov 30',
    },
    {
        id: 'nightly-build',
        sender: 'Build bot',
        subject: 'Nightly build passed',
        snippet: 'All 1,284 checks passed on main in 14 minutes.',
        date: 'Nov 29',
    },
    {
        id: 'header-spacing',
        sender: 'Design review',
        subject: 'Header spacing',
        snippet: 'Can we tighten the gap under the page title?',
        date: 'Nov 28',
    },
    {
        id: 'receipt-4790',
        sender: 'Billing',
        subject: 'Receipt 4790',
        snippet: 'Thanks, we received your payment.',
        date: 'Nov 27',
    },
    {
        id: 'ticket-311',
        sender: 'Support',
        subject: 'Ticket 311 resolved',
        snippet: 'The export timeout is fixed in today’s release.',
        date: 'Nov 26',
    },
]);
const selected = ref('invoice-4821');
const status = ref('');
// Unique ids, so two copies of the example on one page never collide.
const uid = useId();
const current = computed(() => messages.value.find((message) => message.id === selected.value));
// Removing a message selects the one after it (else the one before), so the
// reading pane keeps showing a message. The listbox moves focus there too.
function removeMessage(id, verb) {
    const index = messages.value.findIndex((message) => message.id === id);
    const removed = messages.value[index];
    if (!removed)
        return;
    const next = messages.value[index + 1] ?? messages.value[index - 1];
    messages.value = messages.value.filter((message) => message.id !== id);
    selected.value = next?.id;
    status.value = `${verb} “${removed.subject}”.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['mail-list-example__panes']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mail-list-example" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: (`${__VLS_unwrap(uid, {})}-heading`),
        ...{ class: "mail-list-example__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Message actions",
    }));
    const __VLS_2 = __VLS_1({
        label: "Message actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (current.value ? undefined : 'true'),
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        'aria-disabled': (current.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.click} */
        onClick: (...[$event]) => {
            void $event;
            return (removeMessage(__VLS_unwrap(selected, {}), 'Archived'));
            // @ts-ignore
            [uid, current, selected,];
        },
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (current.value ? undefined : 'true'),
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        'aria-disabled': (current.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.click} */
        onClick: (...[$event]) => {
            void $event;
            return (removeMessage(__VLS_unwrap(selected, {}), 'Deleted'));
            // @ts-ignore
            [current, selected,];
        },
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mail-list-example__panes" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example__panes']} */ ;
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostContextMenu | typeof GhostContextMenu} */
    GhostContextMenu;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
    // @ts-ignore
    }));
    const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostContextMenuTrigger | typeof GhostContextMenuTrigger} */
    GhostContextMenuTrigger;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        as: "div", focusTarget: "descendant",
    }));
    const __VLS_30 = __VLS_29({
        as: "div",
        focusTarget: "descendant",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selected, {})), ...{ class: "mail-list-example__list" }, selectionFollowsFocus: true, 'aria-labelledby': (`${__VLS_unwrap(uid, {})}-heading`), 'aria-describedby': (`${__VLS_unwrap(uid, {})}-hint`),
    }));
    const __VLS_36 = __VLS_35({
        modelValue: (__VLS_unwrap(selected, {})),
        ...{ class: "mail-list-example__list" },
        selectionFollowsFocus: true,
        'aria-labelledby': (`${__VLS_unwrap(uid, {})}-heading`),
        'aria-describedby': (`${__VLS_unwrap(uid, {})}-hint`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_35));
    /** @type {__VLS_StyleScopedClasses['mail-list-example__list']} */ ;
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    const __VLS_40 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_40))) {
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
        GhostListboxOption;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            key: (message.id), value: (message.id), textValue: (message.sender),
        }));
        const __VLS_43 = __VLS_42({
            key: (message.id),
            value: (message.id),
            textValue: (message.sender),
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-list-example__row" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-list-example__sender" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__sender']} */ ;
        (message.sender);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-list-example__subject" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__subject']} */ ;
        (message.subject);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-list-example__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__meta']} */ ;
        (message.snippet);
        (message.date);
        // @ts-ignore
        [uid, uid, selected, messages,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostContextMenuContent | typeof GhostContextMenuContent} */
    GhostContextMenuContent;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
    // @ts-ignore
    }));
    const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
    GhostContextMenuItem;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_55 = __VLS_54({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    let __VLS_58;
    const __VLS_59 = {
        /** @type {typeof __VLS_58.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (removeMessage(__VLS_unwrap(selected, {}), 'Archived'));
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_59;
    var __VLS_56;
    var __VLS_57;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_56.slots);
    // @ts-ignore
    [];
    let __VLS_61;
    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
    GhostContextMenuItem;
    // @ts-ignore
    const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_63 = __VLS_62({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_62));
    let __VLS_66;
    const __VLS_67 = {
        /** @type {typeof __VLS_66.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (removeMessage(__VLS_unwrap(selected, {}), 'Deleted'));
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_67;
    var __VLS_64;
    var __VLS_65;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_64.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
        ...{ class: "mail-list-example__pane" },
        'aria-label': "Reading pane",
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example__pane']} */ ;
    if (current.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            ...{ class: "mail-list-example__pane-subject" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__pane-subject']} */ ;
        (current.value.subject);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mail-list-example__pane-from" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__pane-from']} */ ;
        (current.value.sender);
        (current.value.date);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mail-list-example__pane-body" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__pane-body']} */ ;
        (current.value.snippet);
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "mail-list-example__pane-from" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-list-example__pane-from']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(uid, {})}-hint`),
        ...{ class: "mail-list-example__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
        ...{ class: "mail-list-example__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-list-example__hint']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [uid, current, current, current, current, current, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
