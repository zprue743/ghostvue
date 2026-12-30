import { computed, ref } from 'vue';
import { GhostButton, GhostProgress } from '@ghostvue/themes';
const steps = [
    'Installing packages',
    'Building images',
    'Running checks',
    'Publishing',
];
const finishedSteps = ref(2);
const isPaused = ref(false);
const isDone = computed(() => finishedSteps.value === steps.length);
const isRunning = computed(() => !isPaused.value && !isDone.value);
// Movement alone says nothing to a screen reader, or to anyone who asks what is
// taking so long, so the current step is always in the text as well.
const statusText = computed(() => {
    if (isDone.value)
        return 'Release published';
    const step = steps[finishedSteps.value] ?? '';
    return isPaused.value ? `Paused: ${step}` : `${step}…`;
});
const valueText = computed(() => `${String(finishedSteps.value)} of ${String(steps.length)} steps done. ${statusText.value}`);
// Stands in for the server reporting that a step ended.
function finishStep() {
    finishedSteps.value = isDone.value ? 0 : finishedSteps.value + 1;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(steps, {});
    __VLS_withDotValue(isPaused, {});
    __VLS_withDotValue(isDone, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['release-run__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "release-run" },
        'aria-labelledby': "release-run-title",
    });
    /** @type {__VLS_StyleScopedClasses['release-run']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "release-run-title",
        ...{ class: "release-run__title" },
    });
    /** @type {__VLS_StyleScopedClasses['release-run__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "release-run__job" },
    });
    /** @type {__VLS_StyleScopedClasses['release-run__job']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "release-run__row" },
    });
    /** @type {__VLS_StyleScopedClasses['release-run__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        role: "status",
    });
    (__VLS_unwrap(statusText, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "release-run__count" },
    });
    /** @type {__VLS_StyleScopedClasses['release-run__count']} */ ;
    (__VLS_unwrap(finishedSteps, {}));
    (steps.value.length);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostProgress} */
    GhostProgress;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-labelledby': "release-run-title", active: (__VLS_unwrap(isRunning, {})), value: (__VLS_unwrap(finishedSteps, {})), max: (steps.value.length), valueText: (__VLS_unwrap(valueText, {})),
    }));
    const __VLS_2 = __VLS_1({
        'aria-labelledby': "release-run-title",
        active: (__VLS_unwrap(isRunning, {})),
        value: (__VLS_unwrap(finishedSteps, {})),
        max: (steps.value.length),
        valueText: (__VLS_unwrap(valueText, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "release-run__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['release-run__actions']} */ ;
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", disabled: (isDone.value),
    }));
    const __VLS_7 = __VLS_6({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
        disabled: (isDone.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    let __VLS_10;
    const __VLS_11 = {
        /** @type {typeof __VLS_10.click} */
        onClick: (...[$event]) => {
            void $event;
            return (isPaused.value = !isPaused.value);
            // @ts-ignore
            [statusText, finishedSteps, finishedSteps, steps, steps, isRunning, valueText, isDone, isPaused, isPaused,];
        },
    };
    void __VLS_11;
    var __VLS_8;
    var __VLS_9;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_8.slots);
    (isPaused.value ? 'Resume' : 'Pause');
    // @ts-ignore
    [isPaused,];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", disabled: (isPaused.value),
    }));
    const __VLS_15 = __VLS_14({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
        disabled: (isPaused.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    const __VLS_19 = {
        /** @type {typeof __VLS_18.click} */
        onClick: (finishStep),
    };
    void __VLS_19;
    var __VLS_16;
    var __VLS_17;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
    (isDone.value ? 'Run again' : 'Finish step');
    // @ts-ignore
    [isDone, isPaused,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
