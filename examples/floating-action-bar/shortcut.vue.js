import { ref, shallowRef, useTemplateRef } from 'vue';
import { GhostButton, GhostCheckbox, GhostFloatingActionBar, GhostKbd, } from '@ghostvue/themes';
const subjects = [
    'Your order has shipped',
    'Notes from Tuesday',
    'Welcome to the team',
    'Password changed',
    'Photos from the trip',
    'New sign-in from Chicago',
    'Lunch on Friday?',
    'Receipt for your payment',
    'Weekly report',
    'Room change',
];
const messages = ref(subjects.map((subject, index) => ({ id: index, subject, selected: false })));
const root = useTemplateRef('root');
const heading = useTemplateRef('heading');
const bar = useTemplateRef('bar');
// The message that takes the place of the first archived one, or null.
const nextId = shallowRef(null);
/*
 * A letter on its own is safe here: it only works while focus is in the list,
 * and the list has nothing to type in.
 */
function handleKey(event) {
    if (event.key.toLowerCase() !== 'a')
        return;
    if (event.ctrlKey || event.metaKey || event.altKey)
        return;
    event.preventDefault();
    bar.value?.focus();
}
function archive() {
    const first = messages.value.findIndex(({ selected }) => selected);
    messages.value = messages.value.filter(({ selected }) => !selected);
    nextId.value = (messages.value[first] ?? messages.value.at(-1))?.id ?? null;
}
function clear() {
    nextId.value = null;
    for (const message of messages.value)
        message.selected = false;
}
/*
 * After Archive the message that focus came from is gone, so focus goes to the
 * one that took its place. After Clear, null sends it back where it came from.
 */
function returnFocus() {
    if (messages.value.length === 0)
        return heading.value;
    return (root.value?.querySelector(`[data-message="${String(nextId.value)}"]`) ?? null);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(messages, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "inbox" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ref: "heading",
        ...{ class: "inbox__heading" },
        tabindex: "-1",
    });
    /** @type {__VLS_StyleScopedClasses['inbox__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "inbox__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox__hint']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostKbd | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "inbox__scroll" },
        role: "region",
        'aria-label': "Inbox",
    });
    /** @type {__VLS_StyleScopedClasses['inbox__scroll']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ onKeydown: (handleKey) },
        ...{ class: "inbox__messages" },
        'aria-label': "Messages",
    });
    /** @type {__VLS_StyleScopedClasses['inbox__messages']} */ ;
    const __VLS_6 = __VLS_tryAsConstant((messages.value));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "inbox__message" },
        });
        /** @type {__VLS_StyleScopedClasses['inbox__message']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            modelValue: (message.selected), dataMessage: (message.id),
        }));
        const __VLS_9 = __VLS_8({
            modelValue: (message.selected),
            dataMessage: (message.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        (message.subject);
        // @ts-ignore
        [messages,];
    }
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFloatingActionBar | typeof GhostFloatingActionBar} */
    GhostFloatingActionBar;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ref: "bar", open: (messages.value.some(({ selected }) => selected)), label: "Message actions", returnFocus: (returnFocus),
    }));
    const __VLS_14 = __VLS_13({
        ref: "bar",
        open: (messages.value.some(({ selected }) => selected)),
        label: "Message actions",
        returnFocus: (returnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    {
        const { summary: __VLS_18 } = __VLS_nonNull(__VLS_15.slots);
        (messages.value.filter(({ selected }) => selected).length);
        // @ts-ignore
        [messages, messages,];
    }
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm",
    }));
    const __VLS_21 = __VLS_20({
        ...{ 'onClick': {} },
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    let __VLS_24;
    const __VLS_25 = {
        /** @type {typeof __VLS_24.click} */
        onClick: (archive),
    };
    void __VLS_25;
    var __VLS_22;
    var __VLS_23;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_29 = __VLS_28({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    let __VLS_32;
    const __VLS_33 = {
        /** @type {typeof __VLS_32.click} */
        onClick: (clear),
    };
    void __VLS_33;
    var __VLS_30;
    var __VLS_31;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_30.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
