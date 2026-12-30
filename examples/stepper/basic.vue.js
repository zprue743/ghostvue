import { computed, ref } from 'vue';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostStepper, } from '@ghostvue/themes';
const setup = [
    { value: 'account', label: 'Account' },
    { value: 'workspace', label: 'Workspace' },
    { value: 'invite', label: 'Invite team' },
];
const current = ref('account');
const completed = ref(new Set());
const notNeeded = ref([]);
const finished = ref(false);
// Every step states `disabled`, also the ones that never use it, so that
// `neighbour` can read it from any of them.
const steps = computed(() => setup.map((step) => ({
    ...step,
    disabled: notNeeded.value.includes(step.value),
    completed: completed.value.has(step.value),
})));
const indexOf = (value) => setup.findIndex((step) => step.value === value);
/** The nearest step in a direction that is not disabled, or `undefined`. */
function neighbour(direction) {
    const list = steps.value;
    let index = list.findIndex((step) => step.value === current.value);
    if (index < 0)
        return undefined;
    do
        index += direction;
    while (list[index]?.disabled);
    return list[index]?.value;
}
const nextStep = computed(() => neighbour(1));
const previousStep = computed(() => neighbour(-1));
function complete() {
    completed.value = new Set(completed.value).add(current.value);
}
/** The stepper, Next and Back all move through this one function. */
function goTo(target) {
    if (indexOf(target) > indexOf(current.value))
        complete();
    finished.value = false;
    current.value = target;
}
function next() {
    if (nextStep.value) {
        goTo(nextStep.value);
        return;
    }
    complete();
    finished.value = true;
}
function back() {
    if (previousStep.value)
        goTo(previousStep.value);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(finished, {});
    __VLS_withDotValue(steps, {});
    __VLS_withDotValue(previousStep, {});
    __VLS_withDotValue(nextStep, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "setup" },
    });
    /** @type {__VLS_StyleScopedClasses['setup']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, steps: (steps.value), modelValue: (__VLS_unwrap(current, {})), 'aria-label': "Setup steps",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        steps: (steps.value),
        modelValue: (__VLS_unwrap(current, {})),
        'aria-label': "Setup steps",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (goTo),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "setup__panel" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['setup__panel']} */ ;
    (finished.value ? 'Setup finished.' : steps.value[__VLS_unwrap(indexOf, {})(__VLS_unwrap(current, {}))]?.label);
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
    GhostCheckboxGroup;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(notNeeded, {})),
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(notNeeded, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "setup__option" },
    });
    /** @type {__VLS_StyleScopedClasses['setup__option']} */ ;
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        value: "account",
    }));
    const __VLS_15 = __VLS_14({
        value: "account",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "setup__option" },
    });
    /** @type {__VLS_StyleScopedClasses['setup__option']} */ ;
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        value: "workspace",
    }));
    const __VLS_20 = __VLS_19({
        value: "workspace",
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "setup__option" },
    });
    /** @type {__VLS_StyleScopedClasses['setup__option']} */ ;
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        value: "invite",
    }));
    const __VLS_25 = __VLS_24({
        value: "invite",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    // @ts-ignore
    [steps, steps, current, current, finished, indexOf, notNeeded,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "setup__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['setup__actions']} */ ;
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", 'aria-disabled': (previousStep.value ? undefined : 'true'),
    }));
    const __VLS_30 = __VLS_29({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "neutral",
        'aria-disabled': (previousStep.value ? undefined : 'true'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    let __VLS_33;
    const __VLS_34 = {
        /** @type {typeof __VLS_33.click} */
        onClick: (back),
    };
    void __VLS_34;
    var __VLS_31;
    var __VLS_32;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_31.slots);
    // @ts-ignore
    [previousStep,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        ...{ 'onClick': {} },
    }));
    const __VLS_38 = __VLS_37({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    let __VLS_41;
    const __VLS_42 = {
        /** @type {typeof __VLS_41.click} */
        onClick: (next),
    };
    void __VLS_42;
    var __VLS_39;
    var __VLS_40;
    const { default: __VLS_43 } = __VLS_nonNull(__VLS_39.slots);
    (nextStep.value ? 'Next' : 'Finish');
    // @ts-ignore
    [nextStep,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
