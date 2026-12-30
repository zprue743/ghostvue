import { onBeforeUnmount, ref } from 'vue';
import { GhostButton, GhostReasoning, } from '@ghostvue/themes';
/** Written for the reader, not a model's raw output. */
const SUMMARIES = [
    'Read the export log for Northwind ops',
    'Compared it with the last successful run on Sunday',
    'Found that the storage key was rotated on Monday',
];
const ANSWER = 'The nightly export stopped because the storage key was rotated on Monday. Reconnect the storage bucket with the new key.';
const status = ref('complete');
const steps = ref([]);
const answer = ref('');
/** A new question is a new instance, so an earlier choice does not apply. */
const run = ref(0);
let timer;
function ask() {
    clearTimeout(timer);
    run.value += 1;
    status.value = 'streaming';
    steps.value = [];
    answer.value = '';
    next(0);
}
function next(index) {
    timer = setTimeout(() => {
        const text = SUMMARIES[index];
        if (text !== undefined) {
            steps.value.push({ id: index, text });
            next(index + 1);
            return;
        }
        status.value = 'complete';
        answer.value = ANSWER;
    }, 900);
}
onBeforeUnmount(() => {
    clearTimeout(timer);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(run, {});
    __VLS_withDotValue(steps, {});
    __VLS_withDotValue(answer, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['reasoning-demo__steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['reasoning-demo__answer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reasoning-demo" },
    });
    /** @type {__VLS_StyleScopedClasses['reasoning-demo']} */ ;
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
        onClick: (ask),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (run.value ? 'Ask again' : 'Ask why the export failed');
    // @ts-ignore
    [run,];
    if (run.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "reasoning-demo__reply" },
        });
        /** @type {__VLS_StyleScopedClasses['reasoning-demo__reply']} */ ;
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostReasoning | typeof GhostReasoning} */
        GhostReasoning;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            key: (run.value), status: (__VLS_unwrap(status, {})),
        }));
        const __VLS_10 = __VLS_9({
            key: (run.value),
            status: (__VLS_unwrap(status, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        if (steps.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "reasoning-demo__steps" },
            });
            /** @type {__VLS_StyleScopedClasses['reasoning-demo__steps']} */ ;
            const __VLS_14 = __VLS_tryAsConstant((steps.value));
            for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (step.id),
                });
                (step.text);
                // @ts-ignore
                [run, run, status, steps, steps,];
            }
        }
        // @ts-ignore
        [];
        if (answer.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "reasoning-demo__answer" },
            });
            /** @type {__VLS_StyleScopedClasses['reasoning-demo__answer']} */ ;
            (answer.value);
        }
    }
    // @ts-ignore
    [answer, answer,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
