import { ref, shallowRef } from 'vue';
import { GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostPromptComposer, GhostPromptComposerInput, GhostPromptComposerStop, GhostPromptComposerSubmit, } from '@ghostvue/vue';
const draft = ref('');
const files = shallowRef([]);
const replying = ref(false);
const last = ref('Nothing sent yet.');
function send({ text, files }) {
    last.value = `Sent "${text.trim()}" with ${String(files.length)} files.`;
    replying.value = true;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(replying, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['composer-plain__form']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-plain']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-plain']} */ ;
    /** @type {__VLS_StyleScopedClasses['composer-plain__tools']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "composer-plain" },
    });
    /** @type {__VLS_StyleScopedClasses['composer-plain']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostPromptComposer | typeof GhostPromptComposer} */
    GhostPromptComposer;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onSend': {} }, ...{ 'onStop': {} }, modelValue: (__VLS_unwrap(draft, {})), files: (__VLS_unwrap(files, {})), ...{ class: "composer-plain__form" }, attachments: true, busy: (replying.value), messages: ({ send: 'Ask' }),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onSend': {} },
        ...{ 'onStop': {} },
        modelValue: (__VLS_unwrap(draft, {})),
        files: (__VLS_unwrap(files, {})),
        ...{ class: "composer-plain__form" },
        attachments: true,
        busy: (replying.value),
        messages: ({ send: 'Ask' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.send} */
        onSend: (send),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.stop} */
        onStop: (...[$event]) => {
            void $event;
            return (replying.value = false);
            // @ts-ignore
            [draft, files, replying, replying,];
        },
    };
    void __VLS_7;
    /** @type {__VLS_StyleScopedClasses['composer-plain__form']} */ ;
    var __VLS_3;
    var __VLS_4;
    {
        const { default: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
        GhostFileUploadDropzone;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            clickToOpen: (false),
        }));
        const __VLS_11 = __VLS_10({
            clickToOpen: (false),
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            'aria-label': "Attachments",
        }));
        const __VLS_17 = __VLS_16({
            'aria-label': "Attachments",
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        var __VLS_18;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
        const __VLS_21 = __VLS_tryAsConstant((entries));
        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
            let __VLS_22;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
                // @ts-ignore
                key: (entry.id), file: (entry.file),
            }));
            const __VLS_24 = __VLS_23({
                key: (entry.id),
                file: (entry.file),
            }, ...__VLS_functionalComponentArgsRest(__VLS_23));
            var __VLS_25;
            const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
            (entry.file.name);
            let __VLS_28;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            }));
            const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
            var __VLS_31;
            const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostPromptComposerInput} */
        GhostPromptComposerInput;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            'aria-label': "Question",
        }));
        const __VLS_36 = __VLS_35({
            'aria-label': "Question",
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "composer-plain__tools" },
        });
        /** @type {__VLS_StyleScopedClasses['composer-plain__tools']} */ ;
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
        let __VLS_45;
        /** @ts-ignore @type { | typeof GhostPromptComposerStop} */
        GhostPromptComposerStop;
        // @ts-ignore
        const __VLS_46 = __VLS_asFunctionalComponent1(__VLS_45, new __VLS_45({
        // @ts-ignore
        }));
        const __VLS_47 = __VLS_46({}, ...__VLS_functionalComponentArgsRest(__VLS_46));
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostPromptComposerSubmit} */
        GhostPromptComposerSubmit;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        }));
        const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
    });
    (__VLS_unwrap(last, {}));
    // @ts-ignore
    [last,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
