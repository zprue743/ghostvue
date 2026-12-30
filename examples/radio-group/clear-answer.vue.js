import { ref } from 'vue';
import { GhostButton, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
const answers = [
    { value: 'yes', label: 'Yes' },
    { value: 'partly', label: 'Partly' },
    { value: 'no', label: 'No' },
];
const answer = ref('partly');
const status = ref('');
function clearAnswer() {
    // `undefined` means that nothing is chosen.
    answer.value = undefined;
    status.value = 'Answer cleared.';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(status, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['question']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "question" },
    });
    /** @type {__VLS_StyleScopedClasses['question']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(answer, {})), name: "setup-guide", 'aria-labelledby': "setup-guide-question",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(answer, {})),
        name: "setup-guide",
        'aria-labelledby': "setup-guide-question",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (...[$event]) => {
            void $event;
            return (status.value = '');
            // @ts-ignore
            [answer, status,];
        },
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "setup-guide-question",
        ...{ class: "question__title" },
    });
    /** @type {__VLS_StyleScopedClasses['question__title']} */ ;
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(answers, {})));
    for (const [{ value, label }] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (value),
        });
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            value: value,
        }));
        const __VLS_11 = __VLS_10({
            value: value,
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        (label);
        // @ts-ignore
        [answers,];
    }
    // @ts-ignore
    [];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "question__clear" }, variant: "outline", tone: "neutral",
    }));
    const __VLS_16 = __VLS_15({
        ...{ 'onClick': {} },
        ...{ class: "question__clear" },
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    const __VLS_20 = {
        /** @type {typeof __VLS_19.click} */
        onClick: (clearAnswer),
    };
    void __VLS_20;
    /** @type {__VLS_StyleScopedClasses['question__clear']} */ ;
    var __VLS_17;
    var __VLS_18;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "question__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['question__status']} */ ;
    (status.value);
    // @ts-ignore
    [status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
