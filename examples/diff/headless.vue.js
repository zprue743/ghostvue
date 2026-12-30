import { GhostDiff } from '@ghostvue/vue';
/*
 * The unstyled GhostDiff with the app's own CSS on the documented hooks. The
 * component already scrolls long lines, keeps their spaces, and writes the
 * signs and their text equivalents without any of it.
 */
const before = `{
  "name": "release-notes",
  "private": true,
  "engines": {
    "node": ">=20"
  }
}
`;
const after = before.replace('>=20', '>=22');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "config-diff" }, before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "package.json", contextLines: (1),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "config-diff" },
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "package.json",
        contextLines: (1),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['config-diff']} */ ;
    // @ts-ignore
    [before, after,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
