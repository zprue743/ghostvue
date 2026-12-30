import { GhostDiff } from '@ghostvue/themes';
/*
 * Prose, where each paragraph is one long line. `wrap` keeps the text readable
 * without scrolling sideways, and `context-lines` shows the whole policy.
 */
const before = `Password policy

Passwords must be at least 8 characters long and changed every 90 days.

Accounts lock after ten failed attempts. An administrator can unlock an account after confirming the owner's identity.
`;
const after = `Password policy

Passwords must be at least 15 characters long. Change a password only when there is evidence that it was exposed.

Accounts lock after ten failed attempts. An administrator can unlock an account after confirming the owner's identity.
`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "Password policy", contextLines: (Infinity), wrap: true,
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "Password policy",
        contextLines: (Infinity),
        wrap: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [before, after,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
