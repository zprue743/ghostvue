import { computed, nextTick, ref, shallowReactive, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostInput, GhostNumberInput, GhostRadioGroup, GhostRadioGroupItem, GhostStepper, useGhostForm, } from '@ghostvue/themes';
const wizard = [
    { value: 'dates', label: 'Dates', fields: ['checkIn', 'checkOut'] },
    { value: 'guests', label: 'Guests', fields: ['adults', 'children'] },
    { value: 'room', label: 'Room', fields: ['roomId'] },
    { value: 'contact', label: 'Contact', fields: ['name', 'email'] },
    { value: 'review', label: 'Review', fields: [] },
];
const rooms = [
    { id: 'standard', name: 'Standard queen', price: 129 },
    { id: 'deluxe', name: 'Deluxe king', price: 179 },
    { id: 'suite', name: 'Garden suite', price: 249 },
];
// The demo server already holds a booking for this address.
const REGISTERED_EMAIL = 'taken@example.com';
function issuesFor(data) {
    const issues = [];
    const add = (path, message) => {
        issues.push({ message, path: [path] });
    };
    if (!data.checkIn)
        add('checkIn', 'Choose a check-in date.');
    if (!data.checkOut)
        add('checkOut', 'Choose a check-out date.');
    else if (data.checkIn && data.checkOut.compare(data.checkIn) < 1) {
        add('checkOut', 'Check out at least one night after check-in.');
    }
    if (data.adults === null || data.adults < 1 || data.adults > 4) {
        add('adults', 'Rooms take 1 to 4 adults.');
    }
    if (data.children === null || data.children < 0 || data.children > 3) {
        add('children', 'Rooms take up to 3 children.');
    }
    if (!data.roomId)
        add('roomId', 'Choose a room.');
    if (!data.name.trim())
        add('name', 'Enter the name for the booking.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
        add('email', 'Enter an email address for the confirmation.');
    }
    return issues;
}
// Async, like a schema that checks availability: every pass takes a moment,
// so a newer pass can supersede an older one while the user types.
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        async validate(raw) {
            const data = raw;
            await new Promise((resolve) => setTimeout(resolve, 150));
            const issues = issuesFor(data);
            return issues.length > 0 ? { issues } : { value: { ...data } };
        },
    },
};
// Shallow, so the dates stay plain `CalendarDate` objects rather than proxies.
const values = shallowReactive({
    checkIn: null,
    checkOut: null,
    adults: 2,
    children: 0,
    roomId: '',
    name: '',
    email: '',
});
const current = ref('dates');
const completed = ref(new Set());
const confirmation = ref('');
const heading = useTemplateRef('heading');
const form = useGhostForm({
    schema,
    values,
    async onSubmit({ output, setFieldErrors }) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        if (output.email.trim().toLowerCase() === REGISTERED_EMAIL) {
            // A server error on a step the user already finished: the step turns
            // invalid, stays complete and navigable, and the app moves there
            // directly (a programmatic move, so no validation runs).
            setFieldErrors('email', [
                'This email already has a booking. Use another address.',
            ]);
            current.value = 'contact';
            await nextTick();
            emailInput()?.focus();
            return;
        }
        const room = rooms.find((option) => option.id === output.roomId);
        confirmation.value = `Booked the ${room?.name ?? 'room'} from ${formatDate(output.checkIn)} to ${formatDate(output.checkOut)}. Confirmation sent to ${output.email}.`;
    },
    onInvalid() {
        // Mount the first step with an error before the form focuses its control.
        const first = wizard.find((step) => isStepInvalid(step.fields));
        if (first)
            current.value = first.value;
    },
});
function isStepInvalid(fields) {
    return fields.some((path) => form.isFieldInvalid(path));
}
const steps = computed(() => wizard.map((step) => ({
    ...step,
    completed: completed.value.has(step.value),
    invalid: isStepInvalid(step.fields),
})));
const indexOf = (value) => wizard.findIndex((step) => step.value === value);
const currentStep = computed(() => wizard[indexOf(current.value)] ?? wizard[0]);
const previousValue = computed(() => wizard[indexOf(current.value) - 1]?.value);
const nextValue = computed(() => wizard[indexOf(current.value) + 1]?.value);
function emailInput() {
    return (form.element.value?.querySelector('input[name="email"]') ?? null);
}
let request = 0;
/**
 * The one move function for the stepper, Next and Back. Moving forward checks
 * the step being left in one schema pass. `validateFields` waits for a check
 * that an edit started meanwhile, so only `valid` lets the move happen; a
 * `superseded` answer means a newer move or a reset took over. Focus stays on
 * the control the user pressed when the step is invalid.
 */
