import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostChatMessage, GhostScrollArea, } from '@ghostvue/themes';
const PAGE = 10;
const lines = [
    'The import finished, but three rows were skipped.',
    'Which ones?',
    'The ones without an email address. The report lists them with their row numbers, so you can fix the file and import only those.',
    'Fixed. I sent you the new file.',
];
function message(id) {
    const index = id % lines.length;
    return {
        id,
        mine: index % 2 === 1,
        text: `${String(id)}. ${lines[index] ?? ''}`,
    };
}
// Messages 1 to 60 exist. The chat starts with the last ten.
const messages = ref(Array.from({ length: PAGE }, (_, i) => message(51 + i)));
const oldest = computed(() => messages.value[0]?.id ?? 1);
const loading = ref(false);
const status = ref('');
const area = useTemplateRef('area');
/** Changes the list and leaves `anchor` where the reader sees it. */
async function keepPlace(scroller, anchor, change) {
    const before = anchor.getBoundingClientRect().top;
    change();
    await nextTick();
    const moved = anchor.getBoundingClientRect().top - before;
    scroller.scrollTo({ top: scroller.scrollTop + moved, behavior: 'instant' });
}
/** The first message that the reader can see, at least in part. */
function firstInView(scroller) {
    const { top } = scroller.getBoundingClientRect();
    return [...scroller.querySelectorAll('li')].find((item) => item.getBoundingClientRect().bottom > top);
}
/** Stands in for a request. */
async function fetchBefore(id) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    const count = Math.min(PAGE, id - 1);
    return Array.from({ length: count }, (_, i) => message(id - count + i));
}
async function loadOlder() {
    loading.value = true;
    const older = await fetchBefore(oldest.value);
    loading.value = false;
    // Measure now and not before the request: the reader may have moved on.
    const scroller = area.value?.element;
    const anchor = scroller && firstInView(scroller);
    if (!scroller || !anchor || older.length === 0) {
        status.value = 'This is the start of the conversation.';
        return;
    }
    await keepPlace(scroller, anchor, () => {
        messages.value = [...older, ...messages.value];
    });
    status.value = `${String(older.length)} older messages added.`;
}
function receive() {
    messages.value.push(message((messages.value.at(-1)?.id ?? 0) + 1));
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['chat__list']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat" },
    });
    /** @type {__VLS_StyleScopedClasses['chat']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chat__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['chat__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", loading: (__VLS_unwrap(loading, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
        loading: (__VLS_unwrap(loading, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (loadOlder),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    // @ts-ignore
    [loading,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (receive),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostScrollArea | typeof GhostScrollArea} */
    GhostScrollArea;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ref: "area", stickToBottom: true, label: "Conversation", ...{ class: "chat__scroller" },
    }));
    const __VLS_18 = __VLS_17({
        ref: "area",
        stickToBottom: true,
        label: "Conversation",
        ...{ class: "chat__scroller" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['chat__scroller']} */ ;
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
        ...{ class: "chat__list" },
        role: "list",
    });
    /** @type {__VLS_StyleScopedClasses['chat__list']} */ ;
    const __VLS_22 = __VLS_tryAsConstant((__VLS_unwrap(messages, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (item.id),
        });
        let __VLS_23;
        /** @ts-ignore @type { | typeof GhostChatMessage | typeof GhostChatMessage} */
        GhostChatMessage;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
            // @ts-ignore
            side: (item.mine ? 'end' : 'start'),
        }));
        const __VLS_25 = __VLS_24({
            side: (item.mine ? 'end' : 'start'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        var __VLS_26;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
        (item.text);
        // @ts-ignore
        [messages,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "chat__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['chat__status']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
