import { shallowRef } from 'vue';
import { GhostAlertDialog, GhostDialogTrigger } from '@ghostvue/vue';
const messages = shallowRef(['Lunch?', 'See you at 3', 'Invoice attached']);
function clearMessages() {
    messages.value = [];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(messages, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['clear-messages__dialog']} */ ;
    /** @type {__VLS_StyleScopedClasses['clear-messages__dialog']} */ ;
    /** @type {__VLS_StyleScopedClasses['clear-messages__dialog']} */ ;
    /** @type {__VLS_StyleScopedClasses['clear-messages__dialog']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "clear-messages" },
    });
    /** @type {__VLS_StyleScopedClasses['clear-messages']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (messages.value.length);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAlertDialog | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "clear-messages__dialog" }, title: "Clear all messages?", description: "They are removed from this device only.", confirmLabel: "Clear messages", action: (clearMessages),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "clear-messages__dialog" },
        title: "Clear all messages?",
        description: "They are removed from this device only.",
        confirmLabel: "Clear messages",
        action: (clearMessages),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['clear-messages__dialog']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { trigger: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        }));
        const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
        var __VLS_10;
        const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [messages,];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
    const __VLS_13 = __VLS_tryAsConstant((messages.value));
    for (const [message] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (message),
        });
        (message);
        // @ts-ignore
        [messages,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
