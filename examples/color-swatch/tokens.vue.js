import { GhostColorSwatch } from '@ghostvue/themes';
const tokens = [
    { name: 'Primary action', token: '--ghost-action-primary-bg' },
    { name: 'Danger action', token: '--ghost-action-danger-bg' },
    { name: 'Success text', token: '--ghost-status-success-fg' },
    { name: 'Page background', token: '--ghost-surface-bg' },
    { name: 'Strong border', token: '--ghost-border-strong' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['swatch-tokens']} */ ;
    /** @type {__VLS_StyleScopedClasses['swatch-tokens']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "swatch-tokens" },
    });
    /** @type {__VLS_StyleScopedClasses['swatch-tokens']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(tokens, {})));
    for (const [{ name, token }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (token),
        });
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostColorSwatch} */
        GhostColorSwatch;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            color: (token),
        }));
        const __VLS_3 = __VLS_2({
            color: (token),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
        (token);
        // @ts-ignore
        [tokens,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
