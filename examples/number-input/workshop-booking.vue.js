import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostNumberInput, } from '@ghostvue/themes';
const MAX_SEATS = 6;
const MAX_MINUTES = 180;
const RATE_PER_SEAT_HOUR = 30;
const seats = ref(2);
const minutes = ref(90);
const reserved = ref('');
const price = computed(() => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
}).format(((seats.value ?? 0) * (minutes.value ?? 0) * RATE_PER_SEAT_HOUR) / 60));
// One polite message for whichever limit the reader reaches. The stepper
// button for that direction is disabled at the bound, so say why in words.
const limitMessage = computed(() => {
    if (reserved.value)
        return reserved.value;
    const limits = [];
    if (seats.value === MAX_SEATS) {
        limits.push(`a booking holds up to ${String(MAX_SEATS)} seats`);
    }
    if (minutes.value === MAX_MINUTES)
        limits.push('sessions run up to 3 hours');
    return limits.length ? `Limit reached: ${limits.join(' and ')}.` : '';
});
function reserve() {
    if (seats.value === null || minutes.value === null)
        return;
    reserved.value = `Reserved ${String(seats.value)} seats for ${String(minutes.value)} minutes.`;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(reserved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    /** @type {__VLS_StyleScopedClasses['booking__footer']} */ ;
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    /** @type {__VLS_StyleScopedClasses['booking__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (reserve) },
        ...{ onInput: (...[$event]) => {
                void $event;
                return (reserved.value = '');
                // @ts-ignore
                [reserved,];
            } },
        ...{ class: "booking" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "booking-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "booking-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__header" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "booking-title",
            ...{ class: "booking__title" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "booking__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__lead']} */ ;
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "booking__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true,
    }));
    const __VLS_9 = __VLS_8({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(field), modelValue: (__VLS_unwrap(seats, {})), min: (1), max: (__VLS_unwrap(MAX_SEATS, {})), name: "seats", decrementLabel: "Remove a seat", incrementLabel: "Add a seat", block: true,
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            ...(field),
            modelValue: (__VLS_unwrap(seats, {})),
            min: (1),
            max: (__VLS_unwrap(MAX_SEATS, {})),
            name: "seats",
            decrementLabel: "Remove a seat",
            incrementLabel: "Add a seat",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (reserved.value = '');
                // @ts-ignore
                [reserved, seats, MAX_SEATS,];
            },
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_38;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        // @ts-ignore
        required: true,
    }));
    const __VLS_40 = __VLS_39({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_39));
    var __VLS_41;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
    // @ts-ignore
    }));
    const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
    var __VLS_47;
    const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
    // @ts-ignore
    [];
    let __VLS_50;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
    // @ts-ignore
    }));
    const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
    var __VLS_53;
    const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
    // @ts-ignore
    [];
    let __VLS_56;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
    // @ts-ignore
    }));
    const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
    var __VLS_59;
    {
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_61));
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostNumberInput} */
        GhostNumberInput;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...(field), modelValue: (__VLS_unwrap(minutes, {})), min: (30), max: (__VLS_unwrap(MAX_MINUTES, {})), step: (30), locale: "en-US", formatOptions: ({ style: 'unit', unit: 'minute', unitDisplay: 'long', }), name: "minutes", decrementLabel: "Shorten session", incrementLabel: "Lengthen session", block: true,
        }));
        const __VLS_64 = __VLS_63({
            ...{ 'onUpdate:modelValue': {} },
            ...(field),
            modelValue: (__VLS_unwrap(minutes, {})),
            min: (30),
            max: (__VLS_unwrap(MAX_MINUTES, {})),
            step: (30),
            locale: "en-US",
            formatOptions: ({
                style: 'unit',
                unit: 'minute',
                unitDisplay: 'long',
            }),
            name: "minutes",
            decrementLabel: "Shorten session",
            incrementLabel: "Lengthen session",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_63));
        let __VLS_67;
        const __VLS_68 = {
            /** @type {typeof __VLS_67.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (reserved.value = '');
                // @ts-ignore
                [reserved, minutes, MAX_MINUTES,];
            },
        };
        void __VLS_68;
        var __VLS_65;
        var __VLS_66;
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_69 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "booking__total" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__total']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({
            ...{ class: "booking__price" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__price']} */ ;
        (__VLS_unwrap(price, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "booking__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['booking__status']} */ ;
        (__VLS_unwrap(limitMessage, {}));
        let __VLS_70;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            type: "submit", ...{ class: "booking__action" },
        }));
        const __VLS_72 = __VLS_71({
            type: "submit",
            ...{ class: "booking__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_71));
        /** @type {__VLS_StyleScopedClasses['booking__action']} */ ;
        var __VLS_73;
        const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
        // @ts-ignore
        [price, limitMessage,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
