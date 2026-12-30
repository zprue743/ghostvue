import { nextTick, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldError, GhostFieldLabel, GhostSelect, GhostSelectContent, GhostSelectOption, GhostSelectTrigger, GhostSelectValue, } from '@ghostvue/themes';
// Deterministic local data: option values are what the form submits.
const severities = [
    { value: 'critical', label: 'Critical only' },
    { value: 'high', label: 'High and above' },
    { value: 'all', label: 'Every alert' },
];
const channels = [
    { value: 'pager', label: 'Page the on-call phone' },
    { value: 'slack', label: 'Post to #incidents' },
    { value: 'email', label: 'Email the team list' },
];
const owners = [
    { value: 'platform', label: 'Platform on-call' },
    { value: 'payments', label: 'Payments on-call' },
    { value: 'support', label: 'Support leads' },
];
const labels = Object.fromEntries([...severities, ...channels, ...owners].map((option) => [
    option.value,
    option.label,
]));
const ownerMissing = ref(false);
const submitted = ref([]);
const status = ref('');
/*
 * `novalidate` turns off the browser's bubbles, but `checkValidity()` still
 * runs native constraint validation. The required Select's hidden input
 * fails it, fires `invalid`, and the trigger gets `aria-invalid` on its own;
 * the field error and focus move are this form's choices.
 */
