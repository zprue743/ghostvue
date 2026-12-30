import { computed, shallowRef } from 'vue';
import { GhostConfigProvider } from '@ghostvue/vue';
import { CalendarDate, GhostCard, GhostDatePicker, GhostDatePickerCalendar, GhostDatePickerContent, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldLabel, GhostNumberInput, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
const regions = {
    us: { label: 'United States', locale: 'en-US' },
    uk: { label: 'United Kingdom', locale: 'en-GB' },
    india: { label: 'India', locale: 'en-IN' },
};
const regionId = shallowRef('uk');
const locale = computed(() => regions[regionId.value].locale);
// Neither value depends on the locale, so switching region changes no data.
const dueDate = shallowRef(new CalendarDate(2027, 6, 14));
const amount = shallowRef(1250000);
const today = new CalendarDate(2027, 6, 3);
const dueText = computed(() => dueDate.value
    ? new Intl.DateTimeFormat(locale.value, {
        dateStyle: 'long',
        timeZone: 'UTC',
    }).format(dueDate.value.toDate('UTC'))
    : 'Not set');
function selectRegion(value) {
    if (value === 'us' || value === 'uk' || value === 'india') {
        regionId.value = value;
    }
}
function setDueDate(value) {
    dueDate.value = value instanceof CalendarDate ? value : null;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['invoice-terms__due']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostConfigProvider | typeof GhostConfigProvider} */
    GhostConfigProvider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        locale: (__VLS_unwrap(locale, {})),
    }));
    const __VLS_2 = __VLS_1({
        locale: (__VLS_unwrap(locale, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ class: "invoice-terms" }, lang: (__VLS_unwrap(locale, {})),
    }));
    const __VLS_8 = __VLS_7({
        ...{ class: "invoice-terms" },
        lang: (__VLS_unwrap(locale, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    /** @type {__VLS_StyleScopedClasses['invoice-terms']} */ ;
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { header: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "invoice-terms__title" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-terms__title']} */ ;
        // @ts-ignore
        [locale, locale,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invoice-terms__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['invoice-terms__fields']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(regionId, {})), 'aria-label': "Billing region",
    }));
    const __VLS_15 = __VLS_14({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(regionId, {})),
        'aria-label': "Billing region",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    const __VLS_19 = {
        /** @type {typeof __VLS_18.'update:modelValue'} */
        'onUpdate:modelValue': (selectRegion),
    };
    void __VLS_19;
    var __VLS_16;
    var __VLS_17;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
    const __VLS_21 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
    for (const [region, id] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
        let __VLS_22;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
            // @ts-ignore
            key: (id), value: (id),
        }));
        const __VLS_24 = __VLS_23({
            key: (id),
            value: (id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_23));
        var __VLS_25;
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
        (region.label);
        // @ts-ignore
        [regionId, regions,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        id: "invoice-amount",
    }));
    const __VLS_30 = __VLS_29({
        id: "invoice-amount",
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
    let __VLS_34;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
    // @ts-ignore
    }));
    const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
    var __VLS_37;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
    // @ts-ignore
    [];
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
    // @ts-ignore
    }));
    const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
    var __VLS_43;
    {
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_45));
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(amount, {})), block: true,
        }));
        const __VLS_48 = __VLS_47({
            ...(field),
            modelValue: (__VLS_unwrap(amount, {})),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        // @ts-ignore
        [amount,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "invoice-terms__due" },
    });
    /** @type {__VLS_StyleScopedClasses['invoice-terms__due']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    (__VLS_unwrap(dueText, {}));
    let __VLS_51;
    /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
    GhostDatePicker;
    // @ts-ignore
    const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(dueDate, {})), today: (__VLS_unwrap(today, {})),
    }));
    const __VLS_53 = __VLS_52({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(dueDate, {})),
        today: (__VLS_unwrap(today, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_52));
    let __VLS_56;
    const __VLS_57 = {
        /** @type {typeof __VLS_56.'update:modelValue'} */
        'onUpdate:modelValue': (setDueDate),
    };
    void __VLS_57;
    var __VLS_54;
    var __VLS_55;
    const { default: __VLS_58 } = __VLS_nonNull(__VLS_54.slots);
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostDatePickerTrigger | typeof GhostDatePickerTrigger} */
    GhostDatePickerTrigger;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
    // @ts-ignore
    }));
    const __VLS_61 = __VLS_60({}, ...__VLS_functionalComponentArgsRest(__VLS_60));
    var __VLS_62;
    const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
    // @ts-ignore
    [dueText, dueDate, today,];
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostDatePickerContent | typeof GhostDatePickerContent} */
    GhostDatePickerContent;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
    // @ts-ignore
    }));
    const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
    var __VLS_68;
    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostDatePickerCalendar} */
    GhostDatePickerCalendar;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
    // @ts-ignore
    }));
    const __VLS_73 = __VLS_72({}, ...__VLS_functionalComponentArgsRest(__VLS_72));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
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
