import { computed, ref } from 'vue';
import { GhostSlider } from '@ghostvue/themes';
const MAX = 1000;
const marks = [0, 250, 500, 1000];
const storage = ref(250);
/** Follows only finished changes, as a request for the price would. */
const priced = ref(storage.value);
const size = (gigabytes) => gigabytes === MAX ? '1 TB' : `${String(gigabytes)} GB`;
const price = computed(() => `$${(2 + priced.value * 0.02).toFixed(2)} a month for ${size(priced.value)}`);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(priced, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['storage']} */ ;
    /** @type {__VLS_StyleScopedClasses['storage__mark']} */ ;
    /** @type {__VLS_StyleScopedClasses['storage__mark']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "storage" },
    });
    /** @type {__VLS_StyleScopedClasses['storage']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "storage__head" },
    });
    /** @type {__VLS_StyleScopedClasses['storage__head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: "storage-label",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (__VLS_unwrap(size, {})(__VLS_unwrap(storage, {})));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSlider | typeof GhostSlider} */
    GhostSlider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommit': {} }, modelValue: (__VLS_unwrap(storage, {})), ...{ class: "storage__slider" }, 'aria-labelledby': "storage-label", max: (__VLS_unwrap(MAX, {})), step: (50), formatValue: (__VLS_unwrap(size, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommit': {} },
        modelValue: (__VLS_unwrap(storage, {})),
        ...{ class: "storage__slider" },
        'aria-labelledby': "storage-label",
        max: (__VLS_unwrap(MAX, {})),
        step: (50),
        formatValue: (__VLS_unwrap(size, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.commit} */
        onCommit: (...[$event]) => {
            void $event;
            return (priced.value = $event);
            // @ts-ignore
            [size, size, storage, storage, MAX, priced,];
        },
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['storage__slider']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "storage__marks" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['storage__marks']} */ ;
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(marks, {})));
    for (const [mark] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (mark),
            ...{ class: "storage__mark" },
            ...{ style: ({ insetInlineStart: `${(mark / __VLS_unwrap(MAX, {})) * 100}%` }) },
        });
        /** @type {__VLS_StyleScopedClasses['storage__mark']} */ ;
        (__VLS_unwrap(size, {})(mark));
        // @ts-ignore
        [size, MAX, marks,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "storage__price" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['storage__price']} */ ;
    (__VLS_unwrap(price, {}));
    // @ts-ignore
    [price,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
