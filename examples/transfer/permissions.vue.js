import { ref } from 'vue';
import { GhostTransfer } from '@ghostvue/themes';
const permissions = [
    { value: 'view', label: 'View reports', disabled: true },
    { value: 'comment', label: 'Comment' },
    { value: 'edit', label: 'Edit reports' },
    { value: 'publish', label: 'Publish reports' },
    { value: 'invite', label: 'Invite people' },
    { value: 'billing', label: 'Manage billing' },
];
const granted = ref(['view', 'comment']);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['permissions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "permissions" },
    });
    /** @type {__VLS_StyleScopedClasses['permissions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({
        id: "permissions-heading",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "permissions-hint",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTransfer} */
    GhostTransfer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(granted, {})), items: (__VLS_unwrap(permissions, {})), sourceLabel: "Available permissions", targetLabel: "Granted permissions", 'aria-labelledby': "permissions-heading", 'aria-describedby': "permissions-hint",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(granted, {})),
        items: (__VLS_unwrap(permissions, {})),
        sourceLabel: "Available permissions",
        targetLabel: "Granted permissions",
        'aria-labelledby': "permissions-heading",
        'aria-describedby': "permissions-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [granted, permissions,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
