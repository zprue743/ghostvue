import { useTemplateRef } from 'vue';
import { GhostVisuallyHidden, useGhostClipboard } from '@ghostvue/vue';
import { GhostButton, GhostInput } from '@ghostvue/themes';
/*
 * useGhostClipboard outside a code block. The button's text and name stay
 * "Copy invite link" in every state; the result is announced through the
 * keyed child of a polite live region that is rendered from the start. When
 * the write fails (an insecure origin, denied permission, an embedded frame),
 * the app does what the helper leaves to its caller: it selects the link so
 * the reader can copy it by hand, and shows why.
 */
const inviteLink = 'https://app.example.com/join/7f3c-team-design';
const { state, announcement, liveRegionProps, copy } = useGhostClipboard({
    messages: {
        copied: 'Invite link copied',
        failed: 'Copy failed. The link is selected; copy it with Ctrl+C or ⌘C.',
    },
});
const field = useTemplateRef('field');
// Only the latest attempt may select the link: an older write that fails
// late must not take over a selection the reader made since.
let latestAttempt = 0;
function copyInvite() {
    const attempt = ++latestAttempt;
    // Called straight from the click handler, so the write starts inside the
    // user gesture.
    void copy(inviteLink).then((ok) => {
        if (!ok && attempt === latestAttempt)
            field.value?.element?.select();
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(state, {});
    __VLS_withDotValue(announcement, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invite-link" },
    });
    /** @type {__VLS_StyleScopedClasses['invite-link']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "invite-link__label" },
        for: "invite-link-field",
    });
    /** @type {__VLS_StyleScopedClasses['invite-link__label']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invite-link__row" },
    });
    /** @type {__VLS_StyleScopedClasses['invite-link__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        id: "invite-link-field", ref: "field", ...{ class: "invite-link__field" }, modelValue: (__VLS_unwrap(inviteLink, {})), readonly: true, block: true,
    }));
    const __VLS_2 = __VLS_1({
        id: "invite-link-field",
        ref: "field",
        ...{ class: "invite-link__field" },
        modelValue: (__VLS_unwrap(inviteLink, {})),
        readonly: true,
        block: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['invite-link__field']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline",
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onClick': {} },
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.click} */
        onClick: (copyInvite),
    };
    void __VLS_11;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [inviteLink,];
    if (state.value === 'failed') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "invite-link__error" },
        });
        /** @type {__VLS_StyleScopedClasses['invite-link__error']} */ ;
        (announcement.value.text);
    }
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...(__VLS_unwrap(liveRegionProps, {})),
    }));
    const __VLS_15 = __VLS_14({
        ...(__VLS_unwrap(liveRegionProps, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        key: (announcement.value.key),
    });
    (announcement.value.text);
    // @ts-ignore
    [state, announcement, announcement, announcement, liveRegionProps,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
