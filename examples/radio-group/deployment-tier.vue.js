import { computed, ref } from 'vue';
import { GhostButton, GhostCard, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
const tiers = [
    {
        value: 'starter',
        label: 'Starter',
        price: '$0 / mo',
        description: 'Shared compute, 100 GB bandwidth, community support.',
    },
    {
        value: 'pro',
        label: 'Pro',
        price: '$29 / mo',
        description: 'Dedicated workers, automatic rollbacks, and 99.95% uptime SLA.',
    },
    {
        value: 'enterprise',
        label: 'Enterprise',
        price: 'Custom',
        description: 'Single-tenant VPC peering. Contact sales to unlock for this workspace.',
        disabled: true,
    },
];
const selectedTier = ref('pro');
const cadence = ref('annual');
const saved = ref(false);
const summaryText = computed(() => {
    const tier = tiers.find((entry) => entry.value === selectedTier.value);
    return `${tier?.label ?? 'Pro'} (${cadence.value})`;
});
function save() {
    saved.value = true;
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
    /** @type {__VLS_StyleScopedClasses['tier-option']} */ ;
    /** @type {__VLS_StyleScopedClasses['tier-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['tier-form__actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['tier-form__status']} */ ;
    /** @type {__VLS_StyleScopedClasses['tier-form']} */ ;
    /** @type {__VLS_StyleScopedClasses['tier-form__action']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ onChange: (clearSaved) },
        ...{ class: "tier-form" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        as: "section", 'aria-labelledby': "tier-title",
    }));
    const __VLS_2 = __VLS_1({
        as: "section",
        'aria-labelledby': "tier-title",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "tier-form__header" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-form__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "tier-title",
            ...{ class: "tier-form__title" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-form__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "tier-form__lead" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-form__lead']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tier-form__groups" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form__groups']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "tier-form__fieldset" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form__fieldset']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "tier-form__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form__legend']} */ ;
    let __VLS_7;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
        // @ts-ignore
        modelValue: (__VLS_unwrap(selectedTier, {})), name: "tier", orientation: "vertical",
    }));
    const __VLS_9 = __VLS_8({
        modelValue: (__VLS_unwrap(selectedTier, {})),
        name: "tier",
        orientation: "vertical",
    }, ...__VLS_functionalComponentArgsRest(__VLS_8));
    var __VLS_10;
    const { default: __VLS_12 } = __VLS_nonNull(__VLS_10.slots);
    const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(tiers, {})));
    for (const [tier] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (tier.value),
            ...{ class: "tier-option" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-option']} */ ;
        let __VLS_14;
        /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
        GhostRadioGroupItem;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            id: (`tier-${tier.value}`), value: (tier.value), disabled: (Boolean(tier.disabled)), 'aria-describedby': (`tier-${tier.value}-desc`),
        }));
        const __VLS_16 = __VLS_15({
            id: (`tier-${tier.value}`),
            value: (tier.value),
            disabled: (Boolean(tier.disabled)),
            'aria-describedby': (`tier-${tier.value}-desc`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`tier-${tier.value}`),
            ...{ class: "tier-option__label" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-option__label']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (tier.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "tier-option__price" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-option__price']} */ ;
        (tier.price);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (`tier-${tier.value}-desc`),
            ...{ class: "tier-option__desc" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-option__desc']} */ ;
        (tier.description);
        // @ts-ignore
        [selectedTier, tiers,];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "tier-form__fieldset" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form__fieldset']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        ...{ class: "tier-form__legend" },
    });
    /** @type {__VLS_StyleScopedClasses['tier-form__legend']} */ ;
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
    GhostRadioGroup;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        modelValue: (__VLS_unwrap(cadence, {})), name: "cadence", orientation: "horizontal", size: "sm",
    }));
    const __VLS_21 = __VLS_20({
        modelValue: (__VLS_unwrap(cadence, {})),
        name: "cadence",
        orientation: "horizontal",
        size: "sm",
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "cadence-option" },
    });
    /** @type {__VLS_StyleScopedClasses['cadence-option']} */ ;
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
        // @ts-ignore
        value: "monthly",
    }));
    const __VLS_27 = __VLS_26({
        value: "monthly",
    }, ...__VLS_functionalComponentArgsRest(__VLS_26));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "cadence-option" },
    });
    /** @type {__VLS_StyleScopedClasses['cadence-option']} */ ;
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
    GhostRadioGroupItem;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        value: "annual",
    }));
    const __VLS_32 = __VLS_31({
        value: "annual",
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    // @ts-ignore
    [cadence,];
    {
        const { footer: __VLS_35 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "tier-form__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['tier-form__actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "tier-form__status" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['tier-form__status']} */ ;
        (saved.value ? `Saved ${__VLS_unwrap(summaryText, {})}.` : `Selected: ${__VLS_unwrap(summaryText, {})}`);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            type: "submit", ...{ class: "tier-form__action" },
        }));
        const __VLS_38 = __VLS_37({
            type: "submit",
            ...{ class: "tier-form__action" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        /** @type {__VLS_StyleScopedClasses['tier-form__action']} */ ;
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        // @ts-ignore
        [saved, summaryText, summaryText,];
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
