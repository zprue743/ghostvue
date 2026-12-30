import { computed, ref } from 'vue';
import { GhostButton, GhostProgress } from '@ghostvue/themes';
import '@ghostvue/themes/recipes/progress-ring.css';
const total = 48;
const uploaded = ref(18);
const isDone = computed(() => uploaded.value === total);
function next() {
    uploaded.value = isDone.value ? 0 : Math.min(total, uploaded.value + 10);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(isDone, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['rings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rings" },
    });
    /** @type {__VLS_StyleScopedClasses['rings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rings__row" },
    });
    /** @type {__VLS_StyleScopedClasses['rings__row']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostProgress | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        dataShape: "ring", size: "lg", tone: (isDone.value ? 'success' : 'accent'), value: (__VLS_unwrap(uploaded, {})), max: (__VLS_unwrap(total, {})), label: "Uploading photos", valueText: (`${__VLS_unwrap(uploaded, {})} of ${__VLS_unwrap(total, {})} photos`),
    }));
    const __VLS_2 = __VLS_1({
        dataShape: "ring",
        size: "lg",
        tone: (isDone.value ? 'success' : 'accent'),
        value: (__VLS_unwrap(uploaded, {})),
        max: (__VLS_unwrap(total, {})),
        label: "Uploading photos",
        valueText: (`${__VLS_unwrap(uploaded, {})} of ${__VLS_unwrap(total, {})} photos`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ percent }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        (percent === null ? '' : `${Math.round(percent)}%`);
        // @ts-ignore
        [isDone, uploaded, uploaded, total, total,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rings__text" },
    });
    /** @type {__VLS_StyleScopedClasses['rings__text']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (__VLS_unwrap(uploaded, {}));
    (__VLS_unwrap(total, {}));
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.click} */
        onClick: (next),
    };
    void __VLS_12;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_9.slots);
    (isDone.value ? 'Start again' : 'Next batch');
    // @ts-ignore
    [isDone, uploaded, total,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "rings__row" },
    });
    /** @type {__VLS_StyleScopedClasses['rings__row']} */ ;
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        dataShape: "ring", size: "sm", label: "Preparing the album",
    }));
    const __VLS_16 = __VLS_15({
        dataShape: "ring",
        size: "sm",
        label: "Preparing the album",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "rings__text" },
    });
    /** @type {__VLS_StyleScopedClasses['rings__text']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