async function save(event) {
    // Read before awaiting: currentTarget is cleared once dispatch ends.
    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement))
        return;
    if (!form.checkValidity()) {
        ownerMissing.value = true;
        submitted.value = [];
        status.value = '';
        // Wait for aria-invalid to render, then focus the control to fix.
        await nextTick();
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
    }
    // Exactly what a native submit would send: one entry per named Select.
    submitted.value = [...new FormData(form)].map(([name, value]) => ({
        name,
        value: typeof value === 'string' ? value : value.name,
    }));
    status.value = 'Alert routing saved.';
}
// Native reset restores each Select's `default-value`; clear our own state.
function onReset() {
    ownerMissing.value = false;
    submitted.value = [];
    status.value = 'Form reset to the saved defaults.';
}
function onOwnerChange() {
    ownerMissing.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(ownerMissing, {});
    __VLS_withDotValue(submitted, {});
    __VLS_withDotValue(labels, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['routing__submitted-title']} */ ;
    /** @type {__VLS_StyleScopedClasses['routing__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['routing__entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['routing__entry']} */ ;
    /** @type {__VLS_StyleScopedClasses['routing__entry']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onReset: (onReset) },
        ...{ class: "routing" },
        novalidate: true,
    });
    /** @type {__VLS_StyleScopedClasses['routing']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "routing-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "routing-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "routing__header" },
        });
        /** @type {__VLS_StyleScopedClasses['routing__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "routing-title",
            ...{ class: "routing__title" },
        });
        /** @type {__VLS_StyleScopedClasses['routing__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "routing__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['routing__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "routing__fields" },
    });
    /** @type {__VLS_StyleScopedClasses['routing__fields']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
    // @ts-ignore
    }));
    const __VLS_9 = __VLS_8({}, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
    // @ts-ignore
    }));
    const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
    var __VLS_16;
    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
    // @ts-ignore
    }));
    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    {
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_24));
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            name: "severity", defaultValue: "high",
        }));
        const __VLS_27 = __VLS_26({
            name: "severity",
            defaultValue: "high",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        let __VLS_31;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_33 = __VLS_32({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_32));
        var __VLS_34;
        const { default: __VLS_36 } = __VLS_nonNull(__VLS_34.slots);
        let __VLS_37;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        }));
        const __VLS_39 = __VLS_38({}, ...__VLS_functionalComponentArgsRest(__VLS_38));
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_44 = __VLS_43({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(severities, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_51 = __VLS_50({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_50));
            var __VLS_52;
            const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
            (option.label);
            // @ts-ignore
            [severities,];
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
    // @ts-ignore
    [];
    let __VLS_55;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
    // @ts-ignore
    }));
    const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
    var __VLS_58;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
    let __VLS_61;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
    // @ts-ignore
    }));
    const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
    var __VLS_64;
    const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
    // @ts-ignore
    [];
    let __VLS_67;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
    // @ts-ignore
    }));
    const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
    var __VLS_70;
    {
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_72));
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            name: "channel", defaultValue: "slack",
        }));
        const __VLS_75 = __VLS_74({
            name: "channel",
            defaultValue: "slack",
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        var __VLS_76;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_81 = __VLS_80({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_80));
        var __VLS_82;
        const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
        // @ts-ignore
        }));
        const __VLS_87 = __VLS_86({}, ...__VLS_functionalComponentArgsRest(__VLS_86));
        // @ts-ignore
        [];
        let __VLS_90;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_91 = __VLS_asFunctionalComponent1(__VLS_90, new __VLS_90({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_92 = __VLS_91({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_91));
        var __VLS_93;
        const { default: __VLS_95 } = __VLS_nonNull(__VLS_93.slots);
        const __VLS_96 = __VLS_tryAsConstant((__VLS_unwrap(channels, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_96))) {
            let __VLS_97;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_98 = __VLS_asFunctionalComponent1(__VLS_97, new __VLS_97({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_99 = __VLS_98({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_98));
            var __VLS_100;
            const { default: __VLS_102 } = __VLS_nonNull(__VLS_100.slots);
            (option.label);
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
    // @ts-ignore
    [];
    let __VLS_103;
    /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
    GhostField;
    // @ts-ignore
    const __VLS_104 = __VLS_asFunctionalComponent1(__VLS_103, new __VLS_103({
        // @ts-ignore
        required: true, invalid: (ownerMissing.value),
    }));
    const __VLS_105 = __VLS_104({
        required: true,
        invalid: (ownerMissing.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_104));
    var __VLS_106;
    const { default: __VLS_108 } = __VLS_nonNull(__VLS_106.slots);
    let __VLS_109;
    /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
    GhostFieldLabel;
    // @ts-ignore
    const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
        // @ts-ignore
        required: true,
    }));
    const __VLS_111 = __VLS_110({
        required: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_110));
    var __VLS_112;
    const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
    // @ts-ignore
    [ownerMissing,];
    let __VLS_115;
    /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
    GhostFieldDescription;
    // @ts-ignore
    const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
    // @ts-ignore
    }));
    const __VLS_117 = __VLS_116({}, ...__VLS_functionalComponentArgsRest(__VLS_116));
    var __VLS_118;
    const { default: __VLS_120 } = __VLS_nonNull(__VLS_118.slots);
    // @ts-ignore
    [];
    let __VLS_121;
    /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
    GhostFieldControl;
    // @ts-ignore
    const __VLS_122 = __VLS_asFunctionalComponent1(__VLS_121, new __VLS_121({
    // @ts-ignore
    }));
    const __VLS_123 = __VLS_122({}, ...__VLS_functionalComponentArgsRest(__VLS_122));
    var __VLS_124;
    {
        const { default: __VLS_126 } = __VLS_nonNull(__VLS_124.slots);
        const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_126));
        let __VLS_127;
        /** @ts-ignore @type { | typeof GhostSelect | typeof GhostSelect} */
        GhostSelect;
        // @ts-ignore
        const __VLS_128 = __VLS_asFunctionalComponent1(__VLS_127, new __VLS_127({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, name: "escalation", required: true, placeholder: "Choose an owner",
        }));
        const __VLS_129 = __VLS_128({
            ...{ 'onUpdate:modelValue': {} },
            name: "escalation",
            required: true,
            placeholder: "Choose an owner",
        }, ...__VLS_functionalComponentArgsRest(__VLS_128));
        let __VLS_132;
        const __VLS_133 = {
            /** @type {typeof __VLS_132.'update:modelValue'} */
            'onUpdate:modelValue': (onOwnerChange),
        };
        void __VLS_133;
        var __VLS_130;
        var __VLS_131;
        const { default: __VLS_134 } = __VLS_nonNull(__VLS_130.slots);
        let __VLS_135;
        /** @ts-ignore @type { | typeof GhostSelectTrigger | typeof GhostSelectTrigger} */
        GhostSelectTrigger;
        // @ts-ignore
        const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
            // @ts-ignore
            ...(field),
        }));
        const __VLS_137 = __VLS_136({
            ...(field),
        }, ...__VLS_functionalComponentArgsRest(__VLS_136));
        var __VLS_138;
        const { default: __VLS_140 } = __VLS_nonNull(__VLS_138.slots);
        let __VLS_141;
        /** @ts-ignore @type { | typeof GhostSelectValue} */
        GhostSelectValue;
        // @ts-ignore
        const __VLS_142 = __VLS_asFunctionalComponent1(__VLS_141, new __VLS_141({
        // @ts-ignore
        }));
        const __VLS_143 = __VLS_142({}, ...__VLS_functionalComponentArgsRest(__VLS_142));
        // @ts-ignore
        [];
        let __VLS_146;
        /** @ts-ignore @type { | typeof GhostSelectContent | typeof GhostSelectContent} */
        GhostSelectContent;
        // @ts-ignore
        const __VLS_147 = __VLS_asFunctionalComponent1(__VLS_146, new __VLS_146({
            // @ts-ignore
            offset: (6),
        }));
        const __VLS_148 = __VLS_147({
            offset: (6),
        }, ...__VLS_functionalComponentArgsRest(__VLS_147));
        var __VLS_149;
        const { default: __VLS_151 } = __VLS_nonNull(__VLS_149.slots);
        const __VLS_152 = __VLS_tryAsConstant((__VLS_unwrap(owners, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_152))) {
            let __VLS_153;
            /** @ts-ignore @type { | typeof GhostSelectOption | typeof GhostSelectOption} */
            GhostSelectOption;
            // @ts-ignore
            const __VLS_154 = __VLS_asFunctionalComponent1(__VLS_153, new __VLS_153({
                // @ts-ignore
                key: (option.value), value: (option.value),
            }));
            const __VLS_155 = __VLS_154({
                key: (option.value),
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_154));
            var __VLS_156;
            const { default: __VLS_158 } = __VLS_nonNull(__VLS_156.slots);
            (option.label);
            // @ts-ignore
            [owners,];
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
    if (ownerMissing.value) {
        let __VLS_159;
        /** @ts-ignore @type { | typeof GhostFieldError | typeof GhostFieldError} */
        GhostFieldError;
        // @ts-ignore
        const __VLS_160 = __VLS_asFunctionalComponent1(__VLS_159, new __VLS_159({
        // @ts-ignore
        }));
        const __VLS_161 = __VLS_160({}, ...__VLS_functionalComponentArgsRest(__VLS_160));
        var __VLS_162;
        const { default: __VLS_164 } = __VLS_nonNull(__VLS_162.slots);
        // @ts-ignore
        [ownerMissing,];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_165 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "routing__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['routing__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "routing__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['routing__status']} */ ;
        (__VLS_unwrap(status, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "routing__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['routing__actions']} */ ;
        let __VLS_166;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_167 = __VLS_asFunctionalComponent1(__VLS_166, new __VLS_166({
            // @ts-ignore
            type: "reset", variant: "ghost", tone: "neutral",
        }));
        const __VLS_168 = __VLS_167({
            type: "reset",
            variant: "ghost",
            tone: "neutral",
        }, ...__VLS_functionalComponentArgsRest(__VLS_167));
        var __VLS_169;
        const { default: __VLS_171 } = __VLS_nonNull(__VLS_169.slots);
        // @ts-ignore
        [status,];
        let __VLS_172;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_173 = __VLS_asFunctionalComponent1(__VLS_172, new __VLS_172({
            // @ts-ignore
            type: "submit",
        }));
        const __VLS_174 = __VLS_173({
            type: "submit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_173));
        var __VLS_175;
        const { default: __VLS_177 } = __VLS_nonNull(__VLS_175.slots);
        // @ts-ignore
        [];
        if (submitted.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ...{ class: "routing__submitted" },
                'aria-labelledby': "routing-submitted-title",
            });
            /** @type {__VLS_StyleScopedClasses['routing__submitted']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
                id: "routing-submitted-title",
                ...{ class: "routing__submitted-title" },
            });
            /** @type {__VLS_StyleScopedClasses['routing__submitted-title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
                ...{ class: "routing__entries" },
            });
            /** @type {__VLS_StyleScopedClasses['routing__entries']} */ ;
            const __VLS_178 = __VLS_tryAsConstant((submitted.value));
            for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_178))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    key: (entry.name),
                    ...{ class: "routing__entry" },
                });
                /** @type {__VLS_StyleScopedClasses['routing__entry']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
                (entry.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.code, __VLS_intrinsics.code)({});
                (entry.value);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "routing__entry-label" },
                });
                /** @type {__VLS_StyleScopedClasses['routing__entry-label']} */ ;
                (labels.value[entry.value]);
                // @ts-ignore
                [submitted, submitted, labels,];
            }
        }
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
