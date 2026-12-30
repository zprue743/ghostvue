import { ref } from 'vue';
import { GhostButton, GhostCodeBlock } from '@ghostvue/themes';
/*
 * A log in a panel of a fixed height. The height is one CSS rule on the
 * viewport. GhostCodeBlock notices that the text no longer fits, and makes the
 * viewport a named tab stop, so the log also scrolls with the arrow keys.
 */
const wrap = ref(false);
const log = `$ pnpm build
[12:04:07] Building for production
[12:04:08] 214 modules transformed
[12:04:09] warning: assets/report-viewer.js is 612 kB after minification. Load the report viewer on demand, or split it with a dynamic import.
[12:04:09] dist/index.html                    1.2 kB
[12:04:09] dist/assets/index.css             48.6 kB
[12:04:09] dist/assets/index.js             181.4 kB
[12:04:09] dist/assets/report-viewer.js     612.0 kB
[12:04:09] dist/assets/invoices.js           39.7 kB
[12:04:09] dist/assets/settings.js           22.1 kB
[12:04:09] Built in 2.31 s

$ pnpm test
[12:04:11] 38 test files
[12:04:19] 412 tests passed, 0 failed
[12:04:19] Finished in 8.02 s

$ pnpm deploy
[12:04:21] Uploading 9 files
[12:04:23] https://preview.example.com/deployments/2f6b1c0e94d7a83f5b21c6e0d9f4a7b8/reports
[12:04:23] Deployed
`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(wrap, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "build-log" }, code: (__VLS_unwrap(log, {})), title: "Build log", wrap: (wrap.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "build-log" },
        code: (__VLS_unwrap(log, {})),
        title: "Build log",
        wrap: (wrap.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['build-log']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { actions: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", variant: "ghost", 'aria-pressed': (wrap.value),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            size: "sm",
            variant: "ghost",
            'aria-pressed': (wrap.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                return (wrap.value = !wrap.value);
                // @ts-ignore
                [log, wrap, wrap, wrap, wrap,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
