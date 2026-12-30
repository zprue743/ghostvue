import { reactive, ref } from 'vue';
import { GhostButton, GhostCard, GhostField, GhostFieldControl, GhostFieldDescription, GhostFieldLabel, GhostSwitch, } from '@ghostvue/themes';
const seed = [
    {
        id: 'mfa',
        label: 'Require two-factor authentication',
        description: 'Members must verify sign-ins with an authenticator app or passkey.',
        enabled: true,
    },
    {
        id: 'public-links',
        label: 'Allow public share links',
        description: 'Anyone with a read-only link can inspect published dashboards.',
        enabled: false,
    },
    {
        id: 'audit-stream',
        label: 'Stream audit events',
        description: 'Forward security and permission changes to your SIEM sink.',
        enabled: true,
    },
    {
        id: 'hardware-keys',
        label: 'Enforce hardware security keys',
        description: 'Managed by your organization policy.',
        enabled: true,
        disabled: true,
    },
];
const settings = reactive(seed.map((item) => ({ ...item })));
const saved = ref(false);
function save() {
    saved.value = true;
}
function restore() {
    settings.forEach((item, index) => {
        item.enabled = seed[index]?.enabled ?? false;
    });
    saved.value = false;
}
function clearSaved() {
    saved.value = false;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(saved, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['security-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onChange: (clearSaved) },
        ...{ class: "security-form" },
    });
    /** @type {__VLS_StyleScopedClasses['security-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "security-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "security-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "security-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['security-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "security-title",
            ...{ class: "security-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['security-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "security-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['security-form__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "security-form__rows" },
    });
    /** @type {__VLS_StyleScopedClasses['security-form__rows']} */ ;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(settings, {})));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
        GhostField;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            key: (item.id), ...{ class: "security-row" }, disabled: (Boolean(item.disabled)),
        }));
        const __VLS_10 = __VLS_9({
            key: (item.id),
            ...{ class: "security-row" },
            disabled: (Boolean(item.disabled)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        /** @type {__VLS_StyleScopedClasses['security-row']} */ ;
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
        GhostFieldLabel;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        }));
        const __VLS_16 = __VLS_15({}, ...__VLS_functionalComponentArgsRest(__VLS_15));
        var __VLS_17;
        const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
        (item.label);
        // @ts-ignore
        [settings,];
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostFieldDescription | typeof GhostFieldDescription} */
        GhostFieldDescription;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        }));
        const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        (item.description);
        // @ts-ignore
        [];
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
        GhostFieldControl;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        }));
        const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        {
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_31));
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostSwitch} */
            GhostSwitch;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                ...(field), modelValue: (item.enabled), name: (item.id),
            }));
            const __VLS_34 = __VLS_33({
                ...(field),
                modelValue: (item.enabled),
                name: (item.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_37 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "security-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['security-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "security-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['security-form__status']} */ ;
        (saved.value ? 'Security policy saved.' : '');
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", tone: "neutral", ...{ class: "security-form__action" },
        }));
        const __VLS_40 = __VLS_39({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            tone: "neutral",
            ...{ class: "security-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        let __VLS_43;
        const __VLS_44 = {
            /** @type {typeof __VLS_43.click} */
            onClick: (restore),
        };
        void __VLS_44;
        /** @type {__VLS_StyleScopedClasses['security-form__action']} */ ;
        var __VLS_41;
        var __VLS_42;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_41.slots);
        // @ts-ignore
        [saved,];
        let __VLS_46;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            type: "submit", ...{ class: "security-form__action" },
        }));
        const __VLS_48 = __VLS_47({
            type: "submit",
            ...{ class: "security-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        /** @type {__VLS_StyleScopedClasses['security-form__action']} */ ;
        var __VLS_49;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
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
