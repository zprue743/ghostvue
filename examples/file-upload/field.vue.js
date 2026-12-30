import { shallowRef } from 'vue';
import { GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostFileUpload, GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/vue';
const files = shallowRef([]);
// Visible error text: the live region alone does not satisfy WCAG 3.3.1.
const rejected = shallowRef([]);
function onFilesChange(next) {
    files.value = next;
    rejected.value = [];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(rejected, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        invalid: (rejected.value.length > 0),
    }));
    const __VLS_2 = __VLS_1({
        invalid: (rejected.value.length > 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [rejected,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    // @ts-ignore
    [];
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    {
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_23));
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
        GhostFileUpload;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onReject': {} }, ...(field), modelValue: (__VLS_unwrap(files, {})), accept: ".pdf,application/pdf", maxFileSize: (5_000_000), name: "attachments",
        }));
        const __VLS_26 = __VLS_25({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onReject': {} },
            ...(field),
            modelValue: (__VLS_unwrap(files, {})),
            accept: ".pdf,application/pdf",
            maxFileSize: (5_000_000),
            name: "attachments",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        let __VLS_29;
        const __VLS_30 = {
            /** @type {typeof __VLS_29.'update:modelValue'} */
            'onUpdate:modelValue': (onFilesChange),
        };
        void __VLS_30;
        const __VLS_31 = {
            /** @type {typeof __VLS_29.reject} */
            onReject: (...[$event]) => {
                void $event;
                return (rejected.value = $event);
                // @ts-ignore
                [rejected, files,];
            },
        };
        void __VLS_31;
        var __VLS_27;
        var __VLS_28;
        {
            const { default: __VLS_32 } = __VLS_nonNull(__VLS_27.slots);
            const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_32));
            let __VLS_33;
            /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
            GhostFileUploadDropzone;
            // @ts-ignore
            const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
            // @ts-ignore
            }));
            const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
            var __VLS_36;
            const { default: __VLS_38 } = __VLS_nonNull(__VLS_36.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
            let __VLS_39;
            /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
            GhostFileUploadTrigger;
            // @ts-ignore
            const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
            // @ts-ignore
            }));
            const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
            var __VLS_42;
            const { default: __VLS_44 } = __VLS_nonNull(__VLS_42.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            let __VLS_45;
            /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
            GhostFileUploadList;
            // @ts-ignore
            const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
                // @ts-ignore
                'aria-label': "Attached files",
            }));
            const __VLS_47 = __VLS_46({
                'aria-label': "Attached files",
            }, ...__VLS_functionalComponentArgsRest(__VLS_46));
            var __VLS_48;
            const { default: __VLS_50 } = __VLS_nonNull(__VLS_48.slots);
            const __VLS_51 = __VLS_tryAsConstant((entries));
            for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_51))) {
                let __VLS_52;
                /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
                GhostFileUploadItem;
                // @ts-ignore
                const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
                    // @ts-ignore
                    key: (entry.id), file: (entry.file),
                }));
                const __VLS_54 = __VLS_53({
                    key: (entry.id),
                    file: (entry.file),
                }, ...__VLS_functionalComponentArgsRest(__VLS_53));
                var __VLS_55;
                const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (entry.file.name);
                (' ');
                let __VLS_58;
                /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
                GhostFileUploadItemRemove;
                // @ts-ignore
                const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
                // @ts-ignore
                }));
                const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
                var __VLS_61;
                const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
                // @ts-ignore
                [];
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
    }
    let __VLS_64;
    /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
    GhostFieldError;
    // @ts-ignore
    const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
    // @ts-ignore
    }));
    const __VLS_66 = __VLS_65({}, ...__VLS_functionalComponentArgsRest(__VLS_65));
    var __VLS_67;
    const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
    const __VLS_70 = __VLS_tryAsConstant((rejected.value));
    for (const [rejection] of __VLS_vFor(__VLS_nonNull(__VLS_70))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (rejection.message),
        });
        (rejection.message);
        (' ');
        // @ts-ignore
        [rejected,];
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
