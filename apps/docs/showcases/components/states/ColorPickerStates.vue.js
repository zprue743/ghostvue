import { GhostColorPicker, GhostColorPickerContent, GhostColorPickerPanel, GhostColorPickerTrigger, } from '@ghostvue/themes';
import { controlStates } from './control-states';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "colors" },
    });
    /** @type {__VLS_StyleScopedClasses['colors']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(controlStates, {})));
    for (const [{ label, invalid, disabled }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostColorPicker | typeof GhostColorPicker} */
        GhostColorPicker;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (label), defaultValue: "#0f766e", invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_3 = __VLS_2({
            key: (label),
            defaultValue: "#0f766e",
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostColorPickerTrigger} */
        GhostColorPickerTrigger;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            'aria-label': (`${label} color`),
        }));
        const __VLS_9 = __VLS_8({
            'aria-label': (`${label} color`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostColorPickerContent | typeof GhostColorPickerContent} */
        GhostColorPickerContent;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostColorPickerPanel} */
        GhostColorPickerPanel;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        }));
        const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
        // @ts-ignore
        [controlStates,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
