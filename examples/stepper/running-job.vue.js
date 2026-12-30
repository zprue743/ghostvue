import { computed, ref } from 'vue';
import { GhostButton, GhostSpinner, GhostStepper } from '@ghostvue/themes';
const job = [
    { value: 'install', label: 'Install packages' },
    { value: 'build', label: 'Build app' },
    { value: 'test', label: 'Run tests' },
    { value: 'publish', label: 'Publish' },
];
// How many steps the job has reported as finished.
const finished = ref(2);
const done = computed(() => finished.value === job.length);
const steps = computed(() => job.map((step, index) => ({
    ...step,
    completed: index < finished.value,
    // The spinner is hidden from assistive technology, so say it in text too.
    ...(index === finished.value && { description: 'Running now' }),
})));
// `null` once the job is done: no step is current any more.
const current = computed(() => job[finished.value]?.value ?? null);
const status = computed(() => done.value
    ? `All ${String(job.length)} steps finished`
    : `Step ${String(finished.value + 1)} of ${String(job.length)} is running`);
// Stand-in for the job reporting back, so each phase can be inspected.
function nextStep() {
    finished.value = done.value ? 0 : finished.value + 1;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(done, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['job__title']} */ ;
    /** @type {__VLS_StyleScopedClasses['job__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['job']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "job" },
        'aria-labelledby': "job-title",
    });
    /** @type {__VLS_StyleScopedClasses['job']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "job__header" },
    });
    /** @type {__VLS_StyleScopedClasses['job__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "job-title",
        ...{ class: "job__title" },
    });
    /** @type {__VLS_StyleScopedClasses['job__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "job__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['job__status']} */ ;
    (__VLS_unwrap(status, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (nextStep),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (done.value ? 'Run again' : 'Finish step');
    // @ts-ignore
    [status, done,];
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostStepper | typeof GhostStepper} */
    GhostStepper;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        steps: (__VLS_unwrap(steps, {})), modelValue: (__VLS_unwrap(current, {})), navigation: "none", orientation: "vertical", 'aria-label': "Publish steps",
    }));
    const __VLS_10 = __VLS_9({
        steps: (__VLS_unwrap(steps, {})),
        modelValue: (__VLS_unwrap(current, {})),
        navigation: "none",
        orientation: "vertical",
        'aria-label': "Publish steps",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    {
        const { indicator: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
        const [{ completed, current: running, position }] = __VLS_vSlot(__VLS_nonNull(__VLS_14));
        if (completed) {
        }
        else if (running) {
            let __VLS_15;
            /** @ts-ignore @type { | typeof GhostSpinner} */
            GhostSpinner;
            // @ts-ignore
            const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
                // @ts-ignore
                ...{ class: "job__spinner" },
            }));
            const __VLS_17 = __VLS_16({
                ...{ class: "job__spinner" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_16));
            /** @type {__VLS_StyleScopedClasses['job__spinner']} */ ;
        }
        else {
            (position);
        }
        // @ts-ignore
        [steps, current,];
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
