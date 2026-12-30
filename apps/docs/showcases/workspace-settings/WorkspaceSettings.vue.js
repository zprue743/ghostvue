import { computed, nextTick, onBeforeUnmount, reactive, ref, shallowRef, useId, } from 'vue';
import { GhostForm, } from '@ghostvue/vue';
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostCombobox, GhostComboboxContent, GhostComboboxEmpty, GhostComboboxInput, GhostComboboxOption, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostFileUpload, GhostFileUploadDropzone, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostInlineAlert, GhostInput, GhostNumberInput, GhostRadioGroup, GhostRadioGroupItem, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, GhostSwitch, GhostTagsInput, GhostTextarea, useGhostToast, } from '@ghostvue/themes';
import { alertTopics, channels, cloneSettings, defaultSettings, descriptionMaxLength, fieldLabels, memberCount, regions, roles, seatLimitMax, sendSettings, settingsSchema, } from './settings';
import './workspace-settings.css';
const { toast } = useGhostToast();
const prefix = useId();
/*
 * The form edits `values`; `saved` is what the last successful save stored
 * (the defaults until then). Reset copies `saved` back, so it discards
 * unsaved edits rather than wiping settings that were already saved.
 */
const saved = shallowRef(defaultSettings());
const values = reactive(cloneSettings(saved.value));
// Logo files are not settings text, so they sit outside the schema; the
// upload reports its own rejections (wrong type, too large) in the field.
// The saved logo is kept beside `saved` so Reset restores it too.
const logo = shallowRef([]);
const savedLogo = shallowRef([]);
const logoRejections = shallowRef([]);
/*
 * One polite live region that exists from first render, so its text change
 * is announced. Focus moves to the first invalid field at the same time,
 * which reads that field's own error; this adds how many fields still need
 * attention, which the focused field alone cannot say.
 */
const announcement = ref('');
const showSummary = ref(false);
const descriptionLength = computed(() => values.description.trim().length);
function fieldCount(count) {
    return `${String(count)} ${count === 1 ? 'field needs' : 'fields need'} attention`;
}
/** Errors in screen order, for the summary above the form actions. */
function summaryItems(fieldErrors) {
    return Object.keys(fieldLabels).flatMap((path) => {
        const message = fieldErrors[path]?.[0];
        return message ? [{ path, label: fieldLabels[path] ?? path, message }] : [];
    });
}
async function announce(message) {
    // Clear first so the same count is announced again on a repeat submit.
    announcement.value = '';
    await nextTick();
    announcement.value = message;
}
function onInvalid({ fieldErrors, }) {
    showSummary.value = true;
    const count = summaryItems(fieldErrors).length;
    void announce(`Settings not saved. ${fieldCount(count)}.`);
}
/*
 * The save in flight, if any. Reset and leaving the page cancel it, so a save
 * the reader discarded can never land afterwards and overwrite the restored
 * values or announce "Settings saved".
 */
let saving;
function cancelSave() {
    saving?.abort();
    saving = undefined;
}
/** Stores the validated `output`, not whatever is typed while the save runs. */
async function save({ output, setFormErrors }) {
    const request = new AbortController();
    saving = request;
    // The file list is replaced, never mutated, so keeping the array is enough.
    const submittedLogo = logo.value;
    try {
        await sendSettings(output, request.signal);
    }
    catch {
        if (request.signal.aborted)
            return;
        // The edits stay in the form, so Save settings tries again with them.
        setFormErrors(['The settings were not saved. Your changes are still here.']);
        void announce('Settings not saved. Your changes are still here.');
        return;
    }
    // Cancelled at the last moment, or by a request that ignores the signal.
    if (request.signal.aborted)
        return;
    saved.value = cloneSettings(output);
    savedLogo.value = submittedLogo;
    toast({
        title: 'Settings saved',
        description: `${output.name} is up to date.`,
    });
}
/**
 * `waitUntil` keeps the form submitting (and the Save button in its loading
 * state) until the save settles, and blocks a second submit meanwhile.
 */
