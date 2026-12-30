import { defineComponent, h, onMounted, shallowRef, watch, } from 'vue';
import { GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, } from '@ghostvue/themes';
import { GhostIcon } from '@ghostvue/vue';
const files = shallowRef([
    new File([
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#3b5bdb"/><circle cx="12" cy="12" r="6" fill="#fff"/></svg>',
    ], 'logo.svg', { type: 'image/svg+xml' }),
    new File(['Kickoff on Monday'], 'notes.txt', { type: 'text/plain' }),
]);
const FilePreview = defineComponent({
    props: { file: { type: Object, required: true } },
    setup(props) {
        const url = shallowRef('');
        // In the browser only: the server has nothing to show and never unmounts.
        onMounted(() => {
            watch(() => props.file, (file, _previous, onCleanup) => {
                url.value = '';
                if (!file.type.startsWith('image/'))
                    return;
                const created = URL.createObjectURL(file);
                url.value = created;
                // Runs when the file changes and when the item goes away. Until then
                // the browser keeps the whole file in memory.
                onCleanup(() => {
                    URL.revokeObjectURL(created);
                });
            }, { immediate: true });
        });
        return () => url.value
            ? h('img', {
                class: 'preview-files__image',
                src: url.value,
                // The file name stands next to it.
                alt: '',
                // Not every browser shows every format, such as HEIC.
                onError: () => {
                    url.value = '';
                },
            })
            : h(GhostIcon, {
                class: 'preview-files__image',
                path: ['M6 3h8l4 4v14H6z', 'M14 3v4h4'],
            });
    },
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['preview-files']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(files, {})), ...{ class: "preview-files" }, name: "files",
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(files, {})),
        ...{ class: "preview-files" },
        name: "files",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['preview-files']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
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
        [files,];
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            'aria-label': "Chosen files",
        }));
        const __VLS_14 = __VLS_13({
            'aria-label': "Chosen files",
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
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "preview-files__name" },
            });
            /** @type {__VLS_StyleScopedClasses['preview-files__name']} */ ;
            let __VLS_25;
            /** @ts-ignore @type { | typeof FilePreview} */
            FilePreview;
            // @ts-ignore
            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                // @ts-ignore
                file: (entry.file),
            }));
            const __VLS_27 = __VLS_26({
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            (entry.file.name);
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            }));
            const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
            var __VLS_33;
            const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
