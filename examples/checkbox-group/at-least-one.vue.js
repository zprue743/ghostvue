import { computed, ref, useTemplateRef, watchEffect } from 'vue';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostSwitch, } from '@ghostvue/themes';
const sundays = ref(false);
const mondayOff = ref(false);
const options = computed(() => [
    ...(sundays.value ? [{ value: 'sun', label: 'Sunday', off: false }] : []),
    { value: 'mon', label: 'Monday', off: mondayOff.value },
    { value: 'wed', label: 'Wednesday', off: false },
    { value: 'fri', label: 'Friday', off: false },
]);
const days = ref([]);
const submitted = ref('');
const group = useTemplateRef('group');
/*
 * The browser has no rule for a whole group, so the first checkbox carries it.
 * It skips a disabled checkbox, so this is the first one that is on offer.
 */
watchEffect((onCleanup) => {
    const offered = options.value.filter((day) => !day.off);
    const chosen = offered.some((day) => days.value.includes(day.value));
    const box = group.value?.element?.querySelector(`input[value="${offered[0]?.value ?? ''}"]`);
    box?.setCustomValidity(chosen ? '' : 'Choose at least one day.');
    // Another checkbox may become the first. This one must not block the form.
    onCleanup(() => box?.setCustomValidity(''));
}, { flush: 'post' });
function onSubmit(event) {
    const form = event.currentTarget;
    submitted.value = new FormData(form).getAll('days').map(String).join(', ');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(submitted, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "delivery" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "delivery__settings" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery__settings']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "delivery__option" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery__option']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(sundays, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(sundays, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "delivery__option" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery__option']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        modelValue: (__VLS_unwrap(mondayOff, {})),
    }));
    const __VLS_7 = __VLS_6({
        modelValue: (__VLS_unwrap(mondayOff, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (onSubmit) },
        ...{ class: "delivery__form" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery__form']} */ ;
    let __VLS_10;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
        // @ts-ignore
        ref: "group", modelValue: (__VLS_unwrap(days, {})), name: "days",
    }));
    const __VLS_12 = __VLS_11({
        ref: "group",
        modelValue: (__VLS_unwrap(days, {})),
        name: "days",
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    var __VLS_13;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    const __VLS_16 = __VLS_tryAsConstant((__VLS_unwrap(options, {})));
    for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (day.value),
            ...{ class: "delivery__option" },
        });
        /** @type {__VLS_StyleScopedClasses['delivery__option']} */ ;
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
            // @ts-ignore
            value: (day.value), disabled: (day.off),
        }));
        const __VLS_19 = __VLS_18({
            value: (day.value),
            disabled: (day.off),
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        (day.label);
        // @ts-ignore
        [sundays, mondayOff, days, options,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "delivery__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['delivery__actions']} */ ;
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_24 = __VLS_23({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [];
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        type: "reset", variant: "ghost", tone: "neutral",
    }));
    const __VLS_30 = __VLS_29({
        type: "reset",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "delivery__result" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['delivery__result']} */ ;
    (submitted.value ? `Saved: ${submitted.value}` : 'Nothing saved yet');
    // @ts-ignore
    [submitted, submitted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
