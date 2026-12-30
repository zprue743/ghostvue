import { computed, useAttrs } from 'vue';
import { useGhostForm } from './use-ghost-form';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const props = withDefaults(defineProps(), {
        validateOn: 'submit',
        revalidateOn: 'change',
        schema: undefined,
        novalidate: undefined,
        focusInvalidOnSubmit: true,
        initialIssues: undefined,
        schemaOptions: undefined,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const form = useGhostForm({
        schema: () => props.schema,
        values: () => props.values,
        validateOn: () => props.validateOn,
        revalidateOn: () => props.revalidateOn,
        novalidate: () => props.novalidate,
        focusInvalidOnSubmit: () => props.focusInvalidOnSubmit,
        initialIssues: props.initialIssues,
        schemaOptions: () => props.schemaOptions,
        onSubmit: (payload) => {
            emit('submit', payload);
        },
        onInvalid: (payload) => {
            emit('invalid', payload);
        },
        onReset: (event) => {
            emit('reset', event);
        },
    });
    const slotProps = computed(() => ({
        fieldErrors: form.fieldErrors.value,
        formErrors: form.formErrors.value,
        issues: form.issues.value,
        isValid: form.isValid.value,
        isInvalid: form.isInvalid.value,
        isValidating: form.isValidating.value,
        isSubmitting: form.isSubmitting.value,
        isPending: form.isPending.value,
        isDirty: form.isDirty.value,
        hasSubmitted: form.hasSubmitted.value,
        submitCount: form.submitCount.value,
        getFieldError: form.getFieldError,
        getFieldErrors: form.getFieldErrors,
        getFieldIssues: form.getFieldIssues,
        isFieldInvalid: form.isFieldInvalid,
        isFieldTouched: form.isFieldTouched,
        isFieldDirty: form.isFieldDirty,
        fieldProps: form.fieldProps,
        validate: form.validate,
        validateField: form.validateField,
        validateFields: form.validateFields,
        submit: form.submit,
        reset: form.reset,
        clearErrors: form.clearErrors,
        setFieldErrors: form.setFieldErrors,
        setFormErrors: form.setFormErrors,
        touchField: form.touchField,
        blurField: form.blurField,
    }));
    const rootBindings = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'class' &&
                key !== 'style' &&
                key !== 'novalidate' &&
                key !== 'aria-busy') {
                rest[key] = value;
            }
        }
        const base = form.formProps.value;
        const hasExplicitBusy = Object.hasOwn(attrs, 'aria-busy');
        const explicitBusy = attrs['aria-busy'];
        const ariaBusy = typeof explicitBusy === 'boolean' ||
            explicitBusy === 'true' ||
            explicitBusy === 'false'
            ? explicitBusy
            : undefined;
        return {
            ...rest,
            ...base,
            class: ['ghost-form', attrs.class],
            ...(attrs.style !== undefined ? { style: attrs.style } : {}),
            'aria-busy': hasExplicitBusy ? ariaBusy : base['aria-busy'],
        };
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return form.element.value;
        },
        submit: form.submit,
        validate: form.validate,
        validateField: form.validateField,
        validateFields: form.validateFields,
        reset: form.reset,
        clearErrors: form.clearErrors,
        setFieldErrors: form.setFieldErrors,
        setFormErrors: form.setFormErrors,
    });
    const __VLS_defaults = {
        validateOn: 'submit',
        revalidateOn: 'change',
        schema: undefined,
        novalidate: undefined,
        focusInvalidOnSubmit: true,
        initialIssues: undefined,
        schemaOptions: undefined,
    };
    void __VLS_defaults;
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...(__VLS_unwrap(rootBindings, {})),
        });
        const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_1({
            ...(__VLS_unwrap(slotProps, {})),
        });
        // @ts-ignore
        [rootBindings, slotProps,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
