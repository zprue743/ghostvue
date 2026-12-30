import { ref } from 'vue';
import { GhostToggleGroup, GhostToggleGroupItem } from '@ghostvue/themes';
const alignment = ref('top');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostToggleGroup | typeof GhostToggleGroup} */
    GhostToggleGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(alignment, {})), orientation: "vertical", 'aria-label': "Vertical alignment",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(alignment, {})),
        orientation: "vertical",
        'aria-label': "Vertical alignment",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        value: "top",
    }));
    const __VLS_8 = __VLS_7({
        value: "top",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [alignment,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        value: "middle",
    }));
    const __VLS_14 = __VLS_13({
        value: "middle",
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostToggleGroupItem | typeof GhostToggleGroupItem} */
    GhostToggleGroupItem;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        value: "bottom",
    }));
    const __VLS_20 = __VLS_19({
        value: "bottom",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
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
