import { shallowRef } from 'vue';
import { GhostFileUpload, GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/vue';
// v-model applies each update synchronously, which controlled parents must do:
// every intake is computed against the current prop.
const files = shallowRef([]);
const disabled = shallowRef(false);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(files, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (__VLS_unwrap(disabled, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (files.value), disabled: (__VLS_unwrap(disabled, {})),
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (files.value),
        disabled: (__VLS_unwrap(disabled, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries, clear }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
        GhostFileUploadDropzone;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            dataTestid: "dropzone",
        }));
        const __VLS_8 = __VLS_7({
            dataTestid: "dropzone",
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        }));
        const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        // @ts-ignore
        [disabled, disabled, files,];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            'data-testid': "count",
        });
        (files.value.length);
        let __VLS_18;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            'aria-label': "Selected files",
        }));
        const __VLS_20 = __VLS_19({
            'aria-label': "Selected files",
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        var __VLS_21;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        const __VLS_24 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_27 = __VLS_26({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            (' ');
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            }));
            const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
            // @ts-ignore
            [files,];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        if (files.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (clear) },
                type: "button",
            });
        }
        // @ts-ignore
        [files,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
