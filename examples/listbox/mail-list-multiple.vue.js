import { computed, ref, useId } from 'vue';
import { GhostButton, GhostContextMenu, GhostContextMenuContent, GhostContextMenuItem, GhostContextMenuTrigger, GhostListbox, GhostListboxOption, GhostToolbar, } from '@ghostvue/themes';
const messages = ref([
    {
        id: 'invoice-4821',
        sender: 'Billing',
        subject: 'Invoice 4821',
        date: 'Nov 30',
    },
    {
        id: 'nightly-build',
        sender: 'Build bot',
        subject: 'Nightly build passed',
        date: 'Nov 29',
    },
    {
        id: 'header-spacing',
        sender: 'Design review',
        subject: 'Header spacing',
        date: 'Nov 28',
    },
    {
        id: 'receipt-4790',
        sender: 'Billing',
        subject: 'Receipt 4790',
        date: 'Nov 27',
    },
    {
        id: 'ticket-311',
        sender: 'Support',
        subject: 'Ticket 311 resolved',
        date: 'Nov 26',
    },
]);
const selected = ref([]);
const status = ref('');
// Touch has no Shift or Ctrl, so "Select" mode switches plain taps to toggle.
const selectMode = ref(false);
const behavior = computed(() => selectMode.value ? 'toggle' : 'replace');
const uid = useId();
// Range, Ctrl+A, and the keyboard context menu change several rows at once,
// which screen readers do not announce row by row; this count does.
const countText = computed(() => {
    const count = selected.value.length;
    return count === 1
        ? '1 message selected'
        : `${String(count)} messages selected`;
});
// Actions read the selection. Removed ids leave the model in the same
// handler, so the selection never holds rows that no longer exist.
function act(verb) {
    const ids = new Set(selected.value);
    if (ids.size === 0)
        return;
    messages.value = messages.value.filter((message) => !ids.has(message.id));
    selected.value = [];
    status.value = `${verb} ${String(ids.size)} ${ids.size === 1 ? 'message' : 'messages'}.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(selectMode, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "mail-multiple-example" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: (`${__VLS_unwrap(uid, {})}-heading`),
        ...{ class: "mail-multiple-example__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToolbar | typeof GhostToolbar} */
    GhostToolbar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Selection actions",
    }));
    const __VLS_2 = __VLS_1({
        label: "Selection actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (selected.value.length === 0 ? 'true' : undefined),
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        'aria-disabled': (selected.value.length === 0 ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.click} */
        onClick: (...[$event]) => {
            void $event;
            return (act('Archived'));
            // @ts-ignore
            [uid, selected,];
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
        ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-disabled': (selected.value.length === 0 ? 'true' : undefined),
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        'aria-disabled': (selected.value.length === 0 ? 'true' : undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.click} */
        onClick: (...[$event]) => {
            void $event;
            return (act('Deleted'));
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_20;
    var __VLS_17;
    var __VLS_18;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", 'aria-pressed': (selectMode.value ? 'true' : 'false'),
    }));
    const __VLS_24 = __VLS_23({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        'aria-pressed': (selectMode.value ? 'true' : 'false'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    let __VLS_27;
    const __VLS_28 = {
        /** @type {typeof __VLS_27.click} */
        onClick: (...[$event]) => {
            void $event;
            return (selectMode.value = !selectMode.value);
            // @ts-ignore
            [selectMode, selectMode, selectMode,];
        },
    };
    void __VLS_28;
    var __VLS_25;
    var __VLS_26;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostContextMenu | typeof GhostContextMenu} */
    GhostContextMenu;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostContextMenuTrigger | typeof GhostContextMenuTrigger} */
    GhostContextMenuTrigger;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        as: "div", focusTarget: "descendant",
    }));
    const __VLS_38 = __VLS_37({
        as: "div",
        focusTarget: "descendant",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostListbox | typeof GhostListbox} */
    GhostListbox;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        modelValue: (selected.value), multiple: true, ...{ class: "mail-multiple-example__list" }, selectionBehavior: (__VLS_unwrap(behavior, {})), 'aria-labelledby': (`${__VLS_unwrap(uid, {})}-heading`), 'aria-describedby': (`${__VLS_unwrap(uid, {})}-hint`),
    }));
    const __VLS_44 = __VLS_43({
        modelValue: (selected.value),
        multiple: true,
        ...{ class: "mail-multiple-example__list" },
        selectionBehavior: (__VLS_unwrap(behavior, {})),
        'aria-labelledby': (`${__VLS_unwrap(uid, {})}-heading`),
        'aria-describedby': (`${__VLS_unwrap(uid, {})}-hint`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example__list']} */ ;
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostListboxOption | typeof GhostListboxOption} */
        GhostListboxOption;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            key: (message.id), value: (message.id), textValue: (message.sender),
        }));
        const __VLS_51 = __VLS_50({
            key: (message.id),
            value: (message.id),
            textValue: (message.sender),
        }, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-multiple-example__row" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-multiple-example__row']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-multiple-example__sender" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-multiple-example__sender']} */ ;
        (message.sender);
        (message.subject);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "mail-multiple-example__date" },
        });
        /** @type {__VLS_StyleScopedClasses['mail-multiple-example__date']} */ ;
        (message.date);
        // @ts-ignore
        [uid, uid, selected, behavior, messages,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostContextMenuContent | typeof GhostContextMenuContent} */
    GhostContextMenuContent;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
    // @ts-ignore
    }));
    const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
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
            return (act('Archived'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_67;
    var __VLS_64;
    var __VLS_65;
    const { default: __VLS_68 } = __VLS_nonNull(__VLS_64.slots);
    // @ts-ignore
    [];
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostContextMenuItem | typeof GhostContextMenuItem} */
    GhostContextMenuItem;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_71 = __VLS_70({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_70));
    let __VLS_74;
    const __VLS_75 = {
        /** @type {typeof __VLS_74.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (act('Deleted'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_75;
    var __VLS_72;
    var __VLS_73;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_72.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (`${__VLS_unwrap(uid, {})}-hint`),
        ...{ class: "mail-multiple-example__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example__hint']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
        ...{ class: "mail-multiple-example__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['mail-multiple-example__hint']} */ ;
    (__VLS_unwrap(countText, {}));
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [uid, countText, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
