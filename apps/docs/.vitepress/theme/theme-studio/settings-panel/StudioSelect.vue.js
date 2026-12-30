import { GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const { defineProps, defineModel, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /* A small select with its options. Attributes go to the field. */
    defineOptions({ inheritAttrs: false });
    const props = defineProps();
    const value = defineModel({ required: true });
    function onChange(next) {
        const option = props.options.find((candidate) => candidate.value === next);
        if (option)
            value.value = option.value;
    }
    let __VLS_modelEmit;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(value, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(value, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:modelValue'} */
            'onUpdate:modelValue': (onChange),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            size: "sm", block: true,
        }));
        const __VLS_10 = __VLS_9({
            size: "sm",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        (__VLS_ctx.$attrs);
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
        // @ts-ignore
        [value, $attrs,];
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        }));
        const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        const __VLS_25 = __VLS_tryAsConstant((__VLS_ctx.options));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
            let __VLS_26;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_28 = __VLS_27({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            (option.label);
            // @ts-ignore
            [options,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
