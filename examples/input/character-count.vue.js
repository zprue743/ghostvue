import { computed, ref } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
import { GhostButton, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, GhostInputGroup, GhostInputGroupText, } from '@ghostvue/themes';
const LIMIT = 80;
const NEAR = 10;
const summary = ref('Checkout is slow for some customers in us-east.');
const saved = ref('');
// Counts an emoji as one character, where `length` would say two.
const used = computed(() => Array.from(summary.value).length);
const tooLong = computed(() => used.value > LIMIT);
/*
 * The text stays the same from key to key, so a screen reader says it once
 * when the reader comes near the limit. Past the limit the error speaks.
 */
const announcement = computed(() => !tooLong.value && LIMIT - used.value <= NEAR
    ? `${String(NEAR)} or fewer characters left.`
    : '');
function save() {
    if (tooLong.value)
        return;
    saved.value = `Posted: ${summary.value}`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(tooLong, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "incident-summary" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['incident-summary']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: (tooLong.value),
    }));
    const __VLS_2 = __VLS_1({
        invalid: (tooLong.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [tooLong,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostInputGroup | typeof GhostInputGroup} */
        GhostInputGroup;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_26 = __VLS_25({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        {
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            const [control] = __VLS_vSlot(__VLS_nonNull(__VLS_29));
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
                // @ts-ignore
                ...(control), modelValue: (__VLS_unwrap(summary, {})), name: "summary", autocomplete: "off",
            }));
            const __VLS_32 = __VLS_31({
                ...(control),
                modelValue: (__VLS_unwrap(summary, {})),
                name: "summary",
                autocomplete: "off",
            }, ...__VLS_functionalComponentArgsRest(__VLS_31));
            let __VLS_35;
            /** @ts-ignore @type { | typeof GhostInputGroupText | typeof GhostInputGroupText} */
            GhostInputGroupText;
            // @ts-ignore
            const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
                // @ts-ignore
                ...{ class: "incident-summary__count" },
            }));
            const __VLS_37 = __VLS_36({
                ...{ class: "incident-summary__count" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_36));
            /** @type {__VLS_StyleScopedClasses['incident-summary__count']} */ ;
            var __VLS_38;
            const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
            (__VLS_unwrap(used, {}));
            (__VLS_unwrap(LIMIT, {}));
            // @ts-ignore
            [summary, used, LIMIT,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    if (tooLong.value) {
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        }));
        const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        (__VLS_unwrap(LIMIT, {}));
        // @ts-ignore
        [tooLong, LIMIT,];
    }
    // @ts-ignore
    [];
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
    GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        role: "status",
    }));
    const __VLS_49 = __VLS_48({
        role: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    (__VLS_unwrap(announcement, {}));
    // @ts-ignore
    [announcement,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "incident-summary__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['incident-summary__actions']} */ ;
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_55 = __VLS_54({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    var __VLS_56;
    const { default: __VLS_58 } = __VLS_nonNull(__VLS_56.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({
        'aria-label': "Result",
        ...{ class: "incident-summary__result" },
    });
    /** @type {__VLS_StyleScopedClasses['incident-summary__result']} */ ;
    (__VLS_unwrap(saved, {}));
    // @ts-ignore
    [saved,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