function onSubmit(submit) {
    showSummary.value = false;
    announcement.value = '';
    cancelSave();
    submit.waitUntil(save(submit));
}
/** Runs after `reset()` clears the form's errors and tracking state. */
function onReset() {
    cancelSave();
    Object.assign(values, cloneSettings(saved.value));
    logo.value = savedLogo.value;
    logoRejections.value = [];
    showSummary.value = false;
    void announce('Changes discarded.');
}
onBeforeUnmount(cancelSave);
function onLogoChange(next) {
    logo.value = next;
    logoRejections.value = [];
}
/* Danger zone: a confirmation that names the workspace, then a sample toast. */
const deleteOpen = ref(false);
const deleteConfirmation = ref('');
const canDelete = computed(() => deleteConfirmation.value.trim() === saved.value.handle);
function setDeleteOpen(open) {
    deleteOpen.value = open;
    if (open)
        deleteConfirmation.value = '';
}
function confirmDelete() {
    if (!canDelete.value)
        return;
    deleteOpen.value = false;
    toast({
        title: 'Workspace not deleted',
        description: `Sample only: ${saved.value.name} stays in this demo.`,
    });
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(values, {});
    __VLS_withDotValue(logoRejections, {});
    __VLS_withDotValue(showSummary, {});
    __VLS_withDotValue(saved, {});
    __VLS_withDotValue(canDelete, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "settings-workspace" },
        'aria-labelledby': "settings-title",
    });
    /** @type {__VLS_StyleScopedClasses['settings-workspace']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "settings-workspace__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['settings-workspace__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "settings-title",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostForm | typeof GhostForm} */
    GhostForm;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onInvalid': {} }, ...{ 'onSubmit': {} }, ...{ 'onReset': {} }, ...{ class: "settings-form" }, schema: (__VLS_unwrap(settingsSchema, {})), values: (values.value), validateOn: "blur", 'aria-labelledby': "settings-title",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onInvalid': {} },
        ...{ 'onSubmit': {} },
        ...{ 'onReset': {} },
        ...{ class: "settings-form" },
        schema: (__VLS_unwrap(settingsSchema, {})),
        values: (values.value),
        validateOn: "blur",
        'aria-labelledby': "settings-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.invalid} */
        onInvalid: (onInvalid),
    };
    void __VLS_6;
    const __VLS_7 = {
        /** @type {typeof __VLS_5.submit} */
        onSubmit: (onSubmit),
    };
    void __VLS_7;
    const __VLS_8 = {
        /** @type {typeof __VLS_5.reset} */
        onReset: (onReset),
    };
    void __VLS_8;
    /** @type {__VLS_StyleScopedClasses['settings-form']} */ ;
    var __VLS_3;
    var __VLS_4;
    {
        const { default: __VLS_9 } = __VLS_nonNull(__VLS_3.slots);
        const [{ fieldErrors, formErrors, isSubmitting, reset }] = __VLS_vSlot(__VLS_nonNull(__VLS_9));
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "settings-section" },
            'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-profile`),
            role: "group",
        });
        /** @type {__VLS_StyleScopedClasses['settings-section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__intro" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__intro']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: (`${__VLS_unwrap(prefix, {})}-profile`),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__fields']} */ ;
        let __VLS_10;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
            // @ts-ignore
            name: "name", required: true,
        }));
        const __VLS_12 = __VLS_11({
            name: "name",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_11));
        var __VLS_13;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_13.slots);
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        }));
        const __VLS_18 = __VLS_17({}, ...__VLS_functionalComponentArgsRest(__VLS_17));
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        // @ts-ignore
        [settingsSchema, values, prefix, prefix,];
        let __VLS_22;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        }));
        const __VLS_24 = __VLS_23({}, ...__VLS_functionalComponentArgsRest(__VLS_23));
        var __VLS_25;
        {
            const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_27));
            let __VLS_28;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
                // @ts-ignore
                ...(field), modelValue: (values.value.name), autocomplete: "organization", block: true,
            }));
            const __VLS_30 = __VLS_29({
                ...(field),
                modelValue: (values.value.name),
                autocomplete: "organization",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_29));
            // @ts-ignore
            [values,];
        }
        let __VLS_33;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        }));
        const __VLS_35 = __VLS_34({}, ...__VLS_functionalComponentArgsRest(__VLS_34));
        // @ts-ignore
        [];
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            name: "handle", required: true,
        }));
        const __VLS_40 = __VLS_39({
            name: "handle",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        // @ts-ignore
        [];
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        }));
        const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        (values.value.handle.trim() || 'handle');
        // @ts-ignore
        [values,];
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
        // @ts-ignore
        }));
        const __VLS_58 = __VLS_57({}, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        {
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_61));
            let __VLS_62;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
                // @ts-ignore
                ...(field), modelValue: (values.value.handle), autocomplete: "off", spellcheck: "false", block: true,
            }));
            const __VLS_64 = __VLS_63({
                ...(field),
                modelValue: (values.value.handle),
                autocomplete: "off",
                spellcheck: "false",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_63));
            // @ts-ignore
            [values,];
        }
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        }));
        const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
        // @ts-ignore
        [];
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            name: "description",
        }));
        const __VLS_74 = __VLS_73({
            name: "description",
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        var __VLS_75;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
        // @ts-ignore
        }));
        const __VLS_80 = __VLS_79({}, ...__VLS_functionalComponentArgsRest(__VLS_79));
        var __VLS_81;
        const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
        // @ts-ignore
        [];
        let __VLS_84;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
        // @ts-ignore
        }));
        const __VLS_86 = __VLS_85({}, ...__VLS_functionalComponentArgsRest(__VLS_85));
        var __VLS_87;
        const { default: __VLS_89 } = __VLS_nonNull(__VLS_87.slots);
        (__VLS_unwrap(descriptionLength, {}));
        (__VLS_unwrap(descriptionMaxLength, {}));
        // @ts-ignore
        [descriptionLength, descriptionMaxLength,];
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
        // @ts-ignore
        }));
        const __VLS_92 = __VLS_91({}, ...__VLS_functionalComponentArgsRest(__VLS_91));
        var __VLS_93;
        {
            const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_95));
            let __VLS_96;
            /** @ts-ignore @type { | typeof GhostTextarea} */
            GhostTextarea;
            // @ts-ignore
            const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
                // @ts-ignore
                ...(field), modelValue: (values.value.description), rows: (3),
            }));
            const __VLS_98 = __VLS_97({
                ...(field),
                modelValue: (values.value.description),
                rows: (3),
            }, ...__VLS_functionalComponentArgsRest(__VLS_97));
            // @ts-ignore
            [values,];
        }
        let __VLS_101;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_102 = __VLS_asFunctionalComponent1(__VLS_101, new __VLS_101({
        // @ts-ignore
        }));
        const __VLS_103 = __VLS_102({}, ...__VLS_functionalComponentArgsRest(__VLS_102));
        // @ts-ignore
        [];
        let __VLS_106;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_107 = __VLS_asFunctionalComponent1(__VLS_106, new __VLS_106({
            // @ts-ignore
            invalid: (logoRejections.value.length > 0),
        }));
        const __VLS_108 = __VLS_107({
            invalid: (logoRejections.value.length > 0),
        }, ...__VLS_functionalComponentArgsRest(__VLS_107));
        var __VLS_109;
        const { default: __VLS_111 } = __VLS_nonNull(__VLS_109.slots);
        let __VLS_112;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_113 = __VLS_asFunctionalComponent1(__VLS_112, new __VLS_112({
        // @ts-ignore
        }));
        const __VLS_114 = __VLS_113({}, ...__VLS_functionalComponentArgsRest(__VLS_113));
        var __VLS_115;
        const { default: __VLS_117 } = __VLS_nonNull(__VLS_115.slots);
        // @ts-ignore
        [logoRejections,];
        let __VLS_118;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
        // @ts-ignore
        }));
        const __VLS_120 = __VLS_119({}, ...__VLS_functionalComponentArgsRest(__VLS_119));
        var __VLS_121;
        const { default: __VLS_123 } = __VLS_nonNull(__VLS_121.slots);
        // @ts-ignore
        [];
        let __VLS_124;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_125 = __VLS_asFunctionalComponent1(__VLS_124, new __VLS_124({
        // @ts-ignore
        }));
        const __VLS_126 = __VLS_125({}, ...__VLS_functionalComponentArgsRest(__VLS_125));
        var __VLS_127;
        {
            const { default: __VLS_129 } = __VLS_nonNull(__VLS_127.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_129));
            let __VLS_130;
            /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
            GhostFileUpload;
            // @ts-ignore
            const __VLS_131 = __VLS_asFunctionalComponent1(__VLS_130, new __VLS_130({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...{ 'onReject': {} }, ...(field), modelValue: (__VLS_unwrap(logo, {})), accept: ".png,.svg,image/png,image/svg+xml", maxFileSize: (1_000_000), maxFiles: (1),
            }));
            const __VLS_132 = __VLS_131({
                ...{ 'onUpdate:modelValue': {} },
                ...{ 'onReject': {} },
                ...(field),
                modelValue: (__VLS_unwrap(logo, {})),
                accept: ".png,.svg,image/png,image/svg+xml",
                maxFileSize: (1_000_000),
                maxFiles: (1),
            }, ...__VLS_functionalComponentArgsRest(__VLS_131));
            let __VLS_135;
            const __VLS_136 = {
                /** @type {typeof __VLS_135.'update:modelValue'} */
                'onUpdate:modelValue': (onLogoChange),
            };
            void __VLS_136;
            const __VLS_137 = {
                /** @type {typeof __VLS_135.reject} */
                onReject: (...[$event]) => {
                    void $event;
                    return (logoRejections.value = $event);
                    // @ts-ignore
                    [logoRejections, logo,];
                },
            };
            void __VLS_137;
            var __VLS_133;
            var __VLS_134;
            {
                const { default: __VLS_138 } = __VLS_nonNull(__VLS_133.slots);
                const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_138));
                let __VLS_139;
                /** @ts-ignore @type { | typeof GhostFileUploadDropzone | typeof GhostFileUploadDropzone} */
                GhostFileUploadDropzone;
                // @ts-ignore
                const __VLS_140 = __VLS_asFunctionalComponent1(__VLS_139, new __VLS_139({
                    // @ts-ignore
                    ...{ class: "settings-logo" },
                }));
                const __VLS_141 = __VLS_140({
                    ...{ class: "settings-logo" },
                }, ...__VLS_functionalComponentArgsRest(__VLS_140));
                /** @type {__VLS_StyleScopedClasses['settings-logo']} */ ;
                var __VLS_142;
                const { default: __VLS_144 } = __VLS_nonNull(__VLS_142.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                let __VLS_145;
                /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
                GhostFileUploadTrigger;
                // @ts-ignore
                const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
                // @ts-ignore
                }));
                const __VLS_147 = __VLS_146({}, ...__VLS_functionalComponentArgsRest(__VLS_146));
                var __VLS_148;
                const { default: __VLS_150 } = __VLS_nonNull(__VLS_148.slots);
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                let __VLS_151;
                /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
                GhostFileUploadList;
                // @ts-ignore
                const __VLS_152 = __VLS_asFunctionalComponent1(__VLS_151, new __VLS_151({
                    // @ts-ignore
                    'aria-label': "Logo file",
                }));
                const __VLS_153 = __VLS_152({
                    'aria-label': "Logo file",
                }, ...__VLS_functionalComponentArgsRest(__VLS_152));
                var __VLS_154;
                const { default: __VLS_156 } = __VLS_nonNull(__VLS_154.slots);
                const __VLS_157 = __VLS_tryAsConstant((entries));
                for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_157))) {
                    let __VLS_158;
                    /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
                    GhostFileUploadItem;
                    // @ts-ignore
                    const __VLS_159 = __VLS_asFunctionalComponent1(__VLS_158, new __VLS_158({
                        // @ts-ignore
                        key: (entry.id), file: (entry.file),
                    }));
                    const __VLS_160 = __VLS_159({
                        key: (entry.id),
                        file: (entry.file),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_159));
                    var __VLS_161;
                    const { default: __VLS_163 } = __VLS_nonNull(__VLS_161.slots);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                    (entry.file.name);
                    let __VLS_164;
                    /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
                    GhostFileUploadItemRemove;
                    // @ts-ignore
                    const __VLS_165 = __VLS_asFunctionalComponent1(__VLS_164, new __VLS_164({
                    // @ts-ignore
                    }));
                    const __VLS_166 = __VLS_165({}, ...__VLS_functionalComponentArgsRest(__VLS_165));
                    var __VLS_167;
                    const { default: __VLS_169 } = __VLS_nonNull(__VLS_167.slots);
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
        let __VLS_170;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_171 = __VLS_asFunctionalComponent1(__VLS_170, new __VLS_170({
        // @ts-ignore
        }));
        const __VLS_172 = __VLS_171({}, ...__VLS_functionalComponentArgsRest(__VLS_171));
        var __VLS_173;
        const { default: __VLS_175 } = __VLS_nonNull(__VLS_173.slots);
        const __VLS_176 = __VLS_tryAsConstant((logoRejections.value));
        for (const [rejection] of __VLS_vFor(__VLS_nonNull(__VLS_176))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (rejection.message),
            });
            (rejection.message);
            (' ');
            // @ts-ignore
            [logoRejections,];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-pair" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-pair']} */ ;
        let __VLS_177;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_178 = __VLS_asFunctionalComponent1(__VLS_177, new __VLS_177({
            // @ts-ignore
            name: "region", required: true,
        }));
        const __VLS_179 = __VLS_178({
            name: "region",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_178));
        var __VLS_180;
        const { default: __VLS_182 } = __VLS_nonNull(__VLS_180.slots);
        let __VLS_183;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_184 = __VLS_asFunctionalComponent1(__VLS_183, new __VLS_183({
        // @ts-ignore
        }));
        const __VLS_185 = __VLS_184({}, ...__VLS_functionalComponentArgsRest(__VLS_184));
        var __VLS_186;
        const { default: __VLS_188 } = __VLS_nonNull(__VLS_186.slots);
        // @ts-ignore
        [];
        let __VLS_189;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_190 = __VLS_asFunctionalComponent1(__VLS_189, new __VLS_189({
        // @ts-ignore
        }));
        const __VLS_191 = __VLS_190({}, ...__VLS_functionalComponentArgsRest(__VLS_190));
        var __VLS_192;
        {
            const { default: __VLS_194 } = __VLS_nonNull(__VLS_192.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_194));
            let __VLS_195;
            /** @ts-ignore @type { | typeof GhostCombobox | typeof GhostCombobox} */
            GhostCombobox;
            // @ts-ignore
            const __VLS_196 = __VLS_asFunctionalComponent1(__VLS_195, new __VLS_195({
                // @ts-ignore
                modelValue: (values.value.region),
            }));
            const __VLS_197 = __VLS_196({
                modelValue: (values.value.region),
            }, ...__VLS_functionalComponentArgsRest(__VLS_196));
            var __VLS_198;
            const { default: __VLS_200 } = __VLS_nonNull(__VLS_198.slots);
            let __VLS_201;
            /** @ts-ignore @type { | typeof GhostComboboxInput} */
            GhostComboboxInput;
            // @ts-ignore
            const __VLS_202 = __VLS_asFunctionalComponent1(__VLS_201, new __VLS_201({
                // @ts-ignore
                ...(field), placeholder: "Search regions",
            }));
            const __VLS_203 = __VLS_202({
                ...(field),
                placeholder: "Search regions",
            }, ...__VLS_functionalComponentArgsRest(__VLS_202));
            let __VLS_206;
            /** @ts-ignore @type { | typeof GhostComboboxContent | typeof GhostComboboxContent} */
            GhostComboboxContent;
            // @ts-ignore
            const __VLS_207 = __VLS_asFunctionalComponent1(__VLS_206, new __VLS_206({
                // @ts-ignore
                placement: "bottom-start", offset: (6),
            }));
            const __VLS_208 = __VLS_207({
                placement: "bottom-start",
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_207));
            var __VLS_209;
            const { default: __VLS_211 } = __VLS_nonNull(__VLS_209.slots);
            const __VLS_212 = __VLS_tryAsConstant((__VLS_unwrap(regions, {})));
            for (const [region] of __VLS_vFor(__VLS_nonNull(__VLS_212))) {
                let __VLS_213;
                /** @ts-ignore @type { | typeof GhostComboboxOption | typeof GhostComboboxOption} */
                GhostComboboxOption;
                // @ts-ignore
                const __VLS_214 = __VLS_asFunctionalComponent1(__VLS_213, new __VLS_213({
                    // @ts-ignore
                    key: (region.value), value: (region.value), textValue: (region.label),
                }));
                const __VLS_215 = __VLS_214({
                    key: (region.value),
                    value: (region.value),
                    textValue: (region.label),
                }, ...__VLS_functionalComponentArgsRest(__VLS_214));
                var __VLS_216;
                const { default: __VLS_218 } = __VLS_nonNull(__VLS_216.slots);
                (region.label);
                // @ts-ignore
                [values, regions,];
                // @ts-ignore
                [];
            }
            let __VLS_219;
            /** @ts-ignore @type { | typeof GhostComboboxEmpty | typeof GhostComboboxEmpty} */
            GhostComboboxEmpty;
            // @ts-ignore
            const __VLS_220 = __VLS_asFunctionalComponent1(__VLS_219, new __VLS_219({
            // @ts-ignore
            }));
            const __VLS_221 = __VLS_220({}, ...__VLS_functionalComponentArgsRest(__VLS_220));
            var __VLS_222;
            const { default: __VLS_224 } = __VLS_nonNull(__VLS_222.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_225;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_226 = __VLS_asFunctionalComponent1(__VLS_225, new __VLS_225({
        // @ts-ignore
        }));
        const __VLS_227 = __VLS_226({}, ...__VLS_functionalComponentArgsRest(__VLS_226));
        // @ts-ignore
        [];
        let __VLS_230;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_231 = __VLS_asFunctionalComponent1(__VLS_230, new __VLS_230({
            // @ts-ignore
            name: "channel", required: true,
        }));
        const __VLS_232 = __VLS_231({
            name: "channel",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_231));
        var __VLS_233;
        const { default: __VLS_235 } = __VLS_nonNull(__VLS_233.slots);
        let __VLS_236;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_237 = __VLS_asFunctionalComponent1(__VLS_236, new __VLS_236({
        // @ts-ignore
        }));
        const __VLS_238 = __VLS_237({}, ...__VLS_functionalComponentArgsRest(__VLS_237));
        var __VLS_239;
        const { default: __VLS_241 } = __VLS_nonNull(__VLS_239.slots);
        // @ts-ignore
        [];
        let __VLS_242;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_243 = __VLS_asFunctionalComponent1(__VLS_242, new __VLS_242({
        // @ts-ignore
        }));
        const __VLS_244 = __VLS_243({}, ...__VLS_functionalComponentArgsRest(__VLS_243));
        var __VLS_245;
        {
            const { default: __VLS_247 } = __VLS_nonNull(__VLS_245.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_247));
            let __VLS_248;
            /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
            GhostSelect;
            // @ts-ignore
            const __VLS_249 = __VLS_asFunctionalComponent1(__VLS_248, new __VLS_248({
                // @ts-ignore
                modelValue: (values.value.channel), placeholder: "Choose a channel",
            }));
            const __VLS_250 = __VLS_249({
                modelValue: (values.value.channel),
                placeholder: "Choose a channel",
            }, ...__VLS_functionalComponentArgsRest(__VLS_249));
            var __VLS_251;
            const { default: __VLS_253 } = __VLS_nonNull(__VLS_251.slots);
            let __VLS_254;
            /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
            GhostSelectTrigger;
            // @ts-ignore
            const __VLS_255 = __VLS_asFunctionalComponent1(__VLS_254, new __VLS_254({
                // @ts-ignore
                ...(field),
            }));
            const __VLS_256 = __VLS_255({
                ...(field),
            }, ...__VLS_functionalComponentArgsRest(__VLS_255));
            var __VLS_257;
            const { default: __VLS_259 } = __VLS_nonNull(__VLS_257.slots);
            let __VLS_260;
            /** @ts-ignore @type { | typeof GhostSelectValue} */
            GhostSelectValue;
            // @ts-ignore
            const __VLS_261 = __VLS_asFunctionalComponent1(__VLS_260, new __VLS_260({
            // @ts-ignore
            }));
            const __VLS_262 = __VLS_261({}, ...__VLS_functionalComponentArgsRest(__VLS_261));
            // @ts-ignore
            [values,];
            let __VLS_265;
            /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
            GhostSelectContent;
            // @ts-ignore
            const __VLS_266 = __VLS_asFunctionalComponent1(__VLS_265, new __VLS_265({
                // @ts-ignore
                placement: "bottom-start", offset: (6),
            }));
            const __VLS_267 = __VLS_266({
                placement: "bottom-start",
                offset: (6),
            }, ...__VLS_functionalComponentArgsRest(__VLS_266));
            var __VLS_268;
            const { default: __VLS_270 } = __VLS_nonNull(__VLS_268.slots);
            const __VLS_271 = __VLS_tryAsConstant((__VLS_unwrap(channels, {})));
            for (const [channel] of __VLS_vFor(__VLS_nonNull(__VLS_271))) {
                let __VLS_272;
                /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
                GhostSelectOption;
                // @ts-ignore
                const __VLS_273 = __VLS_asFunctionalComponent1(__VLS_272, new __VLS_272({
                    // @ts-ignore
                    key: (channel.value), value: (channel.value),
                }));
                const __VLS_274 = __VLS_273({
                    key: (channel.value),
                    value: (channel.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_273));
                var __VLS_275;
                const { default: __VLS_277 } = __VLS_nonNull(__VLS_275.slots);
                (channel.label);
                // @ts-ignore
                [channels,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_278;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_279 = __VLS_asFunctionalComponent1(__VLS_278, new __VLS_278({
        // @ts-ignore
        }));
        const __VLS_280 = __VLS_279({}, ...__VLS_functionalComponentArgsRest(__VLS_279));
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "settings-section" },
            'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-members`),
            role: "group",
        });
        /** @type {__VLS_StyleScopedClasses['settings-section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__intro" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__intro']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: (`${__VLS_unwrap(prefix, {})}-members`),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (__VLS_unwrap(memberCount, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__fields']} */ ;
        let __VLS_283;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_284 = __VLS_asFunctionalComponent1(__VLS_283, new __VLS_283({
            // @ts-ignore
            name: "invites",
        }));
        const __VLS_285 = __VLS_284({
            name: "invites",
        }, ...__VLS_functionalComponentArgsRest(__VLS_284));
        var __VLS_286;
        const { default: __VLS_288 } = __VLS_nonNull(__VLS_286.slots);
        let __VLS_289;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_290 = __VLS_asFunctionalComponent1(__VLS_289, new __VLS_289({
        // @ts-ignore
        }));
        const __VLS_291 = __VLS_290({}, ...__VLS_functionalComponentArgsRest(__VLS_290));
        var __VLS_292;
        const { default: __VLS_294 } = __VLS_nonNull(__VLS_292.slots);
        // @ts-ignore
        [prefix, prefix, memberCount,];
        let __VLS_295;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_296 = __VLS_asFunctionalComponent1(__VLS_295, new __VLS_295({
        // @ts-ignore
        }));
        const __VLS_297 = __VLS_296({}, ...__VLS_functionalComponentArgsRest(__VLS_296));
        var __VLS_298;
        const { default: __VLS_300 } = __VLS_nonNull(__VLS_298.slots);
        // @ts-ignore
        [];
        let __VLS_301;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_302 = __VLS_asFunctionalComponent1(__VLS_301, new __VLS_301({
        // @ts-ignore
        }));
        const __VLS_303 = __VLS_302({}, ...__VLS_functionalComponentArgsRest(__VLS_302));
        var __VLS_304;
        {
            const { default: __VLS_306 } = __VLS_nonNull(__VLS_304.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_306));
            let __VLS_307;
            /** @ts-ignore @type { | typeof GhostTagsInput} */
            GhostTagsInput;
            // @ts-ignore
            const __VLS_308 = __VLS_asFunctionalComponent1(__VLS_307, new __VLS_307({
                // @ts-ignore
                ...(field), modelValue: (values.value.invites), delimiters: ([',']), placeholder: "name@northstar.example",
            }));
            const __VLS_309 = __VLS_308({
                ...(field),
                modelValue: (values.value.invites),
                delimiters: ([',']),
                placeholder: "name@northstar.example",
            }, ...__VLS_functionalComponentArgsRest(__VLS_308));
            // @ts-ignore
            [values,];
        }
        let __VLS_312;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_313 = __VLS_asFunctionalComponent1(__VLS_312, new __VLS_312({
        // @ts-ignore
        }));
        const __VLS_314 = __VLS_313({}, ...__VLS_functionalComponentArgsRest(__VLS_313));
        // @ts-ignore
        [];
        let __VLS_317;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_318 = __VLS_asFunctionalComponent1(__VLS_317, new __VLS_317({
            // @ts-ignore
            name: "defaultRole", required: true,
        }));
        const __VLS_319 = __VLS_318({
            name: "defaultRole",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_318));
        var __VLS_320;
        const { default: __VLS_322 } = __VLS_nonNull(__VLS_320.slots);
        let __VLS_323;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_324 = __VLS_asFunctionalComponent1(__VLS_323, new __VLS_323({
        // @ts-ignore
        }));
        const __VLS_325 = __VLS_324({}, ...__VLS_functionalComponentArgsRest(__VLS_324));
        var __VLS_326;
        {
            const { default: __VLS_328 } = __VLS_nonNull(__VLS_326.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_328));
            let __VLS_329;
            /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
            GhostRadioGroup;
            // @ts-ignore
            const __VLS_330 = __VLS_asFunctionalComponent1(__VLS_329, new __VLS_329({
                // @ts-ignore
                ...(field), modelValue: (values.value.defaultRole),
            }));
            const __VLS_331 = __VLS_330({
                ...(field),
                modelValue: (values.value.defaultRole),
            }, ...__VLS_functionalComponentArgsRest(__VLS_330));
            var __VLS_332;
            const { default: __VLS_334 } = __VLS_nonNull(__VLS_332.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
                ...{ class: "settings-legend" },
            });
            /** @type {__VLS_StyleScopedClasses['settings-legend']} */ ;
            const __VLS_335 = __VLS_tryAsConstant((__VLS_unwrap(roles, {})));
            for (const [role] of __VLS_vFor(__VLS_nonNull(__VLS_335))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                    key: (role.value),
                    ...{ class: "settings-option" },
                });
                /** @type {__VLS_StyleScopedClasses['settings-option']} */ ;
                let __VLS_336;
                /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
                GhostRadioGroupItem;
                // @ts-ignore
                const __VLS_337 = __VLS_asFunctionalComponent1(__VLS_336, new __VLS_336({
                    // @ts-ignore
                    value: (role.value),
                }));
                const __VLS_338 = __VLS_337({
                    value: (role.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_337));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (role.label);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "settings-option__hint" },
                });
                /** @type {__VLS_StyleScopedClasses['settings-option__hint']} */ ;
                (role.description);
                // @ts-ignore
                [values, roles,];
            }
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_341;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_342 = __VLS_asFunctionalComponent1(__VLS_341, new __VLS_341({
        // @ts-ignore
        }));
        const __VLS_343 = __VLS_342({}, ...__VLS_functionalComponentArgsRest(__VLS_342));
        // @ts-ignore
        [];
        let __VLS_346;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_347 = __VLS_asFunctionalComponent1(__VLS_346, new __VLS_346({
            // @ts-ignore
            name: "seatLimit", required: true,
        }));
        const __VLS_348 = __VLS_347({
            name: "seatLimit",
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_347));
        var __VLS_349;
        const { default: __VLS_351 } = __VLS_nonNull(__VLS_349.slots);
        let __VLS_352;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_353 = __VLS_asFunctionalComponent1(__VLS_352, new __VLS_352({
        // @ts-ignore
        }));
        const __VLS_354 = __VLS_353({}, ...__VLS_functionalComponentArgsRest(__VLS_353));
        var __VLS_355;
        const { default: __VLS_357 } = __VLS_nonNull(__VLS_355.slots);
        // @ts-ignore
        [];
        let __VLS_358;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_359 = __VLS_asFunctionalComponent1(__VLS_358, new __VLS_358({
        // @ts-ignore
        }));
        const __VLS_360 = __VLS_359({}, ...__VLS_functionalComponentArgsRest(__VLS_359));
        var __VLS_361;
        const { default: __VLS_363 } = __VLS_nonNull(__VLS_361.slots);
        (__VLS_unwrap(memberCount, {}));
        (__VLS_unwrap(seatLimitMax, {}));
        // @ts-ignore
        [memberCount, seatLimitMax,];
        let __VLS_364;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_365 = __VLS_asFunctionalComponent1(__VLS_364, new __VLS_364({
        // @ts-ignore
        }));
        const __VLS_366 = __VLS_365({}, ...__VLS_functionalComponentArgsRest(__VLS_365));
        var __VLS_367;
        {
            const { default: __VLS_369 } = __VLS_nonNull(__VLS_367.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_369));
            let __VLS_370;
            /** @ts-ignore @type { | typeof GhostNumberInput} */
            GhostNumberInput;
            // @ts-ignore
            const __VLS_371 = __VLS_asFunctionalComponent1(__VLS_370, new __VLS_370({
                // @ts-ignore
                ...(field), modelValue: (values.value.seatLimit), locale: "en-US", incrementLabel: "Add a seat", decrementLabel: "Remove a seat",
            }));
            const __VLS_372 = __VLS_371({
                ...(field),
                modelValue: (values.value.seatLimit),
                locale: "en-US",
                incrementLabel: "Add a seat",
                decrementLabel: "Remove a seat",
            }, ...__VLS_functionalComponentArgsRest(__VLS_371));
            // @ts-ignore
            [values,];
        }
        let __VLS_375;
        /** @ts-ignore @type { | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_376 = __VLS_asFunctionalComponent1(__VLS_375, new __VLS_375({
        // @ts-ignore
        }));
        const __VLS_377 = __VLS_376({}, ...__VLS_functionalComponentArgsRest(__VLS_376));
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "settings-section" },
            'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-alerts`),
            role: "group",
        });
        /** @type {__VLS_StyleScopedClasses['settings-section']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__intro" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__intro']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: (`${__VLS_unwrap(prefix, {})}-alerts`),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-section__fields" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-section__fields']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-switch" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-switch']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`${__VLS_unwrap(prefix, {})}-email-alerts`),
        });
        let __VLS_380;
        /** @ts-ignore @type { | typeof GhostSwitch} */
        GhostSwitch;
        // @ts-ignore
        const __VLS_381 = __VLS_asFunctionalComponent1(__VLS_380, new __VLS_380({
            // @ts-ignore
            id: (`${__VLS_unwrap(prefix, {})}-email-alerts`), modelValue: (values.value.emailAlerts),
        }));
        const __VLS_382 = __VLS_381({
            id: (`${__VLS_unwrap(prefix, {})}-email-alerts`),
            modelValue: (values.value.emailAlerts),
        }, ...__VLS_functionalComponentArgsRest(__VLS_381));
        if (values.value.emailAlerts) {
            let __VLS_385;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_386 = __VLS_asFunctionalComponent1(__VLS_385, new __VLS_385({
                // @ts-ignore
                name: "alertEmail", required: true,
            }));
            const __VLS_387 = __VLS_386({
                name: "alertEmail",
                required: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_386));
            var __VLS_388;
            const { default: __VLS_390 } = __VLS_nonNull(__VLS_388.slots);
            let __VLS_391;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_392 = __VLS_asFunctionalComponent1(__VLS_391, new __VLS_391({
            // @ts-ignore
            }));
            const __VLS_393 = __VLS_392({}, ...__VLS_functionalComponentArgsRest(__VLS_392));
            var __VLS_394;
            const { default: __VLS_396 } = __VLS_nonNull(__VLS_394.slots);
            // @ts-ignore
            [values, values, prefix, prefix, prefix, prefix,];
            let __VLS_397;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_398 = __VLS_asFunctionalComponent1(__VLS_397, new __VLS_397({
            // @ts-ignore
            }));
            const __VLS_399 = __VLS_398({}, ...__VLS_functionalComponentArgsRest(__VLS_398));
            var __VLS_400;
            {
                const { default: __VLS_402 } = __VLS_nonNull(__VLS_400.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_402));
                let __VLS_403;
                /** @ts-ignore @type { | typeof GhostInput} */
                GhostInput;
                // @ts-ignore
                const __VLS_404 = __VLS_asFunctionalComponent1(__VLS_403, new __VLS_403({
                    // @ts-ignore
                    ...(field), modelValue: (values.value.alertEmail), type: "email", autocomplete: "email", block: true,
                }));
                const __VLS_405 = __VLS_404({
                    ...(field),
                    modelValue: (values.value.alertEmail),
                    type: "email",
                    autocomplete: "email",
                    block: true,
                }, ...__VLS_functionalComponentArgsRest(__VLS_404));
                // @ts-ignore
                [values,];
            }
            let __VLS_408;
            /** @ts-ignore @type { | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_409 = __VLS_asFunctionalComponent1(__VLS_408, new __VLS_408({
            // @ts-ignore
            }));
            const __VLS_410 = __VLS_409({}, ...__VLS_functionalComponentArgsRest(__VLS_409));
            // @ts-ignore
            [];
            let __VLS_413;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_414 = __VLS_asFunctionalComponent1(__VLS_413, new __VLS_413({
                // @ts-ignore
                name: "alertTopics", required: true,
            }));
            const __VLS_415 = __VLS_414({
                name: "alertTopics",
                required: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_414));
            var __VLS_416;
            const { default: __VLS_418 } = __VLS_nonNull(__VLS_416.slots);
            let __VLS_419;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_420 = __VLS_asFunctionalComponent1(__VLS_419, new __VLS_419({
            // @ts-ignore
            }));
            const __VLS_421 = __VLS_420({}, ...__VLS_functionalComponentArgsRest(__VLS_420));
            var __VLS_422;
            {
                const { default: __VLS_424 } = __VLS_nonNull(__VLS_422.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_424));
                let __VLS_425;
                /** @ts-ignore @type { | typeof GhostCheckboxGroup | typeof GhostCheckboxGroup} */
                GhostCheckboxGroup;
                // @ts-ignore
                const __VLS_426 = __VLS_asFunctionalComponent1(__VLS_425, new __VLS_425({
                    // @ts-ignore
                    ...(field), modelValue: (values.value.alertTopics),
                }));
                const __VLS_427 = __VLS_426({
                    ...(field),
                    modelValue: (values.value.alertTopics),
                }, ...__VLS_functionalComponentArgsRest(__VLS_426));
                var __VLS_428;
                const { default: __VLS_430 } = __VLS_nonNull(__VLS_428.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
                    ...{ class: "settings-legend" },
                });
                /** @type {__VLS_StyleScopedClasses['settings-legend']} */ ;
                const __VLS_431 = __VLS_tryAsConstant((__VLS_unwrap(alertTopics, {})));
                for (const [topic] of __VLS_vFor(__VLS_nonNull(__VLS_431))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                        key: (topic.value),
                        ...{ class: "settings-option" },
                    });
                    /** @type {__VLS_StyleScopedClasses['settings-option']} */ ;
                    let __VLS_432;
                    /** @ts-ignore @type { | typeof GhostCheckbox} */
                    GhostCheckbox;
                    // @ts-ignore
                    const __VLS_433 = __VLS_asFunctionalComponent1(__VLS_432, new __VLS_432({
                        // @ts-ignore
                        value: (topic.value),
                    }));
                    const __VLS_434 = __VLS_433({
                        value: (topic.value),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_433));
                    (topic.label);
                    // @ts-ignore
                    [values, alertTopics,];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            let __VLS_437;
            /** @ts-ignore @type { | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_438 = __VLS_asFunctionalComponent1(__VLS_437, new __VLS_437({
            // @ts-ignore
            }));
            const __VLS_439 = __VLS_438({}, ...__VLS_functionalComponentArgsRest(__VLS_438));
            // @ts-ignore
            [];
        }
        if (showSummary.value && summaryItems(fieldErrors).length > 0) {
            let __VLS_442;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_443 = __VLS_asFunctionalComponent1(__VLS_442, new __VLS_442({
                // @ts-ignore
                ...{ class: "settings-summary" }, tone: "danger", headingLevel: (3),
            }));
            const __VLS_444 = __VLS_443({
                ...{ class: "settings-summary" },
                tone: "danger",
                headingLevel: (3),
            }, ...__VLS_functionalComponentArgsRest(__VLS_443));
            /** @type {__VLS_StyleScopedClasses['settings-summary']} */ ;
            var __VLS_445;
            const { default: __VLS_447 } = __VLS_nonNull(__VLS_445.slots);
            {
                const { title: __VLS_448 } = __VLS_nonNull(__VLS_445.slots);
                (fieldCount(summaryItems(fieldErrors).length));
                // @ts-ignore
                [showSummary,];
            }
            {
                const { message: __VLS_449 } = __VLS_nonNull(__VLS_445.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({});
                const __VLS_450 = __VLS_tryAsConstant((summaryItems(fieldErrors)));
                for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_450))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (item.path),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                    (item.label);
                    (item.message);
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        if (formErrors.length > 0) {
            let __VLS_451;
            /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
            GhostInlineAlert;
            // @ts-ignore
            const __VLS_452 = __VLS_asFunctionalComponent1(__VLS_451, new __VLS_451({
                // @ts-ignore
                ...{ class: "settings-summary" }, tone: "danger",
            }));
            const __VLS_453 = __VLS_452({
                ...{ class: "settings-summary" },
                tone: "danger",
            }, ...__VLS_functionalComponentArgsRest(__VLS_452));
            /** @type {__VLS_StyleScopedClasses['settings-summary']} */ ;
            var __VLS_454;
            const { default: __VLS_456 } = __VLS_nonNull(__VLS_454.slots);
            {
                const { message: __VLS_457 } = __VLS_nonNull(__VLS_454.slots);
                (formErrors.join(' '));
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "settings-actions" },
        });
        /** @type {__VLS_StyleScopedClasses['settings-actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "settings-visually-hidden" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['settings-visually-hidden']} */ ;
        (__VLS_unwrap(announcement, {}));
        let __VLS_458;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_459 = __VLS_asFunctionalComponent1(__VLS_458, new __VLS_458({
            // @ts-ignore
            ...{ 'onClick': {} }, variant: "ghost", tone: "neutral",
        }));
        const __VLS_460 = __VLS_459({
            ...{ 'onClick': {} },
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_459));
        let __VLS_463;
        const __VLS_464 = {
            /** @type {typeof __VLS_463.click} */
            onClick: (...[$event]) => {
                void $event;
                return (reset());
                // @ts-ignore
                [announcement,];
            },
        };
        void __VLS_464;
        var __VLS_461;
        var __VLS_462;
        const { default: __VLS_465 } = __VLS_nonNull(__VLS_461.slots);
        // @ts-ignore
        [];
        let __VLS_466;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_467 = __VLS_asFunctionalComponent1(__VLS_466, new __VLS_466({
            // @ts-ignore
            type: "submit", loading: (isSubmitting),
        }));
        const __VLS_468 = __VLS_467({
            type: "submit",
            loading: (isSubmitting),
        }, ...__VLS_functionalComponentArgsRest(__VLS_467));
        var __VLS_469;
        const { default: __VLS_471 } = __VLS_nonNull(__VLS_469.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "settings-section settings-danger" },
        'aria-labelledby': (`${__VLS_unwrap(prefix, {})}-danger`),
        role: "group",
    });
    /** @type {__VLS_StyleScopedClasses['settings-section']} */ ;
    /** @type {__VLS_StyleScopedClasses['settings-danger']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings-section__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['settings-section__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
        id: (`${__VLS_unwrap(prefix, {})}-danger`),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings-section__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['settings-section__fields']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings-danger__row" },
    });
    /** @type {__VLS_StyleScopedClasses['settings-danger__row']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
    (saved.value.name);
    let __VLS_472;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_473 = __VLS_asFunctionalComponent1(__VLS_472, new __VLS_472({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "outline", tone: "danger", 'aria-haspopup': "dialog",
    }));
    const __VLS_474 = __VLS_473({
        ...{ 'onClick': {} },
        variant: "outline",
        tone: "danger",
        'aria-haspopup': "dialog",
    }, ...__VLS_functionalComponentArgsRest(__VLS_473));
    let __VLS_477;
    const __VLS_478 = {
        /** @type {typeof __VLS_477.click} */
        onClick: (...[$event]) => {
            void $event;
            return (setDeleteOpen(true));
            // @ts-ignore
            [prefix, prefix, saved,];
        },
    };
    void __VLS_478;
    var __VLS_475;
    var __VLS_476;
    const { default: __VLS_479 } = __VLS_nonNull(__VLS_475.slots);
    // @ts-ignore
    [];
    let __VLS_480;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_481 = __VLS_asFunctionalComponent1(__VLS_480, new __VLS_480({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(deleteOpen, {})),
    }));
    const __VLS_482 = __VLS_481({
        ...{ 'onUpdate:open': {} },
        open: (__VLS_unwrap(deleteOpen, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_481));
    let __VLS_485;
    const __VLS_486 = {
        /** @type {typeof __VLS_485.'update:open'} */
        'onUpdate:open': (setDeleteOpen),
    };
    void __VLS_486;
    var __VLS_483;
    var __VLS_484;
    const { default: __VLS_487 } = __VLS_nonNull(__VLS_483.slots);
    let __VLS_488;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_489 = __VLS_asFunctionalComponent1(__VLS_488, new __VLS_488({
    // @ts-ignore
    }));
    const __VLS_490 = __VLS_489({}, ...__VLS_functionalComponentArgsRest(__VLS_489));
    let __VLS_493;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_494 = __VLS_asFunctionalComponent1(__VLS_493, new __VLS_493({
        // @ts-ignore
        ...{ class: "settings-delete" },
    }));
    const __VLS_495 = __VLS_494({
        ...{ class: "settings-delete" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_494));
    /** @type {__VLS_StyleScopedClasses['settings-delete']} */ ;
    var __VLS_496;
    const { default: __VLS_498 } = __VLS_nonNull(__VLS_496.slots);
    let __VLS_499;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_500 = __VLS_asFunctionalComponent1(__VLS_499, new __VLS_499({
    // @ts-ignore
    }));
    const __VLS_501 = __VLS_500({}, ...__VLS_functionalComponentArgsRest(__VLS_500));
    var __VLS_502;
    const { default: __VLS_504 } = __VLS_nonNull(__VLS_502.slots);
    (saved.value.name);
    // @ts-ignore
    [saved, deleteOpen,];
    let __VLS_505;
    /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
    GhostDialogDescription;
    // @ts-ignore
    const __VLS_506 = __VLS_asFunctionalComponent1(__VLS_505, new __VLS_505({
    // @ts-ignore
    }));
    const __VLS_507 = __VLS_506({}, ...__VLS_functionalComponentArgsRest(__VLS_506));
    var __VLS_508;
    const { default: __VLS_510 } = __VLS_nonNull(__VLS_508.slots);
    (saved.value.handle);
    // @ts-ignore
    [saved,];
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (confirmDelete) },
    });
    let __VLS_511;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_512 = __VLS_asFunctionalComponent1(__VLS_511, new __VLS_511({
    // @ts-ignore
    }));
    const __VLS_513 = __VLS_512({}, ...__VLS_functionalComponentArgsRest(__VLS_512));
    var __VLS_514;
    const { default: __VLS_516 } = __VLS_nonNull(__VLS_514.slots);
    let __VLS_517;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_518 = __VLS_asFunctionalComponent1(__VLS_517, new __VLS_517({
    // @ts-ignore
    }));
    const __VLS_519 = __VLS_518({}, ...__VLS_functionalComponentArgsRest(__VLS_518));
    var __VLS_520;
    const { default: __VLS_522 } = __VLS_nonNull(__VLS_520.slots);
    // @ts-ignore
    [];
    let __VLS_523;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_524 = __VLS_asFunctionalComponent1(__VLS_523, new __VLS_523({
    // @ts-ignore
    }));
    const __VLS_525 = __VLS_524({}, ...__VLS_functionalComponentArgsRest(__VLS_524));
    var __VLS_526;
    {
        const { default: __VLS_528 } = __VLS_nonNull(__VLS_526.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_528));
        let __VLS_529;
        /** @ts-ignore @type { | typeof GhostInput} */
        GhostInput;
        // @ts-ignore
        const __VLS_530 = __VLS_asFunctionalComponent1(__VLS_529, new __VLS_529({
            // @ts-ignore
            ...(field), modelValue: (__VLS_unwrap(deleteConfirmation, {})), autocomplete: "off", spellcheck: "false", block: true,
        }));
        const __VLS_531 = __VLS_530({
            ...(field),
            modelValue: (__VLS_unwrap(deleteConfirmation, {})),
            autocomplete: "off",
            spellcheck: "false",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_530));
        // @ts-ignore
        [deleteConfirmation,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "settings-delete__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['settings-delete__actions']} */ ;
    let __VLS_534;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_535 = __VLS_asFunctionalComponent1(__VLS_534, new __VLS_534({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "ghost",
    }));
    const __VLS_536 = __VLS_535({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "ghost",
    }, ...__VLS_functionalComponentArgsRest(__VLS_535));
    var __VLS_537;
    const { default: __VLS_539 } = __VLS_nonNull(__VLS_537.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_540;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_541 = __VLS_asFunctionalComponent1(__VLS_540, new __VLS_540({
        // @ts-ignore
        type: "submit", tone: "danger", disabled: (!canDelete.value),
    }));
    const __VLS_542 = __VLS_541({
        type: "submit",
        tone: "danger",
        disabled: (!canDelete.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_541));
    var __VLS_543;
    const { default: __VLS_545 } = __VLS_nonNull(__VLS_543.slots);
    // @ts-ignore
    [canDelete,];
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
