import { ref } from 'vue';
import { GhostButton, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/vue';
const region = ref('us-east');
const submitted = ref('');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (submitted.value = __VLS_unwrap(region, {}));
                // @ts-ignore
                [submitted, region,];
            } },
        ...{ onReset: (...[$event]) => {
                void $event;
                return (submitted.value = '');
                // @ts-ignore
                [submitted,];
            } },
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(region, {})), name: "region", defaultValue: "us-east",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(region, {})),
        name: "region",
        defaultValue: "us-east",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "us-east",
    }));
    const __VLS_8 = __VLS_7({
        value: "us-east",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "eu-west",
    }));
    const __VLS_13 = __VLS_12({
        value: "eu-west",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    // @ts-ignore
    [region,];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_18 = __VLS_17({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [];
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        type: "reset",
    }));
    const __VLS_24 = __VLS_23({
        type: "reset",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [];
    if (submitted.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (submitted.value);
    }
    // @ts-ignore
    [submitted, submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
