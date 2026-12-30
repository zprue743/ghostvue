import { GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/vue';
// There is no built-in deduplication: identity is the File object, and the
// same file chosen twice is two File objects. Compare name, size, and
// lastModified against the current list plus earlier files of this batch.
const rejectDuplicates = (file, { files }) => files.some((existing) => existing.name === file.name &&
    existing.size === file.size &&
    existing.lastModified === file.lastModified)
    ? 'It is already in the list'
    : null;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        validate: (__VLS_unwrap(rejectDuplicates, {})),
    }));
    const __VLS_2 = __VLS_1({
        validate: (__VLS_unwrap(rejectDuplicates, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries, rejections }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        }));
        const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        // @ts-ignore
        [rejectDuplicates,];
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            'aria-label': "Selected files",
        }));
        const __VLS_14 = __VLS_13({
            'aria-label': "Selected files",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const __VLS_18 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_21 = __VLS_20({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            (' ');
            let __VLS_25;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            }));
            const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
            var __VLS_28;
            const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        const __VLS_31 = __VLS_tryAsConstant((rejections));
        for (const [rejection] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (rejection.message),
            });
            (rejection.message);
            // @ts-ignore
            [];
        }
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
