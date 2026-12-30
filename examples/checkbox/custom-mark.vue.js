import { computed, reactive } from 'vue';
import { GhostCheckbox } from '@ghostvue/vue';
const steps = reactive([
    { id: 'brief', label: 'Write the brief', done: true, locked: false },
    { id: 'draft', label: 'Review the draft', done: false, locked: false },
    { id: 'budget', label: 'Approve the budget', done: true, locked: true },
]);
const openSteps = computed(() => steps.filter((step) => !step.locked));
const allDone = computed(() => openSteps.value.every((step) => step.done));
const someDone = computed(() => openSteps.value.some((step) => step.done) && !allDone.value);
function setAll(done) {
    for (const step of openSteps.value)
        step.done = done;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "steps" },
    });
    /** @type {__VLS_StyleScopedClasses['steps']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCheckbox} */
    GhostCheckbox;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, ...{ class: "round-check" }, modelValue: (__VLS_unwrap(allDone, {})), indeterminate: (__VLS_unwrap(someDone, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        ...{ class: "round-check" },
        modelValue: (__VLS_unwrap(allDone, {})),
        indeterminate: (__VLS_unwrap(someDone, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (setAll),
    };
    void __VLS_6;
    /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
    var __VLS_3;
    var __VLS_4;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(steps, {})));
    for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (step.id),
        });
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            modelValue: (step.done), ...{ class: "round-check" }, disabled: (step.locked),
        }));
        const __VLS_10 = __VLS_9({
            modelValue: (step.done),
            ...{ class: "round-check" },
            disabled: (step.locked),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        /** @type {__VLS_StyleScopedClasses['round-check']} */ ;
        (step.label);
        // @ts-ignore
        [allDone, someDone, steps,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
