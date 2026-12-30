import { GhostAvatar } from '@ghostvue/vue';
const src = 'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#4f46e5"/></svg>');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostAvatar} */
    GhostAvatar;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        src: (__VLS_unwrap(src, {})), name: "Indigo Square", alt: "Indigo avatar",
    }));
    const __VLS_2 = __VLS_1({
        src: (__VLS_unwrap(src, {})),
        name: "Indigo Square",
        alt: "Indigo avatar",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    // @ts-ignore
    [src,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
