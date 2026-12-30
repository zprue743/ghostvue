import { computed, ref, useId, watch } from 'vue';
import { GhostButton, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostField, GhostFieldControl, GhostFieldLabel, GhostInlineAlert, GhostInput, } from '@ghostvue/themes';
const { defineProps, defineEmits, defineModel, } = {};
const props = defineProps();
const emit = defineEmits();
const formId = useId();
const email = defineModel('email', { required: true });
/** Rebuilds the alert for each failure, so the same words are read again. */
const failures = ref(0);
watch(() => props.problem, () => {
    failures.value += 1;
});
const saveLabel = computed(() => (props.problem ? 'Try again' : 'Save email'));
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
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new __VLS_5({
        // @ts-ignore
        ...{ class: "billing-email" }, returnFocus: (__VLS_ctx.returnFocus),
    }));
    const __VLS_7 = __VLS_6({
        ...{ class: "billing-email" },
        returnFocus: (__VLS_ctx.returnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    /** @type {__VLS_StyleScopedClasses['billing-email']} */ ;
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
    // @ts-ignore
    }));
    const __VLS_13 = __VLS_12({}, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
    (__VLS_ctx.invoice.id);
    // @ts-ignore
    [returnFocus, invoice,];
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
    // @ts-ignore
    }));
    const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    (__VLS_ctx.invoice.customer);
    // @ts-ignore
    [invoice,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(emit, {})('save'));
                // @ts-ignore
                [emit,];
            } },
        id: (__VLS_unwrap(formId, {})),
        'data-part': "body",
        'aria-label': "Billing email",
    });
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
    // @ts-ignore
    }));
    const __VLS_31 = __VLS_30({}, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    // @ts-ignore
    [formId,];
    let __VLS_35;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
    // @ts-ignore
    }));
    const __VLS_37 = __VLS_36({}, ...__VLS_functionalComponentArgsRest(__VLS_36));
    var __VLS_38;
    {
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_40));
        let __VLS_41;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(email, {})), type: "email", autocomplete: "off", required: true, readonly: (__VLS_ctx.saving),
        }));
        const __VLS_43 = __VLS_42({
            ...(field),
            modelValue: (__VLS_unwrap(email, {})),
            type: "email",
            autocomplete: "off",
            required: true,
            readonly: (__VLS_ctx.saving),
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        // @ts-ignore
        [email, saving,];
    }
    // @ts-ignore
    [];
    if (__VLS_ctx.problem) {
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            key: (__VLS_unwrap(failures, {})), tone: "danger", variant: "outline", announce: "alert",
        }));
        const __VLS_48 = __VLS_47({
            key: (__VLS_unwrap(failures, {})),
            tone: "danger",
            variant: "outline",
            announce: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        var __VLS_49;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
        {
            const { title: __VLS_52 } = __VLS_nonNull(__VLS_49.slots);
            (__VLS_ctx.problem.title);
            // @ts-ignore
            [problem, problem, failures,];
        }
        {
            const { message: __VLS_53 } = __VLS_nonNull(__VLS_49.slots);
            (__VLS_ctx.problem.message);
            // @ts-ignore
            [problem,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        'data-part': "footer",
    });
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "ghost",
    }));
    const __VLS_56 = __VLS_55({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_60;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        type: "submit", form: (__VLS_unwrap(formId, {})), loading: (__VLS_ctx.saving),
    }));
    const __VLS_62 = __VLS_61({
        type: "submit",
        form: (__VLS_unwrap(formId, {})),
        loading: (__VLS_ctx.saving),
    }, ...__VLS_functionalComponentArgsRest(__VLS_61));
    var __VLS_63;
    const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
    (__VLS_unwrap(saveLabel, {}));
    // @ts-ignore
    [formId, saving, saveLabel,];
    // @ts-ignore
    [];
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
