import { GhostRadioGroup, GhostRadioGroupItem } from '@ghostvue/themes';
import { controlStates } from './control-states';
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "radios" },
    });
    /** @type {__VLS_StyleScopedClasses['radios']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(controlStates, {})));
    for (const [{ label, invalid, disabled }] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
        GhostRadioGroup;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (label), 'aria-label': (`${label} density`), defaultValue: "comfortable", orientation: "horizontal", invalid: (invalid), disabled: (disabled),
        }));
        const __VLS_3 = __VLS_2({
            key: (label),
            'aria-label': (`${label} density`),
            defaultValue: "comfortable",
            orientation: "horizontal",
            invalid: (invalid),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "radios__option" },
        });
        /** @type {__VLS_StyleScopedClasses['radios__option']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            value: "compact",
        }));
        const __VLS_9 = __VLS_8({
            value: "compact",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "radios__option" },
        });
        /** @type {__VLS_StyleScopedClasses['radios__option']} */ ;
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            value: "comfortable",
        }));
        const __VLS_14 = __VLS_13({
            value: "comfortable",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        (label);
        // @ts-ignore
        [controlStates,];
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
