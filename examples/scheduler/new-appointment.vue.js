import { computed, nextTick, ref, shallowReactive, shallowRef, useTemplateRef, } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostInput, GhostSegmentedControl, GhostSegmentedControlItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostTimePicker, GhostTimePickerContent, GhostTimePickerInput, GhostTimePickerTrigger, Time, } from '@ghostvue/themes';
import { GhostForm, GhostScheduler, parseZonedDateTime, } from '@ghostvue/vue';
import '@ghostvue/themes/recipes/scheduler.css';
/*
 * One repair stand in a bicycle workshop, on two days. `startCreate` lets
 * people draw a span on the empty timeline. The scheduler only reports the
 * span: this page opens its own form with it, shows it as `selectedInterval`
 * while the form is open, and adds the appointment on Save.
 *
 * Drawing needs a pointer. The New appointment button opens the same form
 * with the same fields, in both views, so nothing here depends on drawing.
 * An application that passes `startCreate` must have such a control.
 */
const zone = 'America/Chicago';
const at = (value) => parseZonedDateTime(`${value}[${zone}]`);
const days = [
    { value: '2027-06-08', label: 'Tuesday, June 8' },
    { value: '2027-06-09', label: 'Wednesday, June 9' },
];
const range = { start: at('2027-06-08T08:00'), end: at('2027-06-09T18:00') };
const closed = [
    {
        label: 'Workshop closed',
        start: at('2027-06-08T18:00'),
        end: at('2027-06-09T08:00'),
    },
];
const appointments = shallowRef([
    {
        id: 'tune-up',
        title: 'Tune-up',
        start: at('2027-06-08T09:00'),
        end: at('2027-06-08T10:30'),
        editable: true,
    },
    {
        id: 'wheel',
        title: 'Wheel build',
        start: at('2027-06-08T13:00'),
        end: at('2027-06-08T15:00'),
        editable: true,
    },
    {
        id: 'brakes',
        title: 'Brake service',
        start: at('2027-06-09T10:00'),
        end: at('2027-06-09T11:00'),
        editable: true,
    },
]);
const overlaps = (a, b) => a.start.compare(b.end) < 0 && b.start.compare(a.end) < 0;
/* Why the stand cannot be booked for this time; `undefined` when it can. */
function refusal(wanted, id) {
    const taken = appointments.value.find((other) => other.id !== id && overlaps(wanted, other));
    if (taken)
        return `The stand is taken by ${taken.title} at that time.`;
    const outside = wanted.start.compare(range.start) < 0 || wanted.end.compare(range.end) > 0;
    if (outside || closed.some((span) => overlaps(wanted, span))) {
        return 'The workshop is closed at that time.';
    }
    return undefined;
}
function requestReschedule(request) {
    const { start, end } = request.proposed;
    const message = refusal(request.proposed, request.eventId);
    if (message)
        return { status: 'rejected', message };
    appointments.value = appointments.value.map((appointment) => appointment.id === request.eventId
        ? { ...appointment, start, end }
        : appointment);
    return { status: 'accepted' };
}
const view = shallowRef('timeline');
const scheduler = useTemplateRef('scheduler');
// The form and the scheduler's editor teleport here, inside the theme scope.
const portalHost = useTemplateRef('portalHost');
const open = ref(false);
// Shallow, because `Time` has private fields.
const values = shallowReactive({
    title: '',
    day: days[0].value,
    time: null,
    minutes: '',
});
/* The form's times, or `undefined` without a start or a usable length. */
function intervalOf(form) {
    if (!form.time || !/^[1-9]\d{0,3}$/.test(form.minutes))
        return undefined;
    const start = at(`${form.day}T${form.time.toString()}`);
    return { start, end: start.add({ minutes: Number(form.minutes) }) };
}
const draft = computed(() => intervalOf(values));
// The time picker reports text it cannot read and blocks the submit itself.
const schema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(input) {
            const form = input;
            const title = form.title.trim();
            const interval = intervalOf(form);
            const issues = [];
            if (!title) {
                issues.push({
                    message: 'Enter what the appointment is for.',
                    path: ['title'],
                });
            }
            if (!form.time) {
                issues.push({ message: 'Enter a start time.', path: ['time'] });
            }
            else if (!interval) {
                issues.push({
                    message: 'Enter a whole number of minutes, such as 45.',
                    path: ['minutes'],
                });
            }
            else {
                // Checked on Save, so a time taken since the drawing is refused too.
                const message = refusal(interval);
                if (message)
                    issues.push({ message, path: ['time'] });
            }
            return interval && issues.length === 0
                ? { value: { title, ...interval } }
                : { issues };
        },
    },
};
const two = (value) => String(value).padStart(2, '0');
/* `startCreate`: the drawn span fills the form. */
function openForm({ start, end }) {
    values.title = '';
    values.day = `${String(start.year)}-${two(start.month)}-${two(start.day)}`;
    values.time = new Time(start.hour, start.minute);
    values.minutes = String(end.compare(start) / 60_000);
    open.value = true;
}
function openEmptyForm() {
    openForm({ start: at('2027-06-08T11:00'), end: at('2027-06-08T12:00') });
}
let created = 0;
/* Runs only when the schema passes. Until then the form keeps its text. */
async function save({ output, }) {
    created += 1;
    const id = `new-${String(created)}`;
    appointments.value = [
        ...appointments.value,
        { id, ...output, editable: true },
    ];
    open.value = false;
    await nextTick();
    // The event is in `events` now, so focus goes to it, not to the button.
    scheduler.value?.focusEvent(id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(portalHost, {});
    __VLS_withDotValue(values, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "new-appointment ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['new-appointment']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "new-appointment__toolbar" },
    });
    /** @type {__VLS_StyleScopedClasses['new-appointment__toolbar']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (openEmptyForm),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        modelValue: (__VLS_unwrap(view, {})), 'aria-label': "View", size: "sm",
    }));
    const __VLS_10 = __VLS_9({
        modelValue: (__VLS_unwrap(view, {})),
        'aria-label': "View",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        value: "timeline",
    }));
    const __VLS_16 = __VLS_15({
        value: "timeline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [view,];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
    GhostSegmentedControlItem;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        value: "agenda",
    }));
    const __VLS_22 = __VLS_21({
        value: "agenda",
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "new-appointment-heading",
        ...{ class: "new-appointment__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['new-appointment__heading']} */ ;
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostScheduler} */
    GhostScheduler;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        ref: "scheduler", 'aria-labelledby': "new-appointment-heading", events: (__VLS_unwrap(appointments, {})), timeZone: (__VLS_unwrap(zone, {})), range: (__VLS_unwrap(range, {})), view: (__VLS_unwrap(view, {})), shadedIntervals: (__VLS_unwrap(closed, {})), selectedInterval: (open.value ? __VLS_unwrap(draft, {}) : undefined), startCreate: (openForm), requestReschedule: (requestReschedule), portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_28 = __VLS_27({
        ref: "scheduler",
        'aria-labelledby': "new-appointment-heading",
        events: (__VLS_unwrap(appointments, {})),
        timeZone: (__VLS_unwrap(zone, {})),
        range: (__VLS_unwrap(range, {})),
        view: (__VLS_unwrap(view, {})),
        shadedIntervals: (__VLS_unwrap(closed, {})),
        selectedInterval: (open.value ? __VLS_unwrap(draft, {}) : undefined),
        startCreate: (openForm),
        requestReschedule: (requestReschedule),
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        open: (open.value),
    }));
    const __VLS_33 = __VLS_32({
        open: (open.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_39 = __VLS_38({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_44 = __VLS_43({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    let __VLS_48;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
    // @ts-ignore
    }));
    const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
    var __VLS_51;
    const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
    // @ts-ignore
    [view, appointments, zone, range, closed, open, open, draft, portalHost, portalHost, portalHost,];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
    // @ts-ignore
    }));
    const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [];
    let __VLS_60;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ class: "new-appointment__form" }, schema: (__VLS_unwrap(schema, {})), values: (values.value),
    }));
    const __VLS_62 = __VLS_61({
        ...{ 'onSubmit': {} },
        ...{ class: "new-appointment__form" },
        schema: (__VLS_unwrap(schema, {})),
        values: (values.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_61));
    let __VLS_65;
    const __VLS_66 = {
        /** @type {typeof __VLS_65.submit} */
        onSubmit: (save),
    };
    void __VLS_66;
    /** @type {__VLS_StyleScopedClasses['new-appointment__form']} */ ;
    var __VLS_63;
    var __VLS_64;
    const { default: __VLS_67 } = __VLS_nonNull(__VLS_63.slots);
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
        // @ts-ignore
        name: "title",
    }));
    const __VLS_70 = __VLS_69({
        name: "title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_69));
    var __VLS_71;
    const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
    let __VLS_74;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        required: true,
    }));
    const __VLS_76 = __VLS_75({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_75));
    var __VLS_77;
    const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
    // @ts-ignore
    [schema, values,];
    let __VLS_80;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
    // @ts-ignore
    }));
    const __VLS_82 = __VLS_81({}, ...__VLS_functionalComponentArgsRest(__VLS_81));
    var __VLS_83;
    {
        const { default: __VLS_85 } = __VLS_nonNull(__VLS_83.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_85));
        let __VLS_86;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
            // @ts-ignore
            ...(field), modelValue: (values.value.title), block: true,
        }));
        const __VLS_88 = __VLS_87({
            ...(field),
            modelValue: (values.value.title),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_87));
        // @ts-ignore
        [values,];
    }
    let __VLS_91;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
    // @ts-ignore
    }));
    const __VLS_93 = __VLS_92({}, ...__VLS_functionalComponentArgsRest(__VLS_92));
    // @ts-ignore
    [];
    let __VLS_96;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
        // @ts-ignore
        name: "day",
    }));
    const __VLS_98 = __VLS_97({
        name: "day",
    }, ...__VLS_functionalComponentArgsRest(__VLS_97));
    var __VLS_99;
    const { default: __VLS_101 } = __VLS_nonNull(__VLS_99.slots);
    let __VLS_102;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
    // @ts-ignore
    }));
    const __VLS_104 = __VLS_103({}, ...__VLS_functionalComponentArgsRest(__VLS_103));
    var __VLS_105;
    const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
    // @ts-ignore
    [];
    let __VLS_108;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
        // @ts-ignore
        modelValue: (values.value.day),
    }));
    const __VLS_110 = __VLS_109({
        modelValue: (values.value.day),
    }, ...__VLS_functionalComponentArgsRest(__VLS_109));
    var __VLS_111;
    const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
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
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_122 = __VLS_121({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_121));
        var __VLS_123;
        const { default: __VLS_125 } = __VLS_nonNull(__VLS_123.slots);
        let __VLS_126;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
        // @ts-ignore
        }));
        const __VLS_128 = __VLS_127({}, ...__VLS_functionalComponentArgsRest(__VLS_127));
        // @ts-ignore
        [values,];
        // @ts-ignore
        [];
    }
    let __VLS_131;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
        // @ts-ignore
        portalTo: (portalHost.value ?? 'body'),
    }));
    const __VLS_133 = __VLS_132({
        portalTo: (portalHost.value ?? 'body'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_132));
    var __VLS_134;
    const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
    const __VLS_137 = __VLS_tryAsConstant((__VLS_unwrap(days, {})));
    for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_137))) {
        let __VLS_138;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_139 = __VLS_asFunctionalComponent1(__VLS_138, new __VLS_138({
            // @ts-ignore
            key: (day.value), value: (day.value),
        }));
        const __VLS_140 = __VLS_139({
            key: (day.value),
            value: (day.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_139));
        var __VLS_141;
        const { default: __VLS_143 } = __VLS_nonNull(__VLS_141.slots);
        (day.label);
        // @ts-ignore
        [portalHost, days,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "new-appointment__times" },
    });
    /** @type {__VLS_StyleScopedClasses['new-appointment__times']} */ ;
    let __VLS_144;
    /** @ts-ignore @type { | typeof GhostTimePicker | typeof GhostTimePicker} */
    GhostTimePicker;
    // @ts-ignore
    const __VLS_145 = __VLS_asFunctionalComponent1(__VLS_144, new __VLS_144({
        // @ts-ignore
        modelValue: (values.value.time), name: "time",
    }));
    const __VLS_146 = __VLS_145({
        modelValue: (values.value.time),
        name: "time",
    }, ...__VLS_functionalComponentArgsRest(__VLS_145));
    var __VLS_147;
    const { default: __VLS_149 } = __VLS_nonNull(__VLS_147.slots);
    let __VLS_150;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_151 = __VLS_asFunctionalComponent1(__VLS_150, new __VLS_150({
        // @ts-ignore
        name: "time",
    }));
    const __VLS_152 = __VLS_151({
        name: "time",
    }, ...__VLS_functionalComponentArgsRest(__VLS_151));
    var __VLS_153;
    const { default: __VLS_155 } = __VLS_nonNull(__VLS_153.slots);
    let __VLS_156;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
        // @ts-ignore
        required: true,
    }));
    const __VLS_158 = __VLS_157({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_157));
    var __VLS_159;
    const { default: __VLS_161 } = __VLS_nonNull(__VLS_159.slots);
    // @ts-ignore
    [values,];
    let __VLS_162;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
    // @ts-ignore
    }));
    const __VLS_164 = __VLS_163({}, ...__VLS_functionalComponentArgsRest(__VLS_163));
    var __VLS_165;
    {
        const { default: __VLS_167 } = __VLS_nonNull(__VLS_165.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_167));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "new-appointment__time" },
        });
        /** @type {__VLS_StyleScopedClasses['new-appointment__time']} */ ;
        let __VLS_168;
        /** @ts-ignore @type { | typeof GhostTimePickerInput} */
        GhostTimePickerInput;
        // @ts-ignore
        const __VLS_169 = __VLS_asFunctionalComponent1(__VLS_168, new __VLS_168({
            // @ts-ignore
            ...(field), block: true,
        }));
        const __VLS_170 = __VLS_169({
            ...(field),
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_169));
        let __VLS_173;
        /** @ts-ignore @type { | typeof GhostTimePickerTrigger} */
        GhostTimePickerTrigger;
        // @ts-ignore
        const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
            // @ts-ignore
            'aria-label': "Show start times",
        }));
        const __VLS_175 = __VLS_174({
            'aria-label': "Show start times",
        }, ...__VLS_functionalComponentArgsRest(__VLS_174));
        let __VLS_178;
        /** @ts-ignore @type { | typeof GhostTimePickerContent} */
        GhostTimePickerContent;
        // @ts-ignore
        const __VLS_179 = __VLS_asFunctionalComponent1(__VLS_178, new __VLS_178({
            // @ts-ignore
            portalTo: (portalHost.value ?? 'body'),
        }));
        const __VLS_180 = __VLS_179({
            portalTo: (portalHost.value ?? 'body'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_179));
        // @ts-ignore
        [portalHost,];
    }
    let __VLS_183;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_184 = __VLS_asFunctionalComponent1(__VLS_183, new __VLS_183({
    // @ts-ignore
    }));
    const __VLS_185 = __VLS_184({}, ...__VLS_functionalComponentArgsRest(__VLS_184));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_188;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_189 = __VLS_asFunctionalComponent1(__VLS_188, new __VLS_188({
        // @ts-ignore
        name: "minutes",
    }));
    const __VLS_190 = __VLS_189({
        name: "minutes",
    }, ...__VLS_functionalComponentArgsRest(__VLS_189));
    var __VLS_191;
    const { default: __VLS_193 } = __VLS_nonNull(__VLS_191.slots);
    let __VLS_194;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_195 = __VLS_asFunctionalComponent1(__VLS_194, new __VLS_194({
        // @ts-ignore
        required: true,
    }));
    const __VLS_196 = __VLS_195({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_195));
    var __VLS_197;
    const { default: __VLS_199 } = __VLS_nonNull(__VLS_197.slots);
    // @ts-ignore
    [];
    let __VLS_200;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_201 = __VLS_asFunctionalComponent1(__VLS_200, new __VLS_200({
    // @ts-ignore
    }));
    const __VLS_202 = __VLS_201({}, ...__VLS_functionalComponentArgsRest(__VLS_201));
    var __VLS_203;
    {
        const { default: __VLS_205 } = __VLS_nonNull(__VLS_203.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_205));
        let __VLS_206;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_207 = __VLS_asFunctionalComponent1(__VLS_206, new __VLS_206({
            // @ts-ignore
            ...(field), modelValue: (values.value.minutes), inputmode: "numeric", block: true,
        }));
        const __VLS_208 = __VLS_207({
            ...(field),
            modelValue: (values.value.minutes),
            inputmode: "numeric",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_207));
        // @ts-ignore
        [values,];
    }
    let __VLS_211;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
    // @ts-ignore
    }));
    const __VLS_213 = __VLS_212({}, ...__VLS_functionalComponentArgsRest(__VLS_212));
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "new-appointment__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['new-appointment__actions']} */ ;
    let __VLS_216;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_217 = __VLS_asFunctionalComponent1(__VLS_216, new __VLS_216({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), tone: "neutral", variant: "outline",
    }));
    const __VLS_218 = __VLS_217({
        as: (__VLS_unwrap(GhostButton, {})),
        tone: "neutral",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_217));
    var __VLS_219;
    const { default: __VLS_221 } = __VLS_nonNull(__VLS_219.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_222;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_223 = __VLS_asFunctionalComponent1(__VLS_222, new __VLS_222({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_224 = __VLS_223({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_223));
    var __VLS_225;
    const { default: __VLS_227 } = __VLS_nonNull(__VLS_225.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ref: "portalHost",
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
