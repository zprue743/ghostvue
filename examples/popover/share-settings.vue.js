import { computed, ref, useId } from 'vue';
import { GhostAvatar, GhostBadge, GhostButton, GhostCard, GhostPopover, GhostPopoverClose, GhostPopoverContent, GhostPopoverTrigger, GhostRadioGroup, GhostRadioGroupItem, GhostSegmentedControl, GhostSegmentedControlItem, GhostSwitch, } from '@ghostvue/themes';
/*
 * Deterministic seed data. Settings apply as soon as they change, the way
 * sharing panels in document tools usually behave, so there is no Save step:
 * the card summary, a polite live region, always reflects the current state.
 */
const collaborators = [
    { name: 'Priya Patel', email: 'priya@northstar.example', role: 'Owner' },
    { name: 'Marcus Chen', email: 'marcus@northstar.example', role: 'Editor' },
    { name: 'Lena Vogel', email: 'lena@northstar.example', role: 'Viewer' },
];
const accessOptions = [
    {
        value: 'restricted',
        label: 'Restricted',
        hint: 'Only the people listed on the plan.',
    },
    {
        value: 'workspace',
        label: 'Northstar Studio workspace',
        hint: 'Anyone signed in at Northstar Studio.',
    },
    {
        value: 'link',
        label: 'Anyone with the link',
        hint: 'No sign-in needed.',
    },
];
const roleLabels = {
    view: 'view',
    comment: 'comment on',
    edit: 'edit',
};
const access = ref('restricted');
const linkRole = ref('view');
const allowReshare = ref(true);
const allowDownload = ref(false);
const headingId = useId();
const restricted = computed(() => access.value === 'restricted');
const policy = computed(() => {
    const invite = allowReshare.value
        ? 'Editors can invite others'
        : 'Only the owner can invite';
    const download = allowDownload.value
        ? 'viewers can download'
        : 'downloads are off for viewers';
    return `${invite}; ${download}.`;
});
const summary = computed(() => {
    if (restricted.value)
        return 'Only the 3 people listed can open this plan.';
    const audience = access.value === 'workspace'
        ? 'Anyone at Northstar Studio'
        : 'Anyone with the link';
    return `${audience} can ${roleLabels[linkRole.value]} this plan.`;
});
function isAccess(value) {
    return accessOptions.some((option) => option.value === value);
}
function isLinkRole(value) {
    return value === 'view' || value === 'comment' || value === 'edit';
}
function setAccess(value) {
    if (isAccess(value))
        access.value = value;
}
function setLinkRole(value) {
    // Segmented controls emit `undefined` when deselectable; this one is not, but
    // the guard keeps the role a known value either way.
    if (isLinkRole(value))
        linkRole.value = value;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(restricted, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['share__summary']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "share" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "share" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['share']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share__header" },
        });
        /** @type {__VLS_StyleScopedClasses['share__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "share__title" },
        });
        /** @type {__VLS_StyleScopedClasses['share__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "share__meta" },
        });
        /** @type {__VLS_StyleScopedClasses['share__meta']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "share__people" },
        'aria-label': "People with access",
    });
    /** @type {__VLS_StyleScopedClasses['share__people']} */ ;
    const __VLS_7 = __VLS_tryAsConstant((__VLS_unwrap(collaborators, {})));
    for (const [person] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (person.email),
            ...{ class: "share__person" },
        });
        /** @type {__VLS_StyleScopedClasses['share__person']} */ ;
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostAvatar} */
        GhostAvatar;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            name: (person.name),
        }));
        const __VLS_10 = __VLS_9({
            name: (person.name),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share__identity" },
        });
        /** @type {__VLS_StyleScopedClasses['share__identity']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "share__name" },
        });
        /** @type {__VLS_StyleScopedClasses['share__name']} */ ;
        (person.name);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "share__email" },
        });
        /** @type {__VLS_StyleScopedClasses['share__email']} */ ;
        (person.email);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostBadge | typeof GhostBadge} */
        GhostBadge;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
            // @ts-ignore
            tone: (person.role === 'Owner' ? 'accent' : 'neutral'),
        }));
        const __VLS_15 = __VLS_14({
            tone: (person.role === 'Owner' ? 'accent' : 'neutral'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        (person.role);
        // @ts-ignore
        [collaborators,];
        // @ts-ignore
        [];
    }
    {
        const { footer: __VLS_19 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['share__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share__state" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['share__state']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "share__summary" },
        });
        /** @type {__VLS_StyleScopedClasses['share__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "share__policy" },
        });
        /** @type {__VLS_StyleScopedClasses['share__policy']} */ ;
        (__VLS_unwrap(policy, {}));
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
        GhostPopover;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
        // @ts-ignore
        }));
        const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
        var __VLS_23;
        const { default: __VLS_25 } = __VLS_nonNull(__VLS_23.slots);
        let __VLS_26;
        /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
        GhostPopoverTrigger;
        // @ts-ignore
        const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline",
        }));
        const __VLS_28 = __VLS_27({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_27));
        var __VLS_29;
        const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
        // @ts-ignore
        [summary, policy, GhostButton,];
        let __VLS_32;
        /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
        GhostPopoverContent;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            portal: (false), offset: (8), shift: ({ padding: 8 }), flip: ({ padding: 8 }), placement: "bottom-end", strategy: "fixed", 'aria-labelledby': (__VLS_unwrap(headingId, {})),
        }));
        const __VLS_34 = __VLS_33({
            portal: (false),
            offset: (8),
            shift: ({ padding: 8 }),
            flip: ({ padding: 8 }),
            placement: "bottom-end",
            strategy: "fixed",
            'aria-labelledby': (__VLS_unwrap(headingId, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
        var __VLS_35;
        const { default: __VLS_37 } = __VLS_nonNull(__VLS_35.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share-panel" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share-panel__header" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            id: (__VLS_unwrap(headingId, {})),
            ...{ class: "share-panel__title" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__title']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "share-panel__copy" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__copy']} */ ;
        let __VLS_38;
        /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
        GhostRadioGroup;
        // @ts-ignore
        const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(access, {})), name: "general-access", ...{ class: "share-panel__options" },
        }));
        const __VLS_40 = __VLS_39({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(access, {})),
            name: "general-access",
            ...{ class: "share-panel__options" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_39));
        let __VLS_43;
        const __VLS_44 = {
            /** @type {typeof __VLS_43.'update:modelValue'} */
            'onUpdate:modelValue': (setAccess),
        };
        void __VLS_44;
        /** @type {__VLS_StyleScopedClasses['share-panel__options']} */ ;
        var __VLS_41;
        var __VLS_42;
        const { default: __VLS_45 } = __VLS_nonNull(__VLS_41.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
            ...{ class: "share-panel__label" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__label']} */ ;
        const __VLS_46 = __VLS_tryAsConstant((__VLS_unwrap(accessOptions, {})));
        for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_46))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                key: (option.value),
                ...{ class: "share-panel__option" },
            });
            /** @type {__VLS_StyleScopedClasses['share-panel__option']} */ ;
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
            GhostRadioGroupItem;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                value: (option.value),
            }));
            const __VLS_49 = __VLS_48({
                value: (option.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "share-panel__option-text" },
            });
            /** @type {__VLS_StyleScopedClasses['share-panel__option-text']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "share-panel__option-label" },
            });
            /** @type {__VLS_StyleScopedClasses['share-panel__option-label']} */ ;
            (option.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "share-panel__hint" },
            });
            /** @type {__VLS_StyleScopedClasses['share-panel__hint']} */ ;
            (option.hint);
            // @ts-ignore
            [headingId, headingId, access, accessOptions,];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share-panel__group" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__group']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            id: (`${__VLS_unwrap(headingId, {})}-role`),
            ...{ class: "share-panel__label" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__label']} */ ;
        let __VLS_52;
        /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
        GhostSegmentedControl;
        // @ts-ignore
        const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(linkRole, {})), disabled: (restricted.value), 'aria-labelledby': (`${__VLS_unwrap(headingId, {})}-role`), 'aria-describedby': (restricted.value ? `${__VLS_unwrap(headingId, {})}-role-hint` : undefined), ...{ class: "share-panel__roles" },
        }));
        const __VLS_54 = __VLS_53({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (__VLS_unwrap(linkRole, {})),
            disabled: (restricted.value),
            'aria-labelledby': (`${__VLS_unwrap(headingId, {})}-role`),
            'aria-describedby': (restricted.value ? `${__VLS_unwrap(headingId, {})}-role-hint` : undefined),
            ...{ class: "share-panel__roles" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_53));
        let __VLS_57;
        const __VLS_58 = {
            /** @type {typeof __VLS_57.'update:modelValue'} */
            'onUpdate:modelValue': (setLinkRole),
        };
        void __VLS_58;
        /** @type {__VLS_StyleScopedClasses['share-panel__roles']} */ ;
        var __VLS_55;
        var __VLS_56;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_55.slots);
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
            // @ts-ignore
            value: "view",
        }));
        const __VLS_62 = __VLS_61({
            value: "view",
        }, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        // @ts-ignore
        [headingId, headingId, headingId, linkRole, restricted, restricted,];
        let __VLS_66;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_67 = __VLS_asFunctionalComponent1(__VLS_66, new __VLS_66({
            // @ts-ignore
            value: "comment",
        }));
        const __VLS_68 = __VLS_67({
            value: "comment",
        }, ...__VLS_functionalComponentArgsRest(__VLS_67));
        var __VLS_69;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_69.slots);
        // @ts-ignore
        [];
        let __VLS_72;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
            // @ts-ignore
            value: "edit",
        }));
        const __VLS_74 = __VLS_73({
            value: "edit",
        }, ...__VLS_functionalComponentArgsRest(__VLS_73));
        var __VLS_75;
        const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        if (restricted.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (`${__VLS_unwrap(headingId, {})}-role-hint`),
                ...{ class: "share-panel__hint" },
            });
            /** @type {__VLS_StyleScopedClasses['share-panel__hint']} */ ;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share-panel__switches" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__switches']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`${__VLS_unwrap(headingId, {})}-reshare`),
            ...{ class: "share-panel__switch-label" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__switch-label']} */ ;
        let __VLS_78;
        /** @ts-ignore @type { | typeof GhostSwitch} */
        GhostSwitch;
        // @ts-ignore
        const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
            // @ts-ignore
            id: (`${__VLS_unwrap(headingId, {})}-reshare`), modelValue: (__VLS_unwrap(allowReshare, {})),
        }));
        const __VLS_80 = __VLS_79({
            id: (`${__VLS_unwrap(headingId, {})}-reshare`),
            modelValue: (__VLS_unwrap(allowReshare, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_79));
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            for: (`${__VLS_unwrap(headingId, {})}-download`),
            ...{ class: "share-panel__switch-label" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__switch-label']} */ ;
        let __VLS_83;
        /** @ts-ignore @type { | typeof GhostSwitch} */
        GhostSwitch;
        // @ts-ignore
        const __VLS_84 = __VLS_asFunctionalComponent1(__VLS_83, new __VLS_83({
            // @ts-ignore
            id: (`${__VLS_unwrap(headingId, {})}-download`), modelValue: (__VLS_unwrap(allowDownload, {})),
        }));
        const __VLS_85 = __VLS_84({
            id: (`${__VLS_unwrap(headingId, {})}-download`),
            modelValue: (__VLS_unwrap(allowDownload, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_84));
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "share-panel__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['share-panel__actions']} */ ;
        let __VLS_88;
        /** @ts-ignore @type { | typeof GhostPopoverClose | typeof GhostPopoverClose} */
        GhostPopoverClose;
        // @ts-ignore
        const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), size: "sm",
        }));
        const __VLS_90 = __VLS_89({
            as: (__VLS_unwrap(GhostButton, {})),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_89));
        var __VLS_91;
        const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
        // @ts-ignore
        [GhostButton, headingId, headingId, headingId, headingId, headingId, restricted, allowReshare, allowDownload,];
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
