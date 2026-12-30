import { defaultConfig, FormKit, FormKitProvider } from '@formkit/vue';
import { defineComponent, h, nextTick, ref, shallowRef, } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostInput, GhostNumberInput, } from '@ghostvue/themes';
/**
 * Makes a FormKit input from a GhostVue control with a `v-model`. FormKit owns
 * the value, the rules and the messages. GhostField shows and links them, with
 * its own ids, because those of FormKit can differ between server and browser.
 */
function fromGhost(control) {
    return {
        type: 'input',
        component: defineComponent({
            props: {
                context: {
                    type: Object,
                    required: true,
                },
            },
            setup: ({ context }) => () => h(GhostField, {
                label: context.label,
                description: context.help,
                // Holds only the messages that FormKit wants to show now.
                error: Object.values(context.messages)[0]?.value?.toString(),
                required: context.state.required,
                disabled: Boolean(context['disabled']),
            }, {
                default: ({ control: field }) => h(control, {
                    ...context.attrs,
                    ...field,
                    name: context.node.name,
                    modelValue: context._value,
                    'onUpdate:modelValue': (value) => context.node.input(value),
                    onBlur: context.handlers.blur,
                }),
            }),
        }),
    };
}
const ghostInput = fromGhost(GhostInput);
const ghostNumberInput = fromGhost(GhostNumberInput);
const config = defaultConfig();
const initialValues = () => ({ email: '', spendingLimit: 50 });
const values = ref(initialValues());
const formNode = shallowRef();
const status = ref('');
const saving = ref(false);
/** Stands in for the server, which rejects a person who is already a member. */
async function sendInvitation(invitation) {
    await new Promise((resolve) => setTimeout(resolve, 80));
    return invitation.email === 'taken@example.com'
        ? 'This person is already a member.'
        : undefined;
}
async function focusFirstInvalid(node) {
    await nextTick();
    const form = document.getElementById(node?.props.id ?? '');
    form?.querySelector('[aria-invalid="true"]')?.focus();
}
async function save(invitation, node) {
    saving.value = true;
    status.value = '';
    const rejection = await sendInvitation(invitation);
    saving.value = false;
    if (rejection) {
        // The fields stay editable during a save, so the answer may be about an
        // address that is no longer there.
        if (invitation.email !== values.value.email)
            return;
        node?.setErrors([], { email: rejection });
        await focusFirstInvalid(node);
        return;
    }
    status.value = `Invited ${invitation.email}.`;
}
/**
 * Returns no promise on purpose. For a promise, FormKit disables every control
 * until it settles, and the control in use would lose the focus.
 */
function submit(invitation, node) {
    // Enter in a text field submits again even while the button is loading.
    if (!saving.value)
        void save(invitation, node);
}
function reset() {
    formNode.value?.reset(initialValues());
    status.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(formNode, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof FormKitProvider | typeof FormKitProvider} */
    FormKitProvider;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        config: (__VLS_unwrap(config, {})),
    }));
    const __VLS_2 = __VLS_1({
        config: (__VLS_unwrap(config, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof FormKit | typeof FormKit} */
    FormKit;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...{ 'onNode': {} }, ...{ 'onSubmit': {} }, ...{ 'onSubmitInvalid': {} }, id: "formkit-form", modelValue: (__VLS_unwrap(values, {})), name: "formkit-form", type: "form", novalidate: true, actions: (false), incompleteMessage: (false), 'aria-labelledby': "formkit-form-title",
    }));
    const __VLS_8 = __VLS_7({
        ...{ 'onNode': {} },
        ...{ 'onSubmit': {} },
        ...{ 'onSubmitInvalid': {} },
        id: "formkit-form",
        modelValue: (__VLS_unwrap(values, {})),
        name: "formkit-form",
        type: "form",
        novalidate: true,
        actions: (false),
        incompleteMessage: (false),
        'aria-labelledby': "formkit-form-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    let __VLS_11;
    const __VLS_12 = {
        /** @type {typeof __VLS_11.node} */
        onNode: (...[$event]) => {
            void $event;
            return (formNode.value = $event);
            // @ts-ignore
            [config, values, formNode,];
        },
    };
    void __VLS_12;
    const __VLS_13 = {
        /** @type {typeof __VLS_11.submit} */
        onSubmit: (submit),
    };
    void __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_11.submitInvalid} */
        onSubmitInvalid: (focusFirstInvalid),
    };
    void __VLS_14;
    var __VLS_9;
    var __VLS_10;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ class: "formkit-form" },
    }));
    const __VLS_18 = __VLS_17({
        ...{ class: "formkit-form" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['formkit-form']} */ ;
    var __VLS_19;
    const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
    {
        const { header: __VLS_22 } = __VLS_nonNull(__VLS_19.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "formkit-form-title",
            ...{ class: "formkit-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['formkit-form__title']} */ ;
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "formkit-form__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['formkit-form__fields']} */ ;
    let __VLS_23;
    /** @ts-ignore @type { | typeof FormKit} */
    FormKit;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
        // @ts-ignore
        type: (__VLS_unwrap(ghostInput, {})), name: "email", label: "Email", help: "Try taken@example.com for an answer from the server.", validation: "required|email", validationVisibility: "submit", autocomplete: "off",
    }));
    const __VLS_25 = __VLS_24({
        type: (__VLS_unwrap(ghostInput, {})),
        name: "email",
        label: "Email",
        help: "Try taken@example.com for an answer from the server.",
        validation: "required|email",
        validationVisibility: "submit",
        autocomplete: "off",
    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
    let __VLS_28;
    /** @ts-ignore @type { | typeof FormKit} */
    FormKit;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        type: (__VLS_unwrap(ghostNumberInput, {})), name: "spendingLimit", label: "Monthly spending limit", validation: "required|max:500", validationVisibility: "submit", min: (0),
    }));
    const __VLS_30 = __VLS_29({
        type: (__VLS_unwrap(ghostNumberInput, {})),
        name: "spendingLimit",
        label: "Monthly spending limit",
        validation: "required|max:500",
        validationVisibility: "submit",
        min: (0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    {
        const { footer: __VLS_33 } = __VLS_nonNull(__VLS_19.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "formkit-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['formkit-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "formkit-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['formkit-form__status']} */ ;
        (__VLS_unwrap(status, {}));
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", disabled: (__VLS_unwrap(saving, {})),
        }));
        const __VLS_36 = __VLS_35({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            disabled: (__VLS_unwrap(saving, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        let __VLS_39;
        const __VLS_40 = {
            /** @type {typeof __VLS_39.click} */
            onClick: (reset),
        };
        void __VLS_40;
        var __VLS_37;
        var __VLS_38;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_37.slots);
        // @ts-ignore
        [ghostInput, ghostNumberInput, status, saving,];
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            type: "submit", loading: (__VLS_unwrap(saving, {})),
        }));
        const __VLS_44 = __VLS_43({
            type: "submit",
            loading: (__VLS_unwrap(saving, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        // @ts-ignore
        [saving,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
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
