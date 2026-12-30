import { GhostDiff } from '@ghostvue/themes';
/*
 * A file saved with Windows line endings, then with Unix ones. Every line
 * reads the same, so the diff says what changed instead of showing nothing.
 */
const after = `retries: 3
timeout: 30
`;
const before = after.replaceAll('\n', '\r\n');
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
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "deploy.yml",
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "deploy.yml",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [before, after,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
