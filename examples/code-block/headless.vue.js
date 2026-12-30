import { GhostCodeBlock } from '@ghostvue/vue';
/*
 * The unstyled GhostCodeBlock with the app's own CSS. Every rule targets a
 * documented hook (`data-part`, `data-state`, `data-fold`); the component
 * already scrolls the viewport sideways, clips the fold and shows the
 * failure text without any of it. Colors use semantic tokens with system
 * color fallbacks, so the copied source also works without a theme.
 */
const code = `{
  "name": "release-notes",
  "private": true,
  "scripts": {
    "build": "vite build",
    "preview": "vite preview --port 4173 --strictPort --host 127.0.0.1 --open /changelog"
  },
  "dependencies": {
    "@ghostvue/vue": "^0.4.0"
  }
}
`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "config-sample" }, code: (__VLS_unwrap(code, {})), title: "package.json", language: "json", foldLines: (6),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "config-sample" },
        code: (__VLS_unwrap(code, {})),
        title: "package.json",
        language: "json",
        foldLines: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['config-sample']} */ ;
    // @ts-ignore
    [code,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
