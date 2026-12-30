import { ref } from 'vue';
import { GhostRadioGroup, GhostRadioGroupItem } from '@ghostvue/vue';
const plan = ref('starter');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(plan, {})), name: "plan",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(plan, {})),
        name: "plan",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "starter",
    }));
    const __VLS_8 = __VLS_7({
        value: "starter",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        value: "pro",
    }));
    const __VLS_13 = __VLS_12({
        value: "pro",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        value: "enterprise",
    }));
    const __VLS_18 = __VLS_17({
        value: "enterprise",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    // @ts-ignore
    [plan,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_unwrap(plan, {}));
    // @ts-ignore
    [plan,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