async function goTo(target) {
    const id = ++request;
    const from = wizard[indexOf(current.value)];
    if (from && indexOf(target) > indexOf(current.value)) {
        const { status } = await form.validateFields(from.fields);
        if (id !== request)
            return; // a newer move superseded this one
        if (status !== 'valid')
            return;
        completed.value = new Set(completed.value).add(from.value);
    }
    current.value = target;
    confirmation.value = '';
    await nextTick();
    heading.value?.focus();
}
function formatDate(date) {
    return date?.toString() ?? '—';
}
function selectedRoomName() {
    return rooms.find((room) => room.id === values.roomId)?.name ?? '—';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(form, {});
    __VLS_withDotValue(currentStep, {});
    __VLS_withDotValue(current, {});
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(previousValue, {});
    __VLS_withDotValue(nextValue, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['booking__summary']} */ ;
    /** @type {__VLS_StyleScopedClasses['booking__summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "booking" },
    });
    /** @type {__VLS_StyleScopedClasses['booking']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, steps: (__VLS_unwrap(steps, {})), modelValue: (current.value), 'aria-label': "Booking steps",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        steps: (__VLS_unwrap(steps, {})),
        modelValue: (current.value),
        'aria-label': "Booking steps",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (goTo),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ class: "booking__form" },
        ...(form.value.formProps.value),
    });
    /** @type {__VLS_StyleScopedClasses['booking__form']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        as: "section", 'aria-labelledby': "booking-step-heading",
    }));
    const __VLS_9 = __VLS_8({
        as: "section",
        'aria-labelledby': "booking-step-heading",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    {
        const { header: __VLS_13 } = __VLS_nonNull(__VLS_10.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "booking-step-heading",
            ref: "heading",
            ...{ class: "booking__heading" },
            tabindex: "-1",
        });
        /** @type {__VLS_StyleScopedClasses['booking__heading']} */ ;
        (currentStep.value.label);
        // @ts-ignore
        [steps, current, form, currentStep,];
    }
    if (current.value === 'dates') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            name: "checkIn", required: true,
        }));
        const __VLS_16 = __VLS_15({
            name: "checkIn",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        }));
        const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        // @ts-ignore
        [current,];
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
        GhostDatePicker;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            modelValue: (values.value.checkIn),
        }));
        const __VLS_28 = __VLS_27({
            modelValue: (values.value.checkIn),
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__date" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__date']} */ ;
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        }));
        const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        {
            const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_37));
            let __VLS_38;
            /** @ts-ignore @type { | typeof GhostDatePickerInput} */
            GhostDatePickerInput;
            // @ts-ignore
            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_40 = __VLS_39({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_39));
            // @ts-ignore
            [values,];
        }
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            'aria-label': "Choose check-in date",
        }));
        const __VLS_45 = __VLS_44({
            'aria-label': "Choose check-in date",
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        }));
        const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        // @ts-ignore
        [];
        let __VLS_53;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        }));
        const __VLS_55 = __VLS_54({}, ...__VLS_functionalComponentArgsRest(__VLS_54));
        // @ts-ignore
        [];
        let __VLS_58;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
            // @ts-ignore
            name: "checkOut", required: true,
        }));
        const __VLS_60 = __VLS_59({
            name: "checkOut",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_59));
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        let __VLS_64;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
        // @ts-ignore
        }));
        const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
        var __VLS_67;
        const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
        // @ts-ignore
        [];
        let __VLS_70;
        /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
        GhostDatePicker;
        // @ts-ignore
        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            modelValue: (values.value.checkOut),
        }));
        const __VLS_72 = __VLS_71({
            modelValue: (values.value.checkOut),
        }, ...__VLS_functionalComponentArgsRest(__VLS_71));
        var __VLS_73;
        const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__date" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__date']} */ ;
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
        // @ts-ignore
        }));
        const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
        var __VLS_79;
        {
            const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_81));
            let __VLS_82;
            /** @ts-ignore @type { | typeof GhostDatePickerInput} */
            GhostDatePickerInput;
            // @ts-ignore
            const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_84 = __VLS_83({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_83));
            // @ts-ignore
            [values,];
        }
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
        GhostDatePickerTrigger;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
            // @ts-ignore
            'aria-label': "Choose check-out date",
        }));
        const __VLS_89 = __VLS_88({
            'aria-label': "Choose check-out date",
        }, ...__VLS_functionalComponentArgsRest(__VLS_88));
        let __VLS_92;
        /** @ts-ignore @type { | typeof GhostDatePickerContent} */
        GhostDatePickerContent;
        // @ts-ignore
        const __VLS_93 = __VLS_asFunctionalComponent1(__VLS_92, new __VLS_92({
        // @ts-ignore
        }));
        const __VLS_94 = __VLS_93({}, ...__VLS_functionalComponentArgsRest(__VLS_93));
        // @ts-ignore
        [];
        let __VLS_97;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
        // @ts-ignore
        }));
        const __VLS_99 = __VLS_98({}, ...__VLS_functionalComponentArgsRest(__VLS_98));
        // @ts-ignore
        [];
    }
    else if (current.value === 'guests') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
        let __VLS_102;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
            // @ts-ignore
            name: "adults", required: true,
        }));
        const __VLS_104 = __VLS_103({
            name: "adults",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_103));
        var __VLS_105;
        const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
        let __VLS_108;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
        // @ts-ignore
        }));
        const __VLS_110 = __VLS_109({}, ...__VLS_functionalComponentArgsRest(__VLS_109));
        var __VLS_111;
        const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
        // @ts-ignore
        [current,];
        let __VLS_114;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
        // @ts-ignore
        }));
        const __VLS_116 = __VLS_115({}, ...__VLS_functionalComponentArgsRest(__VLS_115));
        var __VLS_117;
        {
            const { default: __VLS_119 } = __VLS_nonNull(__VLS_117.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_119));
            let __VLS_120;
            /** @ts-ignore @type { | typeof GhostNumberInput} */
            GhostNumberInput;
            // @ts-ignore
            const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
                // @ts-ignore
                ...(field), modelValue: (values.value.adults), min: (1), max: (4), name: "adults", block: true,
            }));
            const __VLS_122 = __VLS_121({
                ...(field),
                modelValue: (values.value.adults),
                min: (1),
                max: (4),
                name: "adults",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_121));
            // @ts-ignore
            [values,];
        }
        let __VLS_125;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_126 = __VLS_asFunctionalComponent1(__VLS_125, new __VLS_125({
        // @ts-ignore
        }));
        const __VLS_127 = __VLS_126({}, ...__VLS_functionalComponentArgsRest(__VLS_126));
        // @ts-ignore
        [];
        let __VLS_130;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
            // @ts-ignore
            name: "children",
        }));
        const __VLS_132 = __VLS_131({
            name: "children",
        }, ...__VLS_functionalComponentArgsRest(__VLS_131));
        var __VLS_133;
        const { default: __VLS_135 } = __VLS_nonNull(__VLS_133.slots);
        let __VLS_136;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_137 = __VLS_asFunctionalComponent1(__VLS_136, new __VLS_136({
        // @ts-ignore
        }));
        const __VLS_138 = __VLS_137({}, ...__VLS_functionalComponentArgsRest(__VLS_137));
        var __VLS_139;
        const { default: __VLS_141 } = __VLS_nonNull(__VLS_139.slots);
        // @ts-ignore
        [];
        let __VLS_142;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_143 = __VLS_asFunctionalComponent1(__VLS_142, new __VLS_142({
        // @ts-ignore
        }));
        const __VLS_144 = __VLS_143({}, ...__VLS_functionalComponentArgsRest(__VLS_143));
        var __VLS_145;
        {
            const { default: __VLS_147 } = __VLS_nonNull(__VLS_145.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_147));
            let __VLS_148;
            /** @ts-ignore @type { | typeof GhostNumberInput} */
            GhostNumberInput;
            // @ts-ignore
            const __VLS_149 = __VLS_asFunctionalComponent1(__VLS_148, new __VLS_148({
                // @ts-ignore
                ...(field), modelValue: (values.value.children), min: (0), max: (3), name: "children", block: true,
            }));
            const __VLS_150 = __VLS_149({
                ...(field),
                modelValue: (values.value.children),
                min: (0),
                max: (3),
                name: "children",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_149));
            // @ts-ignore
            [values,];
        }
        let __VLS_153;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_154 = __VLS_asFunctionalComponent1(__VLS_153, new __VLS_153({
        // @ts-ignore
        }));
        const __VLS_155 = __VLS_154({}, ...__VLS_functionalComponentArgsRest(__VLS_154));
        // @ts-ignore
        [];
    }
    else if (current.value === 'room') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
        let __VLS_158;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_159 = __VLS_asFunctionalComponent1(__VLS_158, new __VLS_158({
            // @ts-ignore
            name: "roomId", required: true,
        }));
        const __VLS_160 = __VLS_159({
            name: "roomId",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_159));
        var __VLS_161;
        const { default: __VLS_163 } = __VLS_nonNull(__VLS_161.slots);
        let __VLS_164;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_165 = __VLS_asFunctionalComponent1(__VLS_164, new __VLS_164({
            // @ts-ignore
            id: "booking-room-label",
        }));
        const __VLS_166 = __VLS_165({
            id: "booking-room-label",
        }, ...__VLS_functionalComponentArgsRest(__VLS_165));
        var __VLS_167;
        const { default: __VLS_169 } = __VLS_nonNull(__VLS_167.slots);
        // @ts-ignore
        [current,];
        let __VLS_170;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_171 = __VLS_asFunctionalComponent1(__VLS_170, new __VLS_170({
        // @ts-ignore
        }));
        const __VLS_172 = __VLS_171({}, ...__VLS_functionalComponentArgsRest(__VLS_171));
        var __VLS_173;
        {
            const { default: __VLS_175 } = __VLS_nonNull(__VLS_173.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_175));
            let __VLS_176;
            /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
            GhostRadioGroup;
            // @ts-ignore
            const __VLS_177 = __VLS_asFunctionalComponent1(__VLS_176, new __VLS_176({
                // @ts-ignore
                ...(field), modelValue: (values.value.roomId), 'aria-labelledby': "booking-room-label", name: "roomId",
            }));
            const __VLS_178 = __VLS_177({
                ...(field),
                modelValue: (values.value.roomId),
                'aria-labelledby': "booking-room-label",
                name: "roomId",
            }, ...__VLS_functionalComponentArgsRest(__VLS_177));
            var __VLS_179;
            const { default: __VLS_181 } = __VLS_nonNull(__VLS_179.slots);
            const __VLS_182 = __VLS_tryAsConstant((__VLS_unwrap(rooms, {})));
            for (const [room] of __VLS_vFor(__VLS_nonNull(__VLS_182))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                    key: (room.id),
                    ...{ class: "booking__room" },
                });
                /** @type {__VLS_StyleScopedClasses['booking__room']} */ ;
                let __VLS_183;
                /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
                GhostRadioGroupItem;
                // @ts-ignore
                const __VLS_184 = __VLS_asFunctionalComponent1(__VLS_183, new __VLS_183({
                    // @ts-ignore
                    value: (room.id),
                }));
                const __VLS_185 = __VLS_184({
                    value: (room.id),
                }, ...__VLS_functionalComponentArgsRest(__VLS_184));
                (room.name);
                (room.price);
                // @ts-ignore
                [values, rooms,];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_188;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_189 = __VLS_asFunctionalComponent1(__VLS_188, new __VLS_188({
        // @ts-ignore
        }));
        const __VLS_190 = __VLS_189({}, ...__VLS_functionalComponentArgsRest(__VLS_189));
        // @ts-ignore
        [];
    }
    else if (current.value === 'contact') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
        let __VLS_193;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_194 = __VLS_asFunctionalComponent1(__VLS_193, new __VLS_193({
            // @ts-ignore
            name: "name", required: true,
        }));
        const __VLS_195 = __VLS_194({
            name: "name",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_194));
        var __VLS_196;
        const { default: __VLS_198 } = __VLS_nonNull(__VLS_196.slots);
        let __VLS_199;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_200 = __VLS_asFunctionalComponent1(__VLS_199, new __VLS_199({
        // @ts-ignore
        }));
        const __VLS_201 = __VLS_200({}, ...__VLS_functionalComponentArgsRest(__VLS_200));
        var __VLS_202;
        const { default: __VLS_204 } = __VLS_nonNull(__VLS_202.slots);
        // @ts-ignore
        [current,];
        let __VLS_205;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
        // @ts-ignore
        }));
        const __VLS_207 = __VLS_206({}, ...__VLS_functionalComponentArgsRest(__VLS_206));
        var __VLS_208;
        {
            const { default: __VLS_210 } = __VLS_nonNull(__VLS_208.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_210));
            let __VLS_211;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
                // @ts-ignore
                ...(field), modelValue: (values.value.name), name: "name", autocomplete: "name", block: true,
            }));
            const __VLS_213 = __VLS_212({
                ...(field),
                modelValue: (values.value.name),
                name: "name",
                autocomplete: "name",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_212));
            // @ts-ignore
            [values,];
        }
        let __VLS_216;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_217 = __VLS_asFunctionalComponent1(__VLS_216, new __VLS_216({
        // @ts-ignore
        }));
        const __VLS_218 = __VLS_217({}, ...__VLS_functionalComponentArgsRest(__VLS_217));
        // @ts-ignore
        [];
        let __VLS_221;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_222 = __VLS_asFunctionalComponent1(__VLS_221, new __VLS_221({
            // @ts-ignore
            name: "email", required: true,
        }));
        const __VLS_223 = __VLS_222({
            name: "email",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_222));
        var __VLS_224;
        const { default: __VLS_226 } = __VLS_nonNull(__VLS_224.slots);
        let __VLS_227;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_228 = __VLS_asFunctionalComponent1(__VLS_227, new __VLS_227({
        // @ts-ignore
        }));
        const __VLS_229 = __VLS_228({}, ...__VLS_functionalComponentArgsRest(__VLS_228));
        var __VLS_230;
        const { default: __VLS_232 } = __VLS_nonNull(__VLS_230.slots);
        // @ts-ignore
        [];
        let __VLS_233;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_234 = __VLS_asFunctionalComponent1(__VLS_233, new __VLS_233({
        // @ts-ignore
        }));
        const __VLS_235 = __VLS_234({}, ...__VLS_functionalComponentArgsRest(__VLS_234));
        var __VLS_236;
        {
            const { default: __VLS_238 } = __VLS_nonNull(__VLS_236.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_238));
            let __VLS_239;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_240 = __VLS_asFunctionalComponent1(__VLS_239, new __VLS_239({
                // @ts-ignore
                ...(field), modelValue: (values.value.email), type: "email", name: "email", autocomplete: "email", block: true,
            }));
            const __VLS_241 = __VLS_240({
                ...(field),
                modelValue: (values.value.email),
                type: "email",
                name: "email",
                autocomplete: "email",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_240));
            // @ts-ignore
            [values,];
        }
        let __VLS_244;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_245 = __VLS_asFunctionalComponent1(__VLS_244, new __VLS_244({
        // @ts-ignore
        }));
        const __VLS_246 = __VLS_245({}, ...__VLS_functionalComponentArgsRest(__VLS_245));
        // @ts-ignore
        [];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__fields']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "booking__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__summary']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (formatDate(values.value.checkIn));
        (formatDate(values.value.checkOut));
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (values.value.adults);
        (values.value.children);
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (selectedRoomName());
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
        (values.value.name);
        (values.value.email);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "booking__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__hint']} */ ;
        (__VLS_unwrap(REGISTERED_EMAIL, {}));
    }
    {
        const { footer: __VLS_249 } = __VLS_nonNull(__VLS_10.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "booking__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['booking__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "booking__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['booking__status']} */ ;
        (__VLS_unwrap(confirmation, {}));
        if (previousValue.value) {
            let __VLS_250;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_251 = __VLS_asFunctionalComponent1(__VLS_250, new __VLS_250({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "ghost", tone: "neutral",
            }));
            const __VLS_252 = __VLS_251({
                ...{ 'onClick': {} },
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_251));
            let __VLS_255;
            const __VLS_256 = {
                /** @type {typeof __VLS_255.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(previousValue.value))
                        throw 0;
                    return (goTo(previousValue.value));
                    // @ts-ignore
                    [values, values, values, values, values, values, REGISTERED_EMAIL, confirmation, previousValue, previousValue,];
                },
            };
            void __VLS_256;
            var __VLS_253;
            var __VLS_254;
            const { default: __VLS_257 } = __VLS_nonNull(__VLS_253.slots);
            // @ts-ignore
            [];
        }
        if (nextValue.value) {
            let __VLS_258;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_259 = __VLS_asFunctionalComponent1(__VLS_258, new __VLS_258({
                // @ts-ignore
                ...{ 'onClick': {} },
            }));
            const __VLS_260 = __VLS_259({
                ...{ 'onClick': {} },
            }, ...__VLS_functionalComponentArgsRest(__VLS_259));
            let __VLS_263;
            const __VLS_264 = {
                /** @type {typeof __VLS_263.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(nextValue.value))
                        throw 0;
                    return (goTo(nextValue.value));
                    // @ts-ignore
                    [nextValue, nextValue,];
                },
            };
            void __VLS_264;
            var __VLS_261;
            var __VLS_262;
            const { default: __VLS_265 } = __VLS_nonNull(__VLS_261.slots);
            // @ts-ignore
            [];
        }
        else {
            let __VLS_266;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_267 = __VLS_asFunctionalComponent1(__VLS_266, new __VLS_266({
                // @ts-ignore
                type: "submit", loading: (form.value.isSubmitting.value),
            }));
            const __VLS_268 = __VLS_267({
                type: "submit",
                loading: (form.value.isSubmitting.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_267));
            var __VLS_269;
            const { default: __VLS_271 } = __VLS_nonNull(__VLS_269.slots);
            // @ts-ignore
            [form,];
        }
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
