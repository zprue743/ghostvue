import { useTemplateRef } from 'vue';
import { GhostField, GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostTextarea, } from '@ghostvue/themes';
const upload = useTemplateRef('upload');
function onPaste(event) {
    const data = event.clipboardData;
    // Spreadsheets and word processors copy text together with a picture of it.
    // That text belongs in the field, so only a paste without text adds files.
    if (!data?.files.length || data.types.includes('text/plain'))
        return;
    event.preventDefault();
    upload.value?.addFiles(data.files);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onPaste: (onPaste) },
        ...{ onSubmit: () => { } },
        ...{ class: "paste-files" },
        'aria-label': "Reply to ticket",
    });
    /** @type {__VLS_StyleScopedClasses['paste-files']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Reply",
    }));
    const __VLS_2 = __VLS_1({
        label: "Reply",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...(control), rows: (3),
        }));
        const __VLS_8 = __VLS_7({
            ...(control),
            rows: (3),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    }
    let __VLS_11;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new __VLS_11({
        // @ts-ignore
        ref: "upload", accept: "image/*", name: "screenshots", 'aria-describedby': "paste-files-hint",
    }));
    const __VLS_13 = __VLS_12({
        ref: "upload",
        accept: "image/*",
        name: "screenshots",
        'aria-describedby': "paste-files-hint",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    var __VLS_14;
    {
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
        const [{ entries, rejections }] = __VLS_vSlot(__VLS_nonNull(__VLS_16));
        let __VLS_17;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        }));
        const __VLS_19 = __VLS_18({}, ...__VLS_functionalComponentArgsRest(__VLS_18));
        var __VLS_20;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: "paste-files-hint",
            ...{ class: "paste-files__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['paste-files__hint']} */ ;
        const __VLS_23 = __VLS_tryAsConstant((rejections));
        for (const [{ file, message }] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (file.name),
            });
            (message);
        }
        let __VLS_24;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            'aria-label': "Screenshots",
        }));
        const __VLS_26 = __VLS_25({
            'aria-label': "Screenshots",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        const __VLS_30 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_30))) {
            let __VLS_31;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_33 = __VLS_32({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_32));
            var __VLS_34;
            const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            let __VLS_37;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
            // @ts-ignore
            }));
            const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
            var __VLS_40;
            const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
