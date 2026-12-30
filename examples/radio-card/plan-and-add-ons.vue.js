import { computed, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCheckboxCard, GhostCheckboxGroup, GhostRadioCard, GhostRadioGroup, } from '@ghostvue/themes';
const plans = [
    { id: 'solo', name: 'Solo', detail: '1 seat · $12 a month', price: 12 },
    {
        id: 'team',
        name: 'Team',
        detail: 'Up to 10 seats · $40 a month',
        price: 40,
    },
    {
        id: 'studio',
        name: 'Studio',
        detail: 'Up to 50 seats · $90 a month',
        price: 90,
    },
];
const addOns = [
    {
        id: 'storage',
        name: 'Extra storage',
        detail: '500 GB · $8 a month',
        price: 8,
    },
    {
        id: 'support',
        name: 'Priority support',
        detail: 'Replies in 2 hours · $15 a month',
        price: 15,
    },
    {
        id: 'sso',
        name: 'Single sign-on',
        detail: 'Not available yet',
        price: 0,
        unavailable: true,
    },
];
// No plan is preselected, so the form can be submitted empty and turn invalid.
const plan = ref();
const selectedAddOns = ref([]);
const planMissing = ref(false);
const planCards = useTemplateRef('planCards');
const summary = computed(() => {
    const chosen = plans.find((option) => option.id === plan.value);
    if (!chosen)
        return 'No plan chosen yet';
    const extras = addOns.filter((option) => selectedAddOns.value.includes(option.id));
    const total = extras.reduce((sum, option) => sum + option.price, chosen.price);
    return `${[chosen, ...extras].map((option) => option.name).join(' + ')}: $${String(total)} a month`;
});
function choosePlan() {
    planMissing.value = false;
}
function submit() {
    planMissing.value = plan.value === undefined;
    // Send people to the first card of the group that needs an answer.
    if (planMissing.value)
        planCards.value?.[0]?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(planMissing, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['plan']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (submit) },
        ...{ class: "plan" },
    });
    /** @type {__VLS_StyleScopedClasses['plan']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(plan, {})), name: "plan", invalid: (planMissing.value), 'aria-describedby': (planMissing.value ? 'plan-error' : undefined), ...{ class: "plan__cards" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(plan, {})),
        name: "plan",
        invalid: (planMissing.value),
        'aria-describedby': (planMissing.value ? 'plan-error' : undefined),
        ...{ class: "plan__cards" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (choosePlan),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['plan__cards']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "plan__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['plan__legend']} */ ;
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(plans, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostRadioCard | typeof GhostRadioCard} */
        GhostRadioCard;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            key: (option.id), ref: "planCards", value: (option.id),
        }));
        const __VLS_11 = __VLS_10({
            key: (option.id),
            ref: "planCards",
            value: (option.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        (option.name);
        {
            const { description: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            (option.detail);
            // @ts-ignore
            [plan, planMissing, planMissing, plans,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    if (planMissing.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: "plan-error",
            ...{ class: "plan__error" },
        });
        /** @type {__VLS_StyleScopedClasses['plan__error']} */ ;
    }
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selectedAddOns, {})), name: "add-ons", ...{ class: "plan__cards" },
    }));
    const __VLS_18 = __VLS_17({
        modelValue: (__VLS_unwrap(selectedAddOns, {})),
        name: "add-ons",
        ...{ class: "plan__cards" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['plan__cards']} */ ;
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "plan__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['plan__legend']} */ ;
    const __VLS_22 = __VLS_tryAsConstant((__VLS_unwrap(addOns, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
        let __VLS_23;
        /** @ts-ignore @type { | typeof GhostCheckboxCard | typeof GhostCheckboxCard} */
        GhostCheckboxCard;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
            // @ts-ignore
            key: (option.id), value: (option.id), disabled: (Boolean(option.unavailable)),
        }));
        const __VLS_25 = __VLS_24({
            key: (option.id),
            value: (option.id),
            disabled: (Boolean(option.unavailable)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        var __VLS_26;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
        (option.name);
        {
            const { description: __VLS_29 } = __VLS_nonNull(__VLS_26.slots);
            (option.detail);
            // @ts-ignore
            [planMissing, selectedAddOns, addOns,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "plan__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['plan__footer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "plan__summary" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['plan__summary']} */ ;
    (__VLS_unwrap(summary, {}));
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_32 = __VLS_31({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [summary,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
