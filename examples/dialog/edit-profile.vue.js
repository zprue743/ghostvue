import { computed, nextTick, reactive, ref, useId } from 'vue';
import { GhostAvatar, GhostButton, GhostCard, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogDescription, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostInput, GhostTextarea, } from '@ghostvue/themes';
/*
 * Deterministic seed data. The saved profile only changes on a valid Save;
 * the dialog edits a draft copy so Cancel, Escape, and a backdrop click all
 * leave the card exactly as it was.
 */
const profile = reactive({
    name: 'Ada Lovelace',
    title: 'Research engineer',
    email: 'ada@analytical-engines.example',
    bio: 'Writes the notes that turn the Analytical Engine from a calculator into a general-purpose machine. Currently documenting loops and conditional branching for the next release.',
});
const draft = reactive({ ...profile });
const bioLimit = 280;
const formId = useId();
const open = ref(false);
const status = ref('');
const submitted = ref(false);
const nameInvalid = computed(() => draft.name.trim() === '');
// A deliberately small check: the browser still runs native email validation.
const emailInvalid = computed(() => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()));
// Errors appear after the first Save attempt, then update as the user types.
const showNameError = computed(() => submitted.value && nameInvalid.value);
const showEmailError = computed(() => submitted.value && emailInvalid.value);
const dirty = computed(() => Object.keys(profile).some((key) => profile[key] !== draft[key].trim()));
function setOpen(next) {
    if (next) {
        // Every session starts from the saved profile, never a stale draft.
        Object.assign(draft, profile);
        submitted.value = false;
        status.value = '';
    }
    else if (dirty.value) {
        status.value = 'Edits discarded.';
    }
    open.value = next;
}
async function save(event) {
    submitted.value = true;
    if (nameInvalid.value || emailInvalid.value) {
        // Keep the dialog open and move focus to the first field that needs work,
        // once the errors have rendered and set aria-invalid.
        const form = event.currentTarget;
        if (!(form instanceof HTMLFormElement))
            return;
        await nextTick();
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    const changed = dirty.value;
    Object.assign(profile, {
        name: draft.name.trim(),
        title: draft.title.trim(),
        email: draft.email.trim(),
        bio: draft.bio.trim(),
    });
    status.value = changed ? 'Profile saved.' : 'No changes to save.';
    // Closing through state returns focus to the Edit profile trigger.
    open.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(profile, {});
    __VLS_withDotValue(draft, {});
    __VLS_withDotValue(showNameError, {});
    __VLS_withDotValue(showEmailError, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['profile__detail']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile__detail']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile__detail']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-dialog__form']} */ ;
    /** @type {__VLS_StyleScopedClasses['profile-dialog__form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "profile" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "profile" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['profile']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile__header" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__header']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            name: (profile.value.name), size: "lg",
        }));
        const __VLS_9 = __VLS_8({
            name: (profile.value.name),
            size: "lg",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile__identity" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__identity']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "profile__name" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__name']} */ ;
        (profile.value.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "profile__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__meta']} */ ;
        (profile.value.title);
        // @ts-ignore
        [profile, profile, profile,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
        ...{ class: "profile__details" },
    });
    /** @type {__VLS_StyleScopedClasses['profile__details']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "profile__detail" },
    });
    /** @type {__VLS_StyleScopedClasses['profile__detail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (profile.value.email);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "profile__detail" },
    });
    /** @type {__VLS_StyleScopedClasses['profile__detail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
    (profile.value.bio);
    {
        const { footer: __VLS_12 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['profile__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "profile__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['profile__status']} */ ;
        (__VLS_unwrap(status, {}));
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
        GhostDialog;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(open, {})),
        }));
        const __VLS_15 = __VLS_14({
            ...{ 'onUpdate:open': {} },
            open: (__VLS_unwrap(open, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        let __VLS_18;
        const __VLS_19 = {
            /** @type {typeof __VLS_18.'update:open'} */
            'onUpdate:open': (setOpen),
        };
        void __VLS_19;
        var __VLS_16;
        var __VLS_17;
        const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
        GhostDialogTrigger;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
        }));
        const __VLS_23 = __VLS_22({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        var __VLS_24;
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        // @ts-ignore
        [profile, profile, status, open, GhostButton,];
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostDialogOverlay} */
        GhostDialogOverlay;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        }));
        const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
        GhostDialogContent;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        }));
        const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile-dialog__header" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-dialog__header']} */ ;
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
        GhostDialogTitle;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
        // @ts-ignore
        }));
        const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
        var __VLS_41;
        const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
        // @ts-ignore
        [];
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostDialogDescription | typeof GhostDialogDescription} */
        GhostDialogDescription;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...{ onSubmit: (save) },
            id: (__VLS_unwrap(formId, {})),
            ...{ class: "profile-dialog__form" },
            'data-part': "body",
            'aria-label': "Profile details",
            novalidate: true,
        });
        /** @type {__VLS_StyleScopedClasses['profile-dialog__form']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "profile-dialog__row" },
        });
        /** @type {__VLS_StyleScopedClasses['profile-dialog__row']} */ ;
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
            // @ts-ignore
            required: true, invalid: (showNameError.value),
        }));
        const __VLS_52 = __VLS_51({
            required: true,
            invalid: (showNameError.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            required: true,
        }));
        const __VLS_58 = __VLS_57({
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        var __VLS_59;
        const { default: __VLS_61 } = __VLS_nonNull(__VLS_59.slots);
        // @ts-ignore
        [formId, showNameError,];
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
        // @ts-ignore
        }));
        const __VLS_64 = __VLS_63({}, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        {
            const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_67));
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                ...(field), modelValue: (draft.value.name), name: "name", autocomplete: "name", block: true,
            }));
            const __VLS_70 = __VLS_69({
                ...(field),
                modelValue: (draft.value.name),
                name: "name",
                autocomplete: "name",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            // @ts-ignore
            [draft,];
        }
        if (showNameError.value) {
            let __VLS_73;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            }));
            const __VLS_75 = __VLS_74({}, ...__VLS_functionalComponentArgsRest(__VLS_74));
            var __VLS_76;
            const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
            // @ts-ignore
            [showNameError,];
        }
        // @ts-ignore
        [];
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
        // @ts-ignore
        }));
        const __VLS_81 = __VLS_80({}, ...__VLS_functionalComponentArgsRest(__VLS_80));
        var __VLS_82;
        const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        // @ts-ignore
        }));
        const __VLS_87 = __VLS_86({}, ...__VLS_functionalComponentArgsRest(__VLS_86));
        var __VLS_88;
        const { default: __VLS_90 } = __VLS_nonNull(__VLS_88.slots);
        // @ts-ignore
        [];
        let __VLS_91;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
        // @ts-ignore
        }));
        const __VLS_93 = __VLS_92({}, ...__VLS_functionalComponentArgsRest(__VLS_92));
        var __VLS_94;
        {
            const { default: __VLS_96 } = __VLS_nonNull(__VLS_94.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_96));
            let __VLS_97;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
                // @ts-ignore
                ...(field), modelValue: (draft.value.title), name: "title", autocomplete: "organization-title", block: true,
            }));
            const __VLS_99 = __VLS_98({
                ...(field),
                modelValue: (draft.value.title),
                name: "title",
                autocomplete: "organization-title",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_98));
            // @ts-ignore
            [draft,];
        }
        // @ts-ignore
        [];
        let __VLS_102;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_103 = __VLS_asFunctionalComponent1(__VLS_102, new __VLS_102({
            // @ts-ignore
            required: true, invalid: (showEmailError.value),
        }));
        const __VLS_104 = __VLS_103({
            required: true,
            invalid: (showEmailError.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_103));
        var __VLS_105;
        const { default: __VLS_107 } = __VLS_nonNull(__VLS_105.slots);
        let __VLS_108;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_109 = __VLS_asFunctionalComponent1(__VLS_108, new __VLS_108({
            // @ts-ignore
            required: true,
        }));
        const __VLS_110 = __VLS_109({
            required: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_109));
        var __VLS_111;
        const { default: __VLS_113 } = __VLS_nonNull(__VLS_111.slots);
        // @ts-ignore
        [showEmailError,];
        let __VLS_114;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_115 = __VLS_asFunctionalComponent1(__VLS_114, new __VLS_114({
        // @ts-ignore
        }));
        const __VLS_116 = __VLS_115({}, ...__VLS_functionalComponentArgsRest(__VLS_115));
        var __VLS_117;
        const { default: __VLS_119 } = __VLS_nonNull(__VLS_117.slots);
        // @ts-ignore
        [];
        let __VLS_120;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_121 = __VLS_asFunctionalComponent1(__VLS_120, new __VLS_120({
        // @ts-ignore
        }));
        const __VLS_122 = __VLS_121({}, ...__VLS_functionalComponentArgsRest(__VLS_121));
        var __VLS_123;
        {
            const { default: __VLS_125 } = __VLS_nonNull(__VLS_123.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_125));
            let __VLS_126;
            /** @ts-ignore @type { | typeof GhostInput} */
            GhostInput;
            // @ts-ignore
            const __VLS_127 = __VLS_asFunctionalComponent1(__VLS_126, new __VLS_126({
                // @ts-ignore
                ...(field), modelValue: (draft.value.email), type: "email", name: "email", autocomplete: "email", block: true,
            }));
            const __VLS_128 = __VLS_127({
                ...(field),
                modelValue: (draft.value.email),
                type: "email",
                name: "email",
                autocomplete: "email",
                block: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_127));
            // @ts-ignore
            [draft,];
        }
        if (showEmailError.value) {
            let __VLS_131;
            /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
            GhostFieldError;
            // @ts-ignore
            const __VLS_132 = __VLS_asFunctionalComponent1(__VLS_131, new __VLS_131({
            // @ts-ignore
            }));
            const __VLS_133 = __VLS_132({}, ...__VLS_functionalComponentArgsRest(__VLS_132));
            var __VLS_134;
            const { default: __VLS_136 } = __VLS_nonNull(__VLS_134.slots);
            // @ts-ignore
            [showEmailError,];
        }
        // @ts-ignore
        [];
        let __VLS_137;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_138 = __VLS_asFunctionalComponent1(__VLS_137, new __VLS_137({
        // @ts-ignore
        }));
        const __VLS_139 = __VLS_138({}, ...__VLS_functionalComponentArgsRest(__VLS_138));
        var __VLS_140;
        const { default: __VLS_142 } = __VLS_nonNull(__VLS_140.slots);
        let __VLS_143;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_144 = __VLS_asFunctionalComponent1(__VLS_143, new __VLS_143({
        // @ts-ignore
        }));
        const __VLS_145 = __VLS_144({}, ...__VLS_functionalComponentArgsRest(__VLS_144));
        var __VLS_146;
        const { default: __VLS_148 } = __VLS_nonNull(__VLS_146.slots);
        // @ts-ignore
        [];
        let __VLS_149;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_150 = __VLS_asFunctionalComponent1(__VLS_149, new __VLS_149({
        // @ts-ignore
        }));
        const __VLS_151 = __VLS_150({}, ...__VLS_functionalComponentArgsRest(__VLS_150));
        var __VLS_152;
        const { default: __VLS_154 } = __VLS_nonNull(__VLS_152.slots);
        (draft.value.bio.length);
        (__VLS_unwrap(bioLimit, {}));
        // @ts-ignore
        [draft, bioLimit,];
        let __VLS_155;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_156 = __VLS_asFunctionalComponent1(__VLS_155, new __VLS_155({
        // @ts-ignore
        }));
        const __VLS_157 = __VLS_156({}, ...__VLS_functionalComponentArgsRest(__VLS_156));
        var __VLS_158;
        {
            const { default: __VLS_160 } = __VLS_nonNull(__VLS_158.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_160));
            let __VLS_161;
            /** @ts-ignore @type { | typeof GhostTextarea} */
            GhostTextarea;
            // @ts-ignore
            const __VLS_162 = __VLS_asFunctionalComponent1(__VLS_161, new __VLS_161({
                // @ts-ignore
                ...(field), modelValue: (draft.value.bio), name: "bio", maxlength: (__VLS_unwrap(bioLimit, {})), rows: (3), maxRows: (6), autoResize: true,
            }));
            const __VLS_163 = __VLS_162({
                ...(field),
                modelValue: (draft.value.bio),
                name: "bio",
                maxlength: (__VLS_unwrap(bioLimit, {})),
                rows: (3),
                maxRows: (6),
                autoResize: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_162));
            // @ts-ignore
            [draft, bioLimit,];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "footer",
        });
        let __VLS_166;
        /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
        GhostDialogClose;
        // @ts-ignore
        const __VLS_167 = __VLS_asFunctionalComponent1(__VLS_166, new __VLS_166({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "soft", tone: "neutral",
        }));
        const __VLS_168 = __VLS_167({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "soft",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_167));
        var __VLS_169;
        const { default: __VLS_171 } = __VLS_nonNull(__VLS_169.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_172;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_173 = __VLS_asFunctionalComponent1(__VLS_172, new __VLS_172({
            // @ts-ignore
            type: "submit", form: (__VLS_unwrap(formId, {})),
        }));
        const __VLS_174 = __VLS_173({
            type: "submit",
            form: (__VLS_unwrap(formId, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_173));
        var __VLS_175;
        const { default: __VLS_177 } = __VLS_nonNull(__VLS_175.slots);
        // @ts-ignore
        [formId,];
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
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
