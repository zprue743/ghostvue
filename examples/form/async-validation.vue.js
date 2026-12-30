import { reactive, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostForm, GhostInput, } from '@ghostvue/themes';
const reservedSlugs = new Set(['admin', 'billing', 'system']);
const handleSchema = {
    '~standard': {
        version: 1,
        vendor: 'example',
        async validate(raw) {
            const data = raw;
            const slug = data.slug.trim().toLowerCase();
            await new Promise((resolve) => setTimeout(resolve, 60));
            if (!/^[a-z0-9-]{3,}$/.test(slug)) {
                return {
                    issues: [
                        {
                            message: 'Use at least 3 lowercase letters, numbers, or hyphens.',
                            path: ['slug'],
                        },
                    ],
                };
            }
            if (reservedSlugs.has(slug)) {
                return {
                    issues: [
                        {
                            message: `"${slug}" is reserved by the platform.`,
                            path: ['slug'],
                        },
                    ],
                };
            }
            return { value: { slug } };
        },
    },
};
const values = reactive({ slug: 'northstar-studio' });
const savedSlug = ref('');
function handleSave({ output, setFieldErrors, waitUntil, }) {
    waitUntil(new Promise((resolve) => {
        setTimeout(() => {
            if (output.slug === 'taken-org') {
                setFieldErrors('slug', ['This workspace handle was just claimed.']);
            }
            else {
                savedSlug.value = output.slug;
            }
            resolve();
        }, 80);
    }));
}
function handleReset() {
    values.slug = 'northstar-studio';
    savedSlug.value = '';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(savedSlug, {});
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSubmit': {} }, ...{ 'onReset': {} }, ...{ class: "async-form" }, schema: (__VLS_unwrap(handleSchema, {})), values: (values.value), validateOn: "blur",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSubmit': {} },
        ...{ 'onReset': {} },
        ...{ class: "async-form" },
        schema: (__VLS_unwrap(handleSchema, {})),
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
    /** @type {__VLS_StyleScopedClasses['async-form']} */ ;
    var __VLS_3;
    var __VLS_4;
    {
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ isValidating, isSubmitting }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
        GhostCard;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            as: "section", 'aria-labelledby': "async-form-title",
        }));
        const __VLS_11 = __VLS_10({
            as: "section",
            'aria-labelledby': "async-form-title",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        {
            const { header: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
                id: "async-form-title",
                ...{ class: "async-form__title" },
            });
            /** @type {__VLS_StyleScopedClasses['async-form__title']} */ ;
            // @ts-ignore
            [handleSchema, values,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "async-form__body" },
        });
        /** @type {__VLS_StyleScopedClasses['async-form__body']} */ ;
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            name: "slug", required: true,
        }));
        const __VLS_18 = __VLS_17({
            name: "slug",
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
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        }));
        const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
        var __VLS_31;
        const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
        // @ts-ignore
        [];
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
        // @ts-ignore
        }));
        const __VLS_36 = __VLS_35({}, ...__VLS_functionalComponentArgsRest(__VLS_35));
        var __VLS_37;
        {
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_39));
            let __VLS_40;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
                // @ts-ignore
                ...(field), modelValue: (values.value.slug), name: "slug", block: true,
            }));
            const __VLS_42 = __VLS_41({
                ...(field),
                modelValue: (values.value.slug),
                name: "slug",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_41));
            // @ts-ignore
            [values,];
        }
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        }));
        const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
        // @ts-ignore
        [];
        {
            const { footer: __VLS_50 } = __VLS_nonNull(__VLS_12.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "async-form__actions" },
            });
            /** @type {__VLS_StyleScopedClasses['async-form__actions']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "async-form__status" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['async-form__status']} */ ;
            if (isValidating) {
            }
            else if (savedSlug.value) {
                (savedSlug.value);
            }
            let __VLS_51;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
                // @ts-ignore
                type: "reset", variant: "ghost", tone: "neutral",
            }));
            const __VLS_53 = __VLS_52({
                type: "reset",
                variant: "ghost",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_52));
            var __VLS_54;
            const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
            // @ts-ignore
            [savedSlug, savedSlug,];
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                type: "submit", loading: (isSubmitting),
            }));
            const __VLS_59 = __VLS_58({
                type: "submit",
                loading: (isSubmitting),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
