import { onBeforeUnmount, ref } from 'vue';
import { GhostButton } from '@ghostvue/themes';
const syncing = ref(false);
let resetTimer;
function sync() {
    syncing.value = true;
    resetTimer = setTimeout(() => {
        syncing.value = false;
    }, 2000);
}
onBeforeUnmount(() => {
    clearTimeout(resetTimer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(syncing, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "sync" }, variant: "outline", tone: "neutral", loading: (syncing.value),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        ...{ class: "sync" },
        variant: "outline",
        tone: "neutral",
        loading: (syncing.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (sync),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['sync']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'data-part': "icon",
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: "2",
        y: "3",
        width: "12",
        height: "11",
        rx: "2",
        fill: "#0f9d74",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M2 6.5h12M5 1.5v3M11 1.5v3",
        stroke: "#0b5f47",
        'stroke-width': "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'data-part': "icon",
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M6 3.5 10.5 8 6 12.5",
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.5",
    });
    if (syncing.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "loading-indicator",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "dots" },
            viewBox: "0 0 16 16",
            fill: "currentColor",
        });
        /** @type {__VLS_StyleScopedClasses['dots']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "2.5",
            cy: "8",
            r: "1.75",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "8",
            cy: "8",
            r: "1.75",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "13.5",
            cy: "8",
            r: "1.75",
        });
    }
    // @ts-ignore
    [syncing, syncing,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
