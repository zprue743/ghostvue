import { computed, onBeforeUnmount, ref, shallowReactive, shallowRef, useId, watch, } from 'vue';
import { GhostButton, GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerSubmit, } from '@ghostvue/themes';
const waitingId = useId();
const files = shallowRef([]);
const uploads = shallowReactive(new Map());
const timers = new Map();
const sent = ref([]);
/** The second upload fails once, so you can see Retry. */
let started = 0;
function upload(file) {
    started += 1;
    const result = started === 2 ? 'failed' : 'done';
    uploads.set(file, 'uploading');
    timers.set(file, setTimeout(() => {
        uploads.set(file, result);
    }, 600));
}
// The draft says which uploads are needed: a new file starts one, and a file
// that was removed cancels its own.
watch(files, (current) => {
    for (const file of current) {
        if (!uploads.has(file))
            upload(file);
    }
    for (const file of uploads.keys()) {
        if (current.includes(file))
            continue;
        clearTimeout(timers.get(file));
        timers.delete(file);
        uploads.delete(file);
    }
});
onBeforeUnmount(() => {
    for (const timer of timers.values())
        clearTimeout(timer);
});
const waiting = computed(() => {
    const states = [...uploads.values()];
    if (states.includes('failed'))
        return 'Retry or remove the failed file.';
    if (states.includes('uploading'))
        return 'Waiting for the upload.';
    return '';
});
function send(draft) {
    sent.value.push({
        text: draft.text.trim(),
        names: draft.files.map((file) => file.name),
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sent, {});
    __VLS_withDotValue(waiting, {});
    __VLS_withDotValue(uploads, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['composer-files__sent']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-files__errors']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-files__sent']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-files__errors']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-files__waiting']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-files" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-files']} */ ;
    if (sent.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "composer-files__sent" },
            'aria-label': "Sent",
        });
        /** @type {__VLS_StyleScopedClasses['composer-files__sent']} */ ;
        const __VLS_0 = __VLS_tryAsConstant((sent.value));
        for (const [message, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (index),
            });
            (message.text);
            const __VLS_1 = __VLS_tryAsConstant((message.names));
            for (const [name] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    key: (name),
                });
                (name);
                // @ts-ignore
                [sent, sent,];
            }
            // @ts-ignore
            [];
        }
    }
    let __VLS_2;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
        // @ts-ignore
        ...{ 'onSend': {} }, files: (__VLS_unwrap(files, {})), attachments: true, accept: "image/*,.pdf,.txt", maxFiles: (4), maxFileSize: (5_000_000), submitDisabled: (waiting.value !== ''),
    }));
    const __VLS_4 = __VLS_3({
        ...{ 'onSend': {} },
        files: (__VLS_unwrap(files, {})),
        attachments: true,
        accept: "image/*,.pdf,.txt",
        maxFiles: (4),
        maxFileSize: (5_000_000),
        submitDisabled: (waiting.value !== ''),
    }, ...__VLS_functionalComponentArgsRest(__VLS_3));
    let __VLS_7;
    const __VLS_8 = {
        /** @type {typeof __VLS_7.send} */
        onSend: (send),
    };
    void __VLS_8;
    var __VLS_5;
    var __VLS_6;
    {
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_5.slots);
        const [{ entries, rejections }] = __VLS_vSlot(__VLS_nonNull(__VLS_9));
        let __VLS_10;
        /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
        GhostFileUploadDropzone;
        // @ts-ignore
        const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
            // @ts-ignore
            clickToOpen: (false), ...{ class: "composer-files__drop" },
        }));
        const __VLS_12 = __VLS_11({
            clickToOpen: (false),
            ...{ class: "composer-files__drop" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_11));
        /** @type {__VLS_StyleScopedClasses['composer-files__drop']} */ ;
        var __VLS_13;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            'aria-label': "Attachments",
        }));
        const __VLS_18 = __VLS_17({
            'aria-label': "Attachments",
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        const __VLS_22 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
            let __VLS_23;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_25 = __VLS_24({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            var __VLS_26;
            const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (entry.file.name);
            if (uploads.value.get(entry.file) === 'uploading') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "composer-files__note" },
                });
                /** @type {__VLS_StyleScopedClasses['composer-files__note']} */ ;
            }
            else if (uploads.value.get(entry.file) === 'failed') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "composer-files__note" },
                });
                /** @type {__VLS_StyleScopedClasses['composer-files__note']} */ ;
                let __VLS_29;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                    // @ts-ignore
                    ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`Retry ${entry.file.name}`),
                }));
                const __VLS_31 = __VLS_30({
                    ...{ 'onClick': {} },
                    size: "sm",
                    variant: "outline",
                    tone: "neutral",
                    'aria-label': (`Retry ${entry.file.name}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_30));
                let __VLS_34;
                const __VLS_35 = {
                    /** @type {typeof __VLS_34.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!!(uploads.value.get(entry.file) === 'uploading'))
                            throw 0;
                        if (!(uploads.value.get(entry.file) === 'failed'))
                            throw 0;
                        return (upload(entry.file));
                        // @ts-ignore
                        [files, waiting, uploads, uploads,];
                    },
                };
                void __VLS_35;
                var __VLS_32;
                var __VLS_33;
                const { default: __VLS_36 } = __VLS_nonNull(__VLS_32.slots);
                // @ts-ignore
                [];
            }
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
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostPromptComposerInput} */
        GhostPromptComposerInput;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            'aria-label': "Message", placeholder: "Ask, or paste a screenshot", enterkeyhint: "send",
        }));
        const __VLS_45 = __VLS_44({
            'aria-label': "Message",
            placeholder: "Ask, or paste a screenshot",
            enterkeyhint: "send",
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        // @ts-ignore
        [];
        if (rejections.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "composer-files__errors" },
            });
            /** @type {__VLS_StyleScopedClasses['composer-files__errors']} */ ;
            const __VLS_48 = __VLS_tryAsConstant((rejections));
            for (const [rejection, index] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (index),
                });
                (rejection.message);
                // @ts-ignore
                [];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "composer-files__tools" },
        });
        /** @type {__VLS_StyleScopedClasses['composer-files__tools']} */ ;
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (__VLS_unwrap(waitingId, {})),
            ...{ class: "composer-files__waiting" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['composer-files__waiting']} */ ;
        (waiting.value);
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
        GhostPromptComposerSubmit;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
            // @ts-ignore
            'aria-describedby': (__VLS_unwrap(waitingId, {})),
        }));
        const __VLS_57 = __VLS_56({
            'aria-describedby': (__VLS_unwrap(waitingId, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_56));
        // @ts-ignore
        [waiting, waitingId, waitingId,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
