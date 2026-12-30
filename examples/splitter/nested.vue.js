import { ref } from 'vue';
import { GhostSplitter, GhostSplitterHandle, GhostSplitterPanel, } from '@ghostvue/themes';
const files = ['app.vue', 'main.ts', 'router.ts', 'theme.css', 'README.md'];
const code = `const app = createApp(App)
app.use(router)
app.mount('#app')`;
const log = `ready in 312 ms
page reload src/router.ts
updated src/app.vue
updated src/theme.css`;
const filesSize = ref(30);
const consoleSize = ref(40);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        size: (__VLS_unwrap(filesSize, {})), ...{ class: "workspace" }, min: "96px",
    }));
    const __VLS_2 = __VLS_1({
        size: (__VLS_unwrap(filesSize, {})),
        ...{ class: "workspace" },
        min: "96px",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['workspace']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        side: "start", ...{ class: "workspace__pane" },
    }));
    const __VLS_8 = __VLS_7({
        side: "start",
        ...{ class: "workspace__pane" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
    const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(files, {})));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (file),
        });
        (file);
        // @ts-ignore
        [filesSize, files,];
    }
    // @ts-ignore
    [];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        'aria-label': "Files width",
    }));
    const __VLS_15 = __VLS_14({
        'aria-label': "Files width",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        side: "end",
    }));
    const __VLS_20 = __VLS_19({
        side: "end",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        size: (__VLS_unwrap(consoleSize, {})), ...{ class: "workspace__main" }, orientation: "vertical", primary: "end", min: "64px", secondaryMin: "80px", collapsible: true,
    }));
    const __VLS_26 = __VLS_25({
        size: (__VLS_unwrap(consoleSize, {})),
        ...{ class: "workspace__main" },
        orientation: "vertical",
        primary: "end",
        min: "64px",
        secondaryMin: "80px",
        collapsible: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    /** @type {__VLS_StyleScopedClasses['workspace__main']} */ ;
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        side: "start", ...{ class: "workspace__pane" },
    }));
    const __VLS_32 = __VLS_31({
        side: "start",
        ...{ class: "workspace__pane" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
        tabindex: "0",
        'aria-label': "main.ts",
    });
    (__VLS_unwrap(code, {}));
    // @ts-ignore
    [consoleSize, code,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        'aria-label': "Console height",
    }));
    const __VLS_38 = __VLS_37({
        'aria-label': "Console height",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        side: "end", ...{ class: "workspace__pane" },
    }));
    const __VLS_43 = __VLS_42({
        side: "end",
        ...{ class: "workspace__pane" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    /** @type {__VLS_StyleScopedClasses['workspace__pane']} */ ;
    var __VLS_44;
    const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({
        tabindex: "0",
        'aria-label': "Console",
    });
    (__VLS_unwrap(log, {}));
    // @ts-ignore
    [log,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
