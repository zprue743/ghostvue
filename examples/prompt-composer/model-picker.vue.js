import { computed, onBeforeUnmount, ref, useId } from 'vue';
import { GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerStop, GhostPromptComposerSubmit, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const LIMIT = 40;
const models = [
    { value: 'quick', label: 'Quick' },
    { value: 'careful', label: 'Careful' },
];
const countId = useId();
const draft = ref('');
const model = ref();
const replying = ref(false);
const sent = ref('');
/** A stand-in: a real count comes from the tokenizer of your model. */
const tokens = computed(() => Math.ceil(draft.value.length / 4));
const tooLong = computed(() => tokens.value > LIMIT);
const count = computed(() => {
    const text = `${String(tokens.value)} of ${String(LIMIT)} tokens.`;
    return tooLong.value ? `${text} Shorten the prompt to send it.` : text;
});
let timer;
function send({ text }) {
    sent.value = `Sent to ${model.value ?? ''}: ${text.trim()}`;
    replying.value = true;
    timer = setTimeout(stop, 4000);
}
function stop() {
    clearTimeout(timer);
    replying.value = false;
}
onBeforeUnmount(stop);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-model" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-model']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSend': {} }, ...{ 'onStop': {} }, modelValue: (__VLS_unwrap(draft, {})), busy: (__VLS_unwrap(replying, {})), submitDisabled: (__VLS_unwrap(tooLong, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSend': {} },
        ...{ 'onStop': {} },
        modelValue: (__VLS_unwrap(draft, {})),
        busy: (__VLS_unwrap(replying, {})),
        submitDisabled: (__VLS_unwrap(tooLong, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.send} */
        onSend: (send),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.stop} */
        onStop: (stop),
    };
    void __VLS_7;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostPromptComposerInput} */
    GhostPromptComposerInput;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        'aria-label': "Message", placeholder: "Write a prompt", enterkeyhint: "send",
    }));
    const __VLS_11 = __VLS_10({
        'aria-label': "Message",
        placeholder: "Write a prompt",
        enterkeyhint: "send",
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-model__tools" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-model__tools']} */ ;
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
    GhostSelect;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        modelValue: (__VLS_unwrap(model, {})), name: "model", required: true, placeholder: "Choose a model",
    }));
    const __VLS_16 = __VLS_15({
        modelValue: (__VLS_unwrap(model, {})),
        name: "model",
        required: true,
        placeholder: "Choose a model",
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
    GhostSelectTrigger;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        'aria-label': "Model", ...{ class: "composer-model__select" },
    }));
    const __VLS_22 = __VLS_21({
        'aria-label': "Model",
        ...{ class: "composer-model__select" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_21));
    /** @type {__VLS_StyleScopedClasses['composer-model__select']} */ ;
    var __VLS_23;
    const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostSelectValue} */
    GhostSelectValue;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
    // @ts-ignore
    }));
    const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
    // @ts-ignore
    [draft, replying, tooLong, model,];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
    GhostSelectContent;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        offset: (6),
    }));
    const __VLS_33 = __VLS_32({
        offset: (6),
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    const __VLS_37 = __VLS_tryAsConstant((__VLS_unwrap(models, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_37))) {
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            key: (option.value), value: (option.value),
        }));
        const __VLS_40 = __VLS_39({
            key: (option.value),
            value: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        (option.label);
        // @ts-ignore
        [models,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(countId, {})),
        ...{ class: "composer-model__count" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-model__count']} */ ;
    (__VLS_unwrap(count, {}));
    let __VLS_44;
    /** @ts-ignore @type { | typeof GhostPromptComposerStop} */
    GhostPromptComposerStop;
    // @ts-ignore
    const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
    // @ts-ignore
    }));
    const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
    GhostPromptComposerSubmit;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        'aria-describedby': (__VLS_unwrap(countId, {})),
    }));
    const __VLS_51 = __VLS_50({
        'aria-describedby': (__VLS_unwrap(countId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    // @ts-ignore
    [countId, countId, count,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "composer-model__sent" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['composer-model__sent']} */ ;
    (__VLS_unwrap(sent, {}));
    // @ts-ignore
    [sent,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
