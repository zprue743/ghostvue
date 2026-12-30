import { shallowRef, useId, useTemplateRef } from 'vue';
import { GhostTimePicker, GhostTimePickerContent, GhostTimePickerInput, GhostTimePickerTrigger, Time, } from '@ghostvue/vue';
const id = useId();
const wakeUp = shallowRef(new Time(6, 45));
const input = useTemplateRef('input');
// The button turns itself off, so focus moves to the field.
function turnOff(clear) {
    clear();
    input.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['alarm__input']} */ ;
    /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
    /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
    /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
    /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
    /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "alarm" },
    });
    /** @type {__VLS_StyleScopedClasses['alarm']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTimePicker | typeof GhostTimePicker} */
    GhostTimePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(wakeUp, {})), listStep: (60), messages: ({ trigger: 'Show times' }),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(wakeUp, {})),
        listStep: (60),
        messages: ({ trigger: 'Show times' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ errors, value, clear }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "alarm__label" },
            for: (__VLS_unwrap(id, {})),
        });
        /** @type {__VLS_StyleScopedClasses['alarm__label']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "alarm__control" },
        });
        /** @type {__VLS_StyleScopedClasses['alarm__control']} */ ;
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostTimePickerInput} */
        GhostTimePickerInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            id: (__VLS_unwrap(id, {})), ref: "input", ...{ class: "alarm__input" },
        }));
        const __VLS_8 = __VLS_7({
            id: (__VLS_unwrap(id, {})),
            ref: "input",
            ...{ class: "alarm__input" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['alarm__input']} */ ;
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostTimePickerTrigger} */
        GhostTimePickerTrigger;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            ...{ class: "alarm__trigger" },
        }));
        const __VLS_13 = __VLS_12({
            ...{ class: "alarm__trigger" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        /** @type {__VLS_StyleScopedClasses['alarm__trigger']} */ ;
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostTimePickerContent} */
        GhostTimePickerContent;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            ...{ class: "alarm__times" }, offset: (4),
        }));
        const __VLS_18 = __VLS_17({
            ...{ class: "alarm__times" },
            offset: (4),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        /** @type {__VLS_StyleScopedClasses['alarm__times']} */ ;
        const __VLS_21 = __VLS_tryAsConstant((errors));
        for (const [error] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (error.code),
                ...{ class: "alarm__error" },
            });
            /** @type {__VLS_StyleScopedClasses['alarm__error']} */ ;
            (error.message);
            // @ts-ignore
            [wakeUp, id, id,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (turnOff(clear));
                    // @ts-ignore
                    [];
                } },
            type: "button",
            disabled: (!value),
        });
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
