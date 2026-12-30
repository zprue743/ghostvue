import { ref } from 'vue';
import { GhostSplitter, GhostSplitterHandle, GhostSplitterPanel, } from '@ghostvue/vue';
const size = ref(35);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['split__handle']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSplitter | typeof GhostSplitter} */
    GhostSplitter;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        size: (__VLS_unwrap(size, {})), ...{ class: "split" }, min: "80px", secondaryMin: "120px",
    }));
    const __VLS_2 = __VLS_1({
        size: (__VLS_unwrap(size, {})),
        ...{ class: "split" },
        min: "80px",
        secondaryMin: "120px",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['split']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        side: "start", ...{ class: "split__panel" },
    }));
    const __VLS_8 = __VLS_7({
        side: "start",
        ...{ class: "split__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['split__panel']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [size,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostSplitterHandle | typeof GhostSplitterHandle} */
    GhostSplitterHandle;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        ...{ class: "split__handle" }, 'aria-label': "Contents width",
    }));
    const __VLS_14 = __VLS_13({
        ...{ class: "split__handle" },
        'aria-label': "Contents width",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['split__handle']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
        ...{ class: "split__grip" },
    });
    /** @type {__VLS_StyleScopedClasses['split__grip']} */ ;
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostSplitterPanel | typeof GhostSplitterPanel} */
    GhostSplitterPanel;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        side: "end", ...{ class: "split__panel" },
    }));
    const __VLS_20 = __VLS_19({
        side: "end",
        ...{ class: "split__panel" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    /** @type {__VLS_StyleScopedClasses['split__panel']} */ ;
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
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
