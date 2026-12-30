import { shallowRef, useTemplateRef } from 'vue';
import { GhostCopyButton, GhostInput, } from '@ghostvue/themes';
const inviteLink = 'https://app.example.com/join/7f3c-team-design';
const field = useTemplateRef('field');
const failed = shallowRef(false);
/*
 * A write can fail: an insecure origin, denied permission, an embedded frame.
 * The button announces that. Only the app knows where the link is shown, so it
 * moves to the link, selects it, and says what to do next.
 */
function onCopySettled({ ok }) {
    failed.value = !ok;
    if (ok)
        return;
    // Browsers differ on whether `select()` also moves focus, and the copy
    // shortcut needs both.
    field.value?.element?.focus();
    field.value?.element?.select();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(failed, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invite-link" },
    });
    /** @type {__VLS_StyleScopedClasses['invite-link']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "invite-link__label" },
        for: "copy-button-invite-link",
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
        id: "copy-button-invite-link", ref: "field", ...{ class: "invite-link__field" }, modelValue: (__VLS_unwrap(inviteLink, {})), readonly: true, block: true,
    }));
    const __VLS_2 = __VLS_1({
        id: "copy-button-invite-link",
        ref: "field",
        ...{ class: "invite-link__field" },
        modelValue: (__VLS_unwrap(inviteLink, {})),
        readonly: true,
        block: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['invite-link__field']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostCopyButton | typeof GhostCopyButton} */
    GhostCopyButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onCopySettled': {} }, text: (__VLS_unwrap(inviteLink, {})), messages: ({ copied: 'Invite link copied', failed: 'Copy failed. The link is selected.', }),
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onCopySettled': {} },
        text: (__VLS_unwrap(inviteLink, {})),
        messages: ({
            copied: 'Invite link copied',
            failed: 'Copy failed. The link is selected.',
        }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.copySettled} */
        onCopySettled: (onCopySettled),
    };
    void __VLS_11;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [inviteLink, inviteLink,];
    if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "invite-link__error" },
        });
        /** @type {__VLS_StyleScopedClasses['invite-link__error']} */ ;
    }
    // @ts-ignore
    [failed,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
