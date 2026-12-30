import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostField, GhostFieldError, GhostFileUpload, GhostFileUploadDropzone, GhostFileUploadTrigger, GhostTextarea, } from '@ghostvue/themes';
import { LARGEST_THEME } from './read-theme';
const { defineProps, } = {};
const props = defineProps();
const open = ref(false);
const text = ref('');
/** Why the last file or text did not open, and which of the two it was. */
const problem = ref();
const field = useTemplateRef('field');
function start(next) {
    if (!next)
        return;
    text.value = '';
    problem.value = undefined;
}
async function read(from, source) {
    // Emptied first, so that the same problem twice is said twice.
    problem.value = undefined;
    const message = await props.studio.openTheme(source);
    // Someone who closed this meanwhile sees the theme, or nothing new.
    if (!open.value)
        return;
    if (message === undefined) {
        open.value = false;
        return;
    }
    problem.value = { from, message };
    if (from === 'text') {
        await nextTick();
        field.value?.querySelector('textarea')?.focus();
    }
}
function refuseFile(message) {
    problem.value = { from: 'file', message };
}
async function readFile([file]) {
    if (!file)
        return;
    if (file.size > LARGEST_THEME) {
        refuseFile('This is too large for a theme.');
        return;
    }
    let source;
    try {
        source = await file.text();
    }
    catch {
        refuseFile('Your browser could not read this file. Choose it again.');
        return;
    }
    await read('file', source);
}
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(problem, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(open, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(open, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.'update:open'} */
        'onUpdate:open': (start),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral", size: "sm",
    }));
    const __VLS_10 = __VLS_9({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [open, GhostButton,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
    // @ts-ignore
    }));
    const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "theme-open" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "theme-open" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['theme-open']} */ ;
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
    // @ts-ignore
    }));
    const __VLS_33 = __VLS_32({}, ...__VLS_functionalComponentArgsRest(__VLS_32));
    var __VLS_34;
    const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
    // @ts-ignore
    [];
    let __VLS_37;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        label: "File from Theme Studio", invalid: (problem.value?.from === 'file'),
    }));
    const __VLS_39 = __VLS_38({
        label: "File from Theme Studio",
        invalid: (problem.value?.from === 'file'),
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    var __VLS_40;
    {
        const { default: __VLS_42 } = __VLS_nonNull(__VLS_40.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_42));
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
        GhostFileUpload;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, ...{ 'onReject': {} }, ...(control), accept: ".css,.json", maxFiles: (1), modelValue: ([]),
        }));
        const __VLS_45 = __VLS_44({
            ...{ 'onUpdate:modelValue': {} },
            ...{ 'onReject': {} },
            ...(control),
            accept: ".css,.json",
            maxFiles: (1),
            modelValue: ([]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        let __VLS_48;
        const __VLS_49 = {
            /** @type {typeof __VLS_48.'update:modelValue'} */
            'onUpdate:modelValue': (readFile),
        };
        void __VLS_49;
        const __VLS_50 = {
            /** @type {typeof __VLS_48.reject} */
            onReject: (...[$event]) => {
                void $event;
                return (refuseFile('Choose one file that ends with .css or .json.'));
                // @ts-ignore
                [problem,];
            },
        };
        void __VLS_50;
        var __VLS_46;
        var __VLS_47;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_46.slots);
        let __VLS_52;
        /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
        GhostFileUploadDropzone;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
        // @ts-ignore
        }));
        const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
        var __VLS_55;
        const { default: __VLS_57 } = __VLS_nonNull(__VLS_55.slots);
        let __VLS_58;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_59 = __VLS_asFunctionalComponent1(__VLS_58, new __VLS_58({
        // @ts-ignore
        }));
        const __VLS_60 = __VLS_59({}, ...__VLS_functionalComponentArgsRest(__VLS_59));
        var __VLS_61;
        const { default: __VLS_63 } = __VLS_nonNull(__VLS_61.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        if (problem.value?.from === 'file') {
            let __VLS_64;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_65 = __VLS_asFunctionalComponent1(__VLS_64, new __VLS_64({
                // @ts-ignore
                role: "alert",
            }));
            const __VLS_66 = __VLS_65({
                role: "alert",
            }, ...__VLS_functionalComponentArgsRest(__VLS_65));
            var __VLS_67;
            const { default: __VLS_69 } = __VLS_nonNull(__VLS_67.slots);
            (problem.value.message);
            // @ts-ignore
            [problem, problem,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (...[$event]) => {
                void $event;
                return (read('text', __VLS_unwrap(text, {})));
                // @ts-ignore
                [text,];
            } },
        ref: "field",
        ...{ class: "theme-open__paste" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-open__paste']} */ ;
    let __VLS_70;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
        // @ts-ignore
        label: "CSS, JSON or a link", error: (problem.value?.from === 'text' ? problem.value.message : ''),
    }));
    const __VLS_72 = __VLS_71({
        label: "CSS, JSON or a link",
        error: (problem.value?.from === 'text' ? problem.value.message : ''),
    }, ...__VLS_functionalComponentArgsRest(__VLS_71));
    var __VLS_73;
    {
        const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
        const [{ control }] = __VLS_vSlot(__VLS_nonNull(__VLS_75));
        let __VLS_76;
        /** @ts-ignore @type { | typeof GhostTextarea} */
        GhostTextarea;
        // @ts-ignore
        const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            ...(control), modelValue: (__VLS_unwrap(text, {})), rows: (4), autocapitalize: "off", autocomplete: "off", spellcheck: "false",
        }));
        const __VLS_78 = __VLS_77({
            ...(control),
            modelValue: (__VLS_unwrap(text, {})),
            rows: (4),
            autocapitalize: "off",
            autocomplete: "off",
            spellcheck: "false",
        }, ...__VLS_functionalComponentArgsRest(__VLS_77));
        // @ts-ignore
        [problem, problem, text,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "theme-open__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['theme-open__actions']} */ ;
    let __VLS_81;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral",
    }));
    const __VLS_83 = __VLS_82({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "soft",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_82));
    var __VLS_84;
    const { default: __VLS_86 } = __VLS_nonNull(__VLS_84.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_87;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
        // @ts-ignore
        type: "submit",
    }));
    const __VLS_89 = __VLS_88({
        type: "submit",
    }, ...__VLS_functionalComponentArgsRest(__VLS_88));
    var __VLS_90;
    const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
