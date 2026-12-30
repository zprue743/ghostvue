import { reactive, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldError, GhostFieldLabel, GhostForm, GhostInput, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const webhooksSchema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        validate(raw) {
            const data = raw;
            const issues = [];
            if (!data.channel) {
                issues.push({ message: 'Select an event stream.', path: ['channel'] });
            }
            const endpoints = [];
            data.endpoints.forEach((entry, index) => {
                try {
                    const parsed = new URL(entry.url.trim());
                    if (parsed.protocol !== 'https:') {
                        issues.push({
                            message: 'Webhook URL must use https://.',
                            path: ['endpoints', index, 'url'],
                        });
                        return;
                    }
                    endpoints.push({ url: parsed });
                }
                catch {
                    issues.push({
                        message: 'Enter a valid HTTPS URL.',
                        path: ['endpoints', index, 'url'],
                    });
                }
            });
            if (issues.length > 0) {
                return { issues };
            }
            return { value: { channel: data.channel, endpoints } };
        },
    },
};
let nextEndpointId = 0;
function createEndpoint(url) {
    nextEndpointId += 1;
    return { id: nextEndpointId, url };
}
const values = reactive({
    channel: 'billing',
    endpoints: [
        createEndpoint('https://hooks.example.com/billing'),
        createEndpoint('https://hooks.example.com/backup'),
    ],
});
const savedMessage = ref('');
const addButton = useTemplateRef('addButton');
function addEndpoint() {
    values.endpoints.push(createEndpoint(''));
}
function removeEndpoint(index) {
    if (values.endpoints.length <= 1)
        return;
    values.endpoints.splice(index, 1);
    // The pressed button goes away with its row, so focus moves to one that stays.
    addButton.value?.focus();
}
function handleSave({ output, }) {
    savedMessage.value = `Configured ${String(output.endpoints.length)} ${output.channel} endpoint(s).`;
}
function handleReset() {
    values.channel = 'billing';
    values.endpoints = [
        createEndpoint('https://hooks.example.com/billing'),
        createEndpoint('https://hooks.example.com/backup'),
    ];
    savedMessage.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onReset': {} }, ...{ class: "webhooks-form" }, schema: (__VLS_unwrap(webhooksSchema, {})), values: (values.value), validateOn: "blur",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onReset': {} },
        ...{ class: "webhooks-form" },
        schema: (__VLS_unwrap(webhooksSchema, {})),
        values: (values.value),
        validateOn: "blur",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (handleSave),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.reset} */
        onReset: (handleReset),
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['webhooks-form']} */ ;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_9;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
        // @ts-ignore
        as: "section", 'aria-labelledby': "webhooks-form-title",
    }));
    const __VLS_11 = __VLS_10({
        as: "section",
        'aria-labelledby': "webhooks-form-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_10));
    var __VLS_12;
    const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
    {
        const { header: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "webhooks-form-title",
            ...{ class: "webhooks-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['webhooks-form__title']} */ ;
        // @ts-ignore
        [webhooksSchema, values,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "webhooks-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['webhooks-form__fields']} */ ;
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        name: "channel", required: true,
    }));
    const __VLS_18 = __VLS_17({
        name: "channel",
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_22;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
    // @ts-ignore
    }));
    const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    // @ts-ignore
    [];
    let __VLS_28;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
    // @ts-ignore
    }));
    const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
    var __VLS_31;
    {
        const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_33));
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            modelValue: (values.value.channel), placeholder: "Choose a stream",
        }));
        const __VLS_36 = __VLS_35({
            modelValue: (values.value.channel),
            placeholder: "Choose a stream",
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        var __VLS_37;
        const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
        let __VLS_40;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_42 = __VLS_41({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_41));
        var __VLS_43;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
        // @ts-ignore
        }));
        const __VLS_48 = __VLS_47({}, ...__VLS_functionalComponentArgsRest(__VLS_47));
        // @ts-ignore
        [values,];
        let __VLS_51;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
        // @ts-ignore
        }));
        const __VLS_53 = __VLS_52({}, ...__VLS_functionalComponentArgsRest(__VLS_52));
        var __VLS_54;
        const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
        let __VLS_57;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
            // @ts-ignore
            value: "billing",
        }));
        const __VLS_59 = __VLS_58({
            value: "billing",
        }, ...__VLS_functionalComponentArgsRest(__VLS_58));
        var __VLS_60;
        const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
        // @ts-ignore
        [];
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
        GhostSelectOption;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            value: "audit",
        }));
        const __VLS_65 = __VLS_64({
            value: "audit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_64));
        var __VLS_66;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_69;
    /** @ts-ignore @type { | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
    // @ts-ignore
    }));
    const __VLS_71 = __VLS_70({}, ...__VLS_functionalComponentArgsRest(__VLS_70));
    // @ts-ignore
    [];
    const __VLS_74 = __VLS_tryAsConstant((values.value.endpoints));
    for (const [endpoint, index] of __VLS_vFor(__VLS_nonNull(__VLS_74))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (endpoint.id),
            ...{ class: "webhooks-form__row" },
        });
        /** @type {__VLS_StyleScopedClasses['webhooks-form__row']} */ ;
        let __VLS_75;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
            // @ts-ignore
            name: (`endpoints.${index}.url`), required: true,
        }));
        const __VLS_77 = __VLS_76({
            name: (`endpoints.${index}.url`),
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_76));
        var __VLS_78;
        const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
        let __VLS_81;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
        // @ts-ignore
        }));
        const __VLS_83 = __VLS_82({}, ...__VLS_functionalComponentArgsRest(__VLS_82));
        var __VLS_84;
        const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
        (index + 1);
        // @ts-ignore
        [values,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "webhooks-form__input-row" },
        });
        /** @type {__VLS_StyleScopedClasses['webhooks-form__input-row']} */ ;
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        }));
        const __VLS_89 = __VLS_88({}, ...__VLS_functionalComponentArgsRest(__VLS_88));
        var __VLS_90;
        {
            const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_92));
            let __VLS_93;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
                // @ts-ignore
                ...(field), modelValue: (endpoint.url), type: "url", name: (`endpoints.${index}.url`), block: true,
            }));
            const __VLS_95 = __VLS_94({
                ...(field),
                modelValue: (endpoint.url),
                type: "url",
                name: (`endpoints.${index}.url`),
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_94));
            // @ts-ignore
            [];
        }
        if (values.value.endpoints.length > 1) {
            let __VLS_98;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_99 = __VLS_asFunctionalComponent1(__VLS_98, new __VLS_98({
                // @ts-ignore
                ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral",
            }));
            const __VLS_100 = __VLS_99({
                ...{ 'onClick': {} },
                type: "button",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_99));
            let __VLS_103;
            const __VLS_104 = {
                /** @type {typeof __VLS_103.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(values.value.endpoints.length > 1))
                        throw 0;
                    return (removeEndpoint(index));
                    // @ts-ignore
                    [values,];
                },
            };
            void __VLS_104;
            var __VLS_101;
            var __VLS_102;
            const { default: __VLS_105 } = __VLS_nonNull(__VLS_101.slots);
            // @ts-ignore
            [];
        }
        let __VLS_106;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
        // @ts-ignore
        }));
        const __VLS_108 = __VLS_107({}, ...__VLS_functionalComponentArgsRest(__VLS_107));
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_111;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_112 = __VLS_asFunctionalComponent1(__VLS_111, new __VLS_111({
        // @ts-ignore
        ...{ 'onClick': {} }, ref: "addButton", type: "button", variant: "outline",
    }));
    const __VLS_113 = __VLS_112({
        ...{ 'onClick': {} },
        ref: "addButton",
        type: "button",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_112));
    let __VLS_116;
    const __VLS_117 = {
        /** @type {typeof __VLS_116.click} */
        onClick: (addEndpoint),
    };
    void __VLS_117;
    var __VLS_114;
    var __VLS_115;
    const { default: __VLS_118 } = __VLS_nonNull(__VLS_114.slots);
    // @ts-ignore
    [];
    {
        const { footer: __VLS_119 } = __VLS_nonNull(__VLS_12.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "webhooks-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['webhooks-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "webhooks-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['webhooks-form__status']} */ ;
        (__VLS_unwrap(savedMessage, {}));
        let __VLS_120;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
            // @ts-ignore
            type: "reset", variant: "ghost", tone: "neutral",
        }));
        const __VLS_122 = __VLS_121({
            type: "reset",
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_121));
        var __VLS_123;
        const { default: __VLS_125 } = __VLS_nonNull(__VLS_123.slots);
        // @ts-ignore
        [savedMessage,];
        let __VLS_126;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_128 = __VLS_127({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_127));
        var __VLS_129;
        const { default: __VLS_131 } = __VLS_nonNull(__VLS_129.slots);
        // @ts-ignore
        [];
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
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
