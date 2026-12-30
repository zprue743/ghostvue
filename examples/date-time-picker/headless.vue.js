import { shallowRef, useId } from 'vue';
import { GhostDatePickerInput, GhostDateTimePicker, GhostTimePickerInput, parseZonedDateTime, } from '@ghostvue/vue';
const id = useId();
const backupAt = shallowRef(parseZonedDateTime('2027-11-07T01:30:00-05:00[America/Chicago]'));
/** "05:00" from an ISO text that ends in "-05:00[America/Chicago]". */
function offsetOf(moment) {
    return /[+-]\d\d:\d\d/.exec(moment.toString().slice(19))?.[0] ?? 'UTC';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['backup__choice']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "backup" },
    });
    /** @type {__VLS_StyleScopedClasses['backup']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDateTimePicker | typeof GhostDateTimePicker} */
    GhostDateTimePicker;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(backupAt, {})), timeZone: "America/Chicago",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(backupAt, {})),
        timeZone: "America/Chicago",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ errors, occurrences, chooseOccurrence, value }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`${__VLS_unwrap(id, {})}-date`),
        });
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostDatePickerInput} */
        GhostDatePickerInput;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            id: (`${__VLS_unwrap(id, {})}-date`),
        }));
        const __VLS_8 = __VLS_7({
            id: (`${__VLS_unwrap(id, {})}-date`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`${__VLS_unwrap(id, {})}-time`),
        });
        let __VLS_11;
        /** @ts-ignore @type { | typeof GhostTimePickerInput} */
        GhostTimePickerInput;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
            // @ts-ignore
            id: (`${__VLS_unwrap(id, {})}-time`),
        }));
        const __VLS_13 = __VLS_12({
            id: (`${__VLS_unwrap(id, {})}-time`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        if (occurrences.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                role: "group",
                'aria-label': "This time occurs twice",
                ...{ class: "backup__choice" },
            });
            /** @type {__VLS_StyleScopedClasses['backup__choice']} */ ;
            const __VLS_16 = __VLS_tryAsConstant((occurrences));
            for (const [moment] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(occurrences.length > 0))
                                throw 0;
                            return (chooseOccurrence(moment));
                            // @ts-ignore
                            [backupAt, id, id, id, id,];
                        } },
                    key: (moment.toString()),
                    type: "button",
                    'aria-pressed': (value?.compare(moment) === 0),
                });
                (offsetOf(moment));
                // @ts-ignore
                [];
            }
        }
        const __VLS_17 = __VLS_tryAsConstant((errors));
        for (const [error] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (error.code),
                ...{ class: "backup__error" },
            });
            /** @type {__VLS_StyleScopedClasses['backup__error']} */ ;
            (error.message);
            // @ts-ignore
            [];
        }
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
