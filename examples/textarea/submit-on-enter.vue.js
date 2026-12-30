import { ref, useId } from 'vue';
import { GhostButton, GhostTextarea } from '@ghostvue/themes';
const hintId = useId();
const draft = ref('');
const sending = ref(false);
const sent = ref([]);
function send() {
    const text = draft.value.trim();
    // Submitting is the form's decision: an empty draft does nothing.
    if (!text || sending.value)
        return;
    // Read-only while the request is in flight, so a second Enter cannot resend.
    sending.value = true;
    setTimeout(() => {
        sent.value.push(text);
        draft.value = '';
        sending.value = false;
    }, 400);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sent, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (send) },
        ...{ class: "composer" },
    });
    /** @type {__VLS_StyleScopedClasses['composer']} */ ;
    if (sent.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "composer__sent" },
            'aria-label': "Sent comments",
        });
        /** @type {__VLS_StyleScopedClasses['composer__sent']} */ ;
        const __VLS_0 = __VLS_tryAsConstant((sent.value));
        for (const [comment, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (index),
            });
            (comment);
            // @ts-ignore
            [sent, sent,];
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer__row" },
    });
    /** @type {__VLS_StyleScopedClasses['composer__row']} */ ;
    let __VLS_1;
    /** @ts-ignore @type { | typeof GhostTextarea} */
    GhostTextarea;
    // @ts-ignore
    const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        modelValue: (__VLS_unwrap(draft, {})), submitOnEnter: true, autoResize: true, rows: (1), maxRows: (6), readonly: (__VLS_unwrap(sending, {})), enterkeyhint: "send", 'aria-label': "Comment", 'aria-describedby': (__VLS_unwrap(hintId, {})),
    }));
    const __VLS_3 = __VLS_2({
        modelValue: (__VLS_unwrap(draft, {})),
        submitOnEnter: true,
        autoResize: true,
        rows: (1),
        maxRows: (6),
        readonly: (__VLS_unwrap(sending, {})),
        enterkeyhint: "send",
        'aria-label': "Comment",
        'aria-describedby': (__VLS_unwrap(hintId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_2));
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        type: "submit", loading: (__VLS_unwrap(sending, {})),
    }));
    const __VLS_8 = __VLS_7({
        type: "submit",
        loading: (__VLS_unwrap(sending, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [draft, sending, sending, hintId,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: (__VLS_unwrap(hintId, {})),
        ...{ class: "composer__hint" },
    });
    /** @type {__VLS_StyleScopedClasses['composer__hint']} */ ;
    // @ts-ignore
    [hintId,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
