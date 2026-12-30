import { GhostButton, GhostField, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, GhostSlider, } from '@ghostvue/themes';
import ChoiceField from './ChoiceField.vue';
import ExactColorSetting from './ExactColorSetting.vue';
import FontSetting from './FontSetting.vue';
import SeedSetting from './SeedSetting.vue';
const { defineProps, defineEmits, } = {};
const __VLS_props = defineProps();
const emit = defineEmits();
function percent(amount) {
    return `${String(Math.round(amount * 100))}%`;
}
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
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "theme-setting" }, invalid: (__VLS_ctx.problem !== undefined), dataSetting: (__VLS_ctx.control.id), dataChanged: (__VLS_ctx.changed || undefined),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "theme-setting" },
        invalid: (__VLS_ctx.problem !== undefined),
        dataSetting: (__VLS_ctx.control.id),
        dataChanged: (__VLS_ctx.changed || undefined),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['theme-setting']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ control: field, labelId }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            as: (__VLS_ctx.control.kind === 'text' ? 'label' : 'span'), ...{ class: "theme-setting__label" },
        }));
        const __VLS_8 = __VLS_7({
            as: (__VLS_ctx.control.kind === 'text' ? 'label' : 'span'),
            ...{ class: "theme-setting__label" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        /** @type {__VLS_StyleScopedClasses['theme-setting__label']} */ ;
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        (__VLS_ctx.control.label);
        // @ts-ignore
        [problem, control, control, control, changed,];
        if (__VLS_ctx.changed) {
            let __VLS_12;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                // @ts-ignore
                ...{ 'onClick': {} }, ...{ class: "theme-setting__reset" }, variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`Reset ${__VLS_ctx.control.label}`),
            }));
            const __VLS_14 = __VLS_13({
                ...{ 'onClick': {} },
                ...{ class: "theme-setting__reset" },
                variant: "ghost",
                tone: "neutral",
                size: "sm",
                'aria-label': (`Reset ${__VLS_ctx.control.label}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            let __VLS_17;
            const __VLS_18 = {
                /** @type {typeof __VLS_17.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(__VLS_ctx.changed))
                        throw 0;
                    return (__VLS_unwrap(emit, {})('reset'));
                    // @ts-ignore
                    [control, changed, emit,];
                },
            };
            void __VLS_18;
            /** @type {__VLS_StyleScopedClasses['theme-setting__reset']} */ ;
            var __VLS_15;
            var __VLS_16;
            const { default: __VLS_19 } = __VLS_nonNull(__VLS_15.slots);
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "theme-setting__control" },
        });
        /** @type {__VLS_StyleScopedClasses['theme-setting__control']} */ ;
        if (__VLS_ctx.control.kind === 'text') {
            let __VLS_20;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...(field), size: "sm", block: true, autocapitalize: "off", autocomplete: "off", spellcheck: "false", modelValue: (typeof __VLS_ctx.value === 'string' ? __VLS_ctx.value : ''),
            }));
            const __VLS_22 = __VLS_21({
                ...{ 'onUpdate:modelValue': {} },
                ...(field),
                size: "sm",
                block: true,
                autocapitalize: "off",
                autocomplete: "off",
                spellcheck: "false",
                modelValue: (typeof __VLS_ctx.value === 'string' ? __VLS_ctx.value : ''),
            }, ...__VLS_functionalComponentArgsRest(__VLS_21));
            let __VLS_25;
            const __VLS_26 = {
                /** @type {typeof __VLS_25.'update:modelValue'} */
                'onUpdate:modelValue': ((text) => __VLS_unwrap(emit, {})('change', String(text))),
            };
            void __VLS_26;
            var __VLS_23;
            var __VLS_24;
        }
        else if (__VLS_ctx.control.kind === 'font') {
            const __VLS_27 = FontSetting;
            // @ts-ignore
            const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                // @ts-ignore
                ...{ 'onChange': {} }, control: (__VLS_ctx.control), value: (__VLS_ctx.value), field: (field), labelId: (labelId),
            }));
            const __VLS_29 = __VLS_28({
                ...{ 'onChange': {} },
                control: (__VLS_ctx.control),
                value: (__VLS_ctx.value),
                field: (field),
                labelId: (labelId),
            }, ...__VLS_functionalComponentArgsRest(__VLS_28));
            let __VLS_32;
            const __VLS_33 = {
                /** @type {typeof __VLS_32.change} */
                onChange: ((font) => __VLS_unwrap(emit, {})('change', font)),
            };
            void __VLS_33;
            var __VLS_30;
            var __VLS_31;
        }
        else if (__VLS_ctx.control.kind === 'seed') {
            const __VLS_34 = SeedSetting;
            // @ts-ignore
            const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
                // @ts-ignore
                ...{ 'onChange': {} }, control: (__VLS_ctx.control), value: (__VLS_ctx.value), field: (field), labelId: (labelId), colors: (__VLS_ctx.colors), shownValue: (__VLS_ctx.shownValue), narrow: (__VLS_ctx.narrow),
            }));
            const __VLS_36 = __VLS_35({
                ...{ 'onChange': {} },
                control: (__VLS_ctx.control),
                value: (__VLS_ctx.value),
                field: (field),
                labelId: (labelId),
                colors: (__VLS_ctx.colors),
                shownValue: (__VLS_ctx.shownValue),
                narrow: (__VLS_ctx.narrow),
            }, ...__VLS_functionalComponentArgsRest(__VLS_35));
            let __VLS_39;
            const __VLS_40 = {
                /** @type {typeof __VLS_39.change} */
                onChange: ((seed) => __VLS_unwrap(emit, {})('change', seed)),
            };
            void __VLS_40;
            var __VLS_37;
            var __VLS_38;
        }
        else if (__VLS_ctx.control.kind === 'exact') {
            const __VLS_41 = ExactColorSetting;
            // @ts-ignore
            const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
                // @ts-ignore
                ...{ 'onChange': {} }, control: (__VLS_ctx.control), value: (__VLS_ctx.value), field: (field), labelId: (labelId), colors: (__VLS_ctx.colors),
            }));
            const __VLS_43 = __VLS_42({
                ...{ 'onChange': {} },
                control: (__VLS_ctx.control),
                value: (__VLS_ctx.value),
                field: (field),
                labelId: (labelId),
                colors: (__VLS_ctx.colors),
            }, ...__VLS_functionalComponentArgsRest(__VLS_42));
            let __VLS_46;
            const __VLS_47 = {
                /** @type {typeof __VLS_46.change} */
                onChange: ((mode, color) => __VLS_unwrap(emit, {})('exactColor', mode, color)),
            };
            void __VLS_47;
            var __VLS_44;
            var __VLS_45;
        }
        else if (__VLS_ctx.control.kind === 'amount') {
            let __VLS_48;
            /** @ts-ignore @type { | typeof GhostSlider} */
            GhostSlider;
            // @ts-ignore
            const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, min: (0), max: (1), step: (0.05), 'aria-labelledby': (labelId), 'aria-describedby': (field['aria-describedby']), formatValue: (percent), modelValue: (Number(__VLS_ctx.value)),
            }));
            const __VLS_50 = __VLS_49({
                ...{ 'onUpdate:modelValue': {} },
                min: (0),
                max: (1),
                step: (0.05),
                'aria-labelledby': (labelId),
                'aria-describedby': (field['aria-describedby']),
                formatValue: (percent),
                modelValue: (Number(__VLS_ctx.value)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_49));
            let __VLS_53;
            const __VLS_54 = {
                /** @type {typeof __VLS_53.'update:modelValue'} */
                'onUpdate:modelValue': ((amount) => __VLS_unwrap(emit, {})('change', Number(amount))),
            };
            void __VLS_54;
            var __VLS_51;
            var __VLS_52;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "theme-setting__ends" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['theme-setting__ends']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (__VLS_ctx.control.ends[0]);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (percent(Number(__VLS_ctx.value)));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (__VLS_ctx.control.ends[1]);
        }
        else {
            const __VLS_55 = ChoiceField;
            // @ts-ignore
            const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, options: (__VLS_ctx.control.options), field: (field), labelId: (labelId), narrow: (__VLS_ctx.narrow), modelValue: (String(__VLS_ctx.value)),
            }));
            const __VLS_57 = __VLS_56({
                ...{ 'onUpdate:modelValue': {} },
                options: (__VLS_ctx.control.options),
                field: (field),
                labelId: (labelId),
                narrow: (__VLS_ctx.narrow),
                modelValue: (String(__VLS_ctx.value)),
            }, ...__VLS_functionalComponentArgsRest(__VLS_56));
            let __VLS_60;
            const __VLS_61 = {
                /** @type {typeof __VLS_60.'update:modelValue'} */
                'onUpdate:modelValue': ((option) => __VLS_unwrap(emit, {})('change', option)),
            };
            void __VLS_61;
            var __VLS_58;
            var __VLS_59;
        }
        if (__VLS_ctx.control.help) {
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
            GhostFieldDescription;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            }));
            const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
            var __VLS_65;
            const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
            (__VLS_ctx.control.help);
            // @ts-ignore
            [control, control, control, control, control, control, control, control, control, control, control, control, control, emit, emit, emit, emit, emit, emit, value, value, value, value, value, value, value, value, colors, colors, shownValue, narrow, narrow,];
        }
        if (__VLS_ctx.problem) {
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
            // @ts-ignore
            }));
            const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
            var __VLS_71;
            const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
            (__VLS_ctx.problem);
            // @ts-ignore
            [problem, problem,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
