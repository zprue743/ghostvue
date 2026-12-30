import { nextTick, useTemplateRef } from 'vue';
import { GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/vue';
const removeButtons = useTemplateRef('removeButtons');
// The trigger turns itself off with a file, so focus moves to Remove.
async function onFiles(files) {
    if (files.length === 0)
        return;
    await nextTick();
    removeButtons.value?.[0]?.focus();
}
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
        ...{ 'onUpdate:modelValue': {} }, accept: "image/*", maxFiles: (1),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:modelValue': {} },
        accept: "image/*",
        maxFiles: (1),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:modelValue'} */
        'onUpdate:modelValue': (onFiles),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    {
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries, remaining }] = __VLS_vSlot(__VLS_nonNull(__VLS_7));
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            disabled: (remaining === 0),
        }));
        const __VLS_10 = __VLS_9({
            disabled: (remaining === 0),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            'aria-label': "Avatar",
        }));
        const __VLS_16 = __VLS_15({
            'aria-label': "Avatar",
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        const __VLS_20 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
            let __VLS_21;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_23 = __VLS_22({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_22));
            var __VLS_24;
            const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            (' ');
            let __VLS_27;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                // @ts-ignore
                ref: "removeButtons",
            }));
            const __VLS_29 = __VLS_28({
                ref: "removeButtons",
            }, ...__VLS_functionalComponentArgsRest(__VLS_28));
            var __VLS_30;
            const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
