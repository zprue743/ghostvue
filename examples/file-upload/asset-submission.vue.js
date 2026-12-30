import { computed, shallowRef, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostFileUpload, GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/themes';
const MAX_FILES = 3;
// Two assets are already attached, so one slot is left before the limit.
const files = shallowRef([
    new File(['architecture-spec'], 'architecture-spec.pdf', {
        type: 'application/pdf',
    }),
    new File(['brand-mark'], 'brand-mark.svg', { type: 'image/svg+xml' }),
]);
const rejections = shallowRef([]);
const submitError = shallowRef('');
// Names read back from FormData on submit; null until the form is submitted.
const submitted = shallowRef(null);
const upload = useTemplateRef('upload');
// Visible error text: the live region alone does not satisfy WCAG 3.3.1.
const errors = computed(() => submitError.value
    ? [submitError.value]
    : rejections.value.map((rejection) => rejection.message));
// The review keys assets by file name, so a second file with the same name
// is rejected. Remove the attached one first to replace it.
const rejectSameName = (file, { files: current }) => current.some((existing) => existing.name === file.name)
    ? 'a file with this name is already attached'
    : null;
function formatSize(bytes) {
    return bytes < 1024
        ? `${String(bytes)} B`
        : `${String(Math.round(bytes / 1024))} KB`;
}
// update:modelValue runs before reject, so a mixed batch clears the old
// errors here and then shows only the new rejections.
function onFilesChange(next) {
    files.value = next;
    rejections.value = [];
    submitError.value = '';
    submitted.value = null;
}
// An invalid-only selection emits reject without update:modelValue, so this
// also clears the empty-submit error: the file-specific rejections replace it
// and stay visible until the list changes.
function onReject(next) {
    rejections.value = next;
    submitError.value = '';
    submitted.value = null;
}
function onSubmit(event) {
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    // The upload's hidden form input holds exactly the attached list, so this
    // is what a native multipart submit would send. Nothing leaves the page.
    // An empty file input still contributes one nameless File, so skip it.
    const names = new FormData(form)
        .getAll('assets')
        .flatMap((value) => value instanceof File && value.name !== '' ? [value.name] : []);
    if (names.length === 0) {
        submitError.value = 'Attach at least one asset before submitting.';
        submitted.value = null;
        upload.value?.focus();
        return;
    }
    submitted.value = names;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(errors, {});
    __VLS_withDotValue(submitted, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['upload-form__errors']} */ ;
    /** @type {__VLS_StyleScopedClasses['upload-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['upload-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['upload-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['upload-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['upload-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (onSubmit) },
        ...{ class: "upload-form" },
    });
    /** @type {__VLS_StyleScopedClasses['upload-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "upload-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "upload-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "upload-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "upload-title",
            ...{ class: "upload-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "upload-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-form__lead']} */ ;
    }
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        invalid: (errors.value.length > 0),
    }));
    const __VLS_9 = __VLS_8({
        invalid: (errors.value.length > 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    // @ts-ignore
    [errors,];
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
        /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
        GhostFileUpload;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onReject': {} }, ref: "upload", ...(field), modelValue: (__VLS_unwrap(files, {})), name: "assets", accept: ".pdf,.png,.svg", maxFiles: (__VLS_unwrap(MAX_FILES, {})), maxFileSize: (5_000_000), validate: (__VLS_unwrap(rejectSameName, {})),
        }));
        const __VLS_33 = __VLS_32({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onReject': {} },
            ref: "upload",
            ...(field),
            modelValue: (__VLS_unwrap(files, {})),
            name: "assets",
            accept: ".pdf,.png,.svg",
            maxFiles: (__VLS_unwrap(MAX_FILES, {})),
            maxFileSize: (5_000_000),
            validate: (__VLS_unwrap(rejectSameName, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        let __VLS_36;
        const __VLS_37 = {
            /** @type {typeof __VLS_36.'update:modelValue'} */
            'onUpdate:modelValue': (onFilesChange),
        };
        void __VLS_37;
        const __VLS_38 = {
            /** @type {typeof __VLS_36.reject} */
            onReject: (onReject),
        };
        void __VLS_38;
        var __VLS_34;
        var __VLS_35;
        {
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_34.slots);
            const [{ entries, remaining }] = __VLS_vSlot(__VLS_nonNull(__VLS_39));
            let __VLS_40;
            /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
            GhostFileUploadDropzone;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
            // @ts-ignore
            }));
            const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
            var __VLS_43;
            {
                const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
                const [{ dragging }] = __VLS_vSlot(__VLS_nonNull(__VLS_45));
                __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                (dragging ? 'Drop files to attach' : 'Drag and drop files');
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (remaining === 0
                    ? 'All 3 slots are used. Remove a file to add another.'
                    : `${String(remaining)} of 3 slots left.`);
                let __VLS_46;
                /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
                GhostFileUploadTrigger;
                // @ts-ignore
                const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
                // @ts-ignore
                }));
                const __VLS_48 = __VLS_47({}, ...__VLS_functionalComponentArgsRest(__VLS_47));
                var __VLS_49;
                const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
                // @ts-ignore
                [files, MAX_FILES, rejectSameName,];
                // @ts-ignore
                [];
            }
            if (entries.length > 0) {
                let __VLS_52;
                /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
                GhostFileUploadList;
                // @ts-ignore
                const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                    // @ts-ignore
                    'aria-label': "Attached assets",
                }));
                const __VLS_54 = __VLS_53({
                    'aria-label': "Attached assets",
                }, ...__VLS_functionalComponentArgsRest(__VLS_53));
                var __VLS_55;
                const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
                const __VLS_58 = __VLS_tryAsConstant((entries));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_58))) {
                    let __VLS_59;
                    /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
                    GhostFileUploadItem;
                    // @ts-ignore
                    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
                        // @ts-ignore
                        key: (entry.id), file: (entry.file),
                    }));
                    const __VLS_61 = __VLS_60({
                        key: (entry.id),
                        file: (entry.file),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
                    var __VLS_62;
                    const { default: __VLS_64 } = __VLS_nonNull(__VLS_62.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "upload-form__filename" },
                    });
                    /** @type {__VLS_StyleScopedClasses['upload-form__filename']} */ ;
                    (entry.file.name);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "upload-form__filesize" },
                    });
                    /** @type {__VLS_StyleScopedClasses['upload-form__filesize']} */ ;
                    (formatSize(entry.file.size));
                    let __VLS_65;
                    /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
                    GhostFileUploadItemRemove;
                    // @ts-ignore
                    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
                    // @ts-ignore
                    }));
                    const __VLS_67 = __VLS_66({}, ...__VLS_functionalComponentArgsRest(__VLS_66));
                    var __VLS_68;
                    const { default: __VLS_70 } = __VLS_nonNull(__VLS_68.slots);
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    let __VLS_71;
    /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
        // @ts-ignore
        as: "div", ...{ class: "upload-form__errors" },
    }));
    const __VLS_73 = __VLS_72({
        as: "div",
        ...{ class: "upload-form__errors" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_72));
    /** @type {__VLS_StyleScopedClasses['upload-form__errors']} */ ;
    var __VLS_74;
    const { default: __VLS_76 } = __VLS_nonNull(__VLS_74.slots);
    const __VLS_77 = __VLS_tryAsConstant((errors.value));
    for (const [message, index] of __VLS_vFor(__VLS_nonNull(__VLS_77))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            key: (`${index}-${message}`),
        });
        (message);
        // @ts-ignore
        [errors,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    {
        const { footer: __VLS_78 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "upload-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['upload-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "upload-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['upload-form__status']} */ ;
        if (submitted.value) {
            (submitted.value.length);
            (submitted.value.length === 1 ? 'file' : 'files');
            (submitted.value.join(', '));
        }
        else {
        }
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
            // @ts-ignore
            type: "submit", ...{ class: "upload-form__action" },
        }));
        const __VLS_81 = __VLS_80({
            type: "submit",
            ...{ class: "upload-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_80));
        /** @type {__VLS_StyleScopedClasses['upload-form__action']} */ ;
        var __VLS_82;
        const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
        // @ts-ignore
        [submitted, submitted, submitted, submitted,];
        // @ts-ignore
        [];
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
