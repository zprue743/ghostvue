import { computed, ref, useId } from 'vue';
import { GhostButton, GhostDropdownMenu, GhostDropdownMenuCheckboxItem, GhostDropdownMenuContent, GhostDropdownMenuGroup, GhostDropdownMenuItem, GhostDropdownMenuLabel, GhostDropdownMenuRadioGroup, GhostDropdownMenuRadioItem, GhostDropdownMenuSeparator, GhostDropdownMenuTrigger, } from '@ghostvue/themes';
const defaults = { unreadFirst: true, previews: true, sort: 'newest' };
const unreadFirst = ref(defaults.unreadFirst);
const previews = ref(defaults.previews);
const sort = ref(defaults.sort);
const sortOptions = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'sender', label: 'Sender A–Z' },
];
const showLabelId = useId();
const sortLabelId = useId();
const summary = computed(() => [
    sortOptions.find((option) => option.value === sort.value)?.label,
    unreadFirst.value ? 'unread on top' : null,
    previews.value ? 'previews on' : 'previews off',
]
    .filter(Boolean)
    .join(' · '));
// The radio group emits plain strings; accept only the options listed above.
function setSort(value) {
    const option = sortOptions.find((candidate) => candidate.value === value);
    if (option)
        sort.value = option.value;
}
function resetView() {
    unreadFirst.value = defaults.unreadFirst;
    previews.value = defaults.previews;
    sort.value = defaults.sort;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "inbox-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox-bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "inbox-bar__summary" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox-bar__summary']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "inbox-bar__title" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox-bar__title']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "inbox-bar__meta" },
    });
    /** @type {__VLS_StyleScopedClasses['inbox-bar__meta']} */ ;
    (__VLS_unwrap(summary, {}));
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", tone: "neutral",
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [summary, GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
        // @ts-ignore
        placement: "bottom-end", offset: (4),
    }));
    const __VLS_14 = __VLS_13({
        placement: "bottom-end",
        offset: (4),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostDropdownMenuGroup | typeof GhostDropdownMenuGroup} */
    GhostDropdownMenuGroup;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
        // @ts-ignore
        'aria-labelledby': (__VLS_unwrap(showLabelId, {})),
    }));
    const __VLS_20 = __VLS_19({
        'aria-labelledby': (__VLS_unwrap(showLabelId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostDropdownMenuLabel | typeof GhostDropdownMenuLabel} */
    GhostDropdownMenuLabel;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        id: (__VLS_unwrap(showLabelId, {})),
    }));
    const __VLS_26 = __VLS_25({
        id: (__VLS_unwrap(showLabelId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    // @ts-ignore
    [showLabelId, showLabelId,];
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostDropdownMenuCheckboxItem | typeof GhostDropdownMenuCheckboxItem} */
    GhostDropdownMenuCheckboxItem;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
        // @ts-ignore
        checked: (__VLS_unwrap(unreadFirst, {})),
    }));
    const __VLS_32 = __VLS_31({
        checked: (__VLS_unwrap(unreadFirst, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    // @ts-ignore
    [unreadFirst,];
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostDropdownMenuCheckboxItem | typeof GhostDropdownMenuCheckboxItem} */
    GhostDropdownMenuCheckboxItem;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        checked: (__VLS_unwrap(previews, {})),
    }));
    const __VLS_38 = __VLS_37({
        checked: (__VLS_unwrap(previews, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    // @ts-ignore
    [previews,];
    // @ts-ignore
    [];
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
    GhostDropdownMenuSeparator;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    let __VLS_47;
    /** @ts-ignore @type { | typeof GhostDropdownMenuLabel | typeof GhostDropdownMenuLabel} */
    GhostDropdownMenuLabel;
    // @ts-ignore
    const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        id: (__VLS_unwrap(sortLabelId, {})),
    }));
    const __VLS_49 = __VLS_48({
        id: (__VLS_unwrap(sortLabelId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_48));
    var __VLS_50;
    const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
    // @ts-ignore
    [sortLabelId,];
    let __VLS_53;
    /** @ts-ignore @type { | typeof GhostDropdownMenuRadioGroup | typeof GhostDropdownMenuRadioGroup} */
    GhostDropdownMenuRadioGroup;
    // @ts-ignore
    const __VLS_54 = __VLS_asFunctionalComponent1(__VLS_53, new __VLS_53({
        // @ts-ignore
        ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(sort, {})), 'aria-labelledby': (__VLS_unwrap(sortLabelId, {})),
    }));
    const __VLS_55 = __VLS_54({
        ...{ 'onUpdate:modelValue': {} },
        modelValue: (__VLS_unwrap(sort, {})),
        'aria-labelledby': (__VLS_unwrap(sortLabelId, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_54));
    let __VLS_58;
    const __VLS_59 = {
        /** @type {typeof __VLS_58.'update:modelValue'} */
        'onUpdate:modelValue': (setSort),
    };
    void __VLS_59;
    var __VLS_56;
    var __VLS_57;
    const { default: __VLS_60 } = __VLS_nonNull(__VLS_56.slots);
    const __VLS_61 = __VLS_tryAsConstant((__VLS_unwrap(sortOptions, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_61))) {
        let __VLS_62;
        /** @ts-ignore @type { | typeof GhostDropdownMenuRadioItem | typeof GhostDropdownMenuRadioItem} */
        GhostDropdownMenuRadioItem;
        // @ts-ignore
        const __VLS_63 = __VLS_asFunctionalComponent1(__VLS_62, new __VLS_62({
            // @ts-ignore
            key: (option.value), value: (option.value),
        }));
        const __VLS_64 = __VLS_63({
            key: (option.value),
            value: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_63));
        var __VLS_65;
        const { default: __VLS_67 } = __VLS_nonNull(__VLS_65.slots);
        (option.label);
        // @ts-ignore
        [sortLabelId, sort, sortOptions,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_68;
    /** @ts-ignore @type { | typeof GhostDropdownMenuSeparator} */
    GhostDropdownMenuSeparator;
    // @ts-ignore
    const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
    // @ts-ignore
    }));
    const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
    let __VLS_73;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_75 = __VLS_74({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_74));
    let __VLS_78;
    const __VLS_79 = {
        /** @type {typeof __VLS_78.select} */
        onSelect: (resetView),
    };
    void __VLS_79;
    var __VLS_76;
    var __VLS_77;
    const { default: __VLS_80 } = __VLS_nonNull(__VLS_76.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
        'data-part': "item-indicator",
        'aria-hidden': "true",
    });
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
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
