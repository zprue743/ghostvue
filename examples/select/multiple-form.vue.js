import { nextTick, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
const channels = [
    { value: 'email', label: 'Email digest' },
    { value: 'slack', label: 'Slack channel' },
    { value: 'pager', label: 'Pager alert' },
    { value: 'webhook', label: 'Audit webhook' },
];
const defaultChannels = ['email', 'slack'];
const channelsMissing = ref(false);
const submittedChannels = ref(null);
const status = ref('');
async function save(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    if (!form.checkValidity()) {
        channelsMissing.value = true;
        submittedChannels.value = null;
        status.value = '';
        await nextTick();
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    channelsMissing.value = false;
    submittedChannels.value = new FormData(form)
        .getAll('channels')
        .map((entry) => (typeof entry === 'string' ? entry : entry.name));
    status.value = 'Notification rules saved.';
}
function onReset() {
    channelsMissing.value = false;
    submittedChannels.value = null;
    status.value = 'Restored default channels.';
}
function onChannelsChange(next) {
    if (next.length > 0) {
        channelsMissing.value = false;
    }
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(channelsMissing, {});
    __VLS_withDotValue(submittedChannels, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['multi-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['multi-form__output']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onReset: (onReset) },
        ...{ class: "multi-form" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['multi-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "multi-form-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "multi-form-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "multi-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "multi-form-title",
            ...{ class: "multi-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "multi-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__lead']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        required: true, invalid: (channelsMissing.value),
    }));
    const __VLS_9 = __VLS_8({
        required: true,
        invalid: (channelsMissing.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        required: true,
    }));
    const __VLS_15 = __VLS_14({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [channelsMissing,];
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    // @ts-ignore
    [];
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    {
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_30));
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, multiple: true, name: "channels", required: true, defaultValue: (__VLS_unwrap(defaultChannels, {})), placeholder: "Choose channels",
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            multiple: true,
            name: "channels",
            required: true,
            defaultValue: (__VLS_unwrap(defaultChannels, {})),
            placeholder: "Choose channels",
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (onChannelsChange),
        };
        void __VLS_37;
        var __VLS_34;
        var __VLS_35;
        const { default: __VLS_38 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_41 = __VLS_40({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_40));
        var __VLS_42;
        const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        }));
        const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
        // @ts-ignore
        [defaultChannels,];
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_52 = __VLS_51({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        const __VLS_56 = __VLS_tryAsConstant((__VLS_unwrap(channels, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_56))) {
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_59 = __VLS_58({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            (option.label);
            // @ts-ignore
            [channels,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    if (channelsMissing.value) {
        let __VLS_63;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
        // @ts-ignore
        }));
        const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
        var __VLS_66;
        const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
        // @ts-ignore
        [channelsMissing,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_69 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "multi-form__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "multi-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__status']} */ ;
        (__VLS_unwrap(status, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "multi-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['multi-form__actions']} */ ;
        let __VLS_70;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
            // @ts-ignore
            type: "reset", variant: "ghost", tone: "neutral",
        }));
        const __VLS_72 = __VLS_71({
            type: "reset",
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_71));
        var __VLS_73;
        const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
        // @ts-ignore
        [status,];
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_78 = __VLS_77({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        var __VLS_79;
        const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
        // @ts-ignore
        [];
        if (submittedChannels.value !== null) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "multi-form__output" },
            });
            /** @type {__VLS_StyleScopedClasses['multi-form__output']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
            (JSON.stringify(submittedChannels.value));
        }
        // @ts-ignore
        [submittedChannels, submittedChannels,];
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
