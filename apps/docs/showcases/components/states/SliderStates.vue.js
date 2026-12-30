import { GhostSlider } from '@ghostvue/themes';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "sliders" },
    });
    /** @type {__VLS_StyleScopedClasses['sliders']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "Volume", defaultValue: (60),
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Volume",
        defaultValue: (60),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        'aria-label': "Price", range: true, defaultValue: ([20, 70]), tone: "neutral",
    }));
    const __VLS_7 = __VLS_6({
        'aria-label': "Price",
        range: true,
        defaultValue: ([20, 70]),
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        'aria-label': "Risk", defaultValue: (80), tone: "danger",
    }));
    const __VLS_12 = __VLS_11({
        'aria-label': "Risk",
        defaultValue: (80),
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        'aria-label': "Locked volume", defaultValue: (40), disabled: true,
    }));
    const __VLS_17 = __VLS_16({
        'aria-label': "Locked volume",
        defaultValue: (40),
        disabled: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
