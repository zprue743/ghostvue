import { GhostButton, GhostIcon, GhostSegmentedControl, GhostSegmentedControlItem, } from '@ghostvue/themes';
import ExportTheme from './files/ExportTheme.vue';
import OpenTheme from './files/OpenTheme.vue';
const { defineProps, defineModel, } = {};
const props = defineProps();
const mode = defineModel('mode', { required: true });
const settingsOpen = defineModel('settingsOpen', { required: true });
const { changed, canUndo, canRedo } = props.studio;
const modes = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
];
let __VLS_modelEmit;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(canUndo, {});
    __VLS_withDotValue(canRedo, {});
    __VLS_withDotValue(changed, {});
    __VLS_withDotValue(settingsOpen, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "theme-studio__history" },
        role: "group",
        'aria-label': "Changes",
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio__history']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "Undo", 'aria-disabled': (!canUndo.value), 'aria-keyshortcuts': "Control+Z Meta+Z",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        iconOnly: true,
        'aria-label': "Undo",
        'aria-disabled': (!canUndo.value),
        'aria-keyshortcuts': "Control+Z Meta+Z",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (__VLS_ctx.studio.undo),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostIcon} */
    GhostIcon;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        path: (['M8 5 4 9l4 4', 'M4 9h10a6 6 0 0 1 0 12h-3']),
    }));
    const __VLS_10 = __VLS_9({
        path: (['M8 5 4 9l4 4', 'M4 9h10a6 6 0 0 1 0 12h-3']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    // @ts-ignore
    [canUndo, studio,];
    let __VLS_13;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", iconOnly: true, 'aria-label': "Redo", 'aria-disabled': (!canRedo.value), 'aria-keyshortcuts': "Control+Shift+Z Meta+Shift+Z Control+Y",
    }));
    const __VLS_15 = __VLS_14({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        iconOnly: true,
        'aria-label': "Redo",
        'aria-disabled': (!canRedo.value),
        'aria-keyshortcuts': "Control+Shift+Z Meta+Shift+Z Control+Y",
    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
    let __VLS_18;
    const __VLS_19 = {
        /** @type {typeof __VLS_18.click} */
        onClick: (__VLS_ctx.studio.redo),
    };
    void __VLS_19;
    var __VLS_16;
    var __VLS_17;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_16.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostIcon} */
    GhostIcon;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        path: (['m16 5 4 4-4 4', 'M20 9H10a6 6 0 0 0 0 12h3']),
    }));
    const __VLS_23 = __VLS_22({
        path: (['m16 5 4 4-4 4', 'M20 9H10a6 6 0 0 0 0 12h3']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    // @ts-ignore
    [studio, canRedo,];
    let __VLS_26;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
        // @ts-ignore
        ...{ 'onClick': {} }, variant: "ghost", tone: "neutral", size: "sm", 'aria-disabled': (changed.value.size === 0),
    }));
    const __VLS_28 = __VLS_27({
        ...{ 'onClick': {} },
        variant: "ghost",
        tone: "neutral",
        size: "sm",
        'aria-disabled': (changed.value.size === 0),
    }, ...__VLS_functionalComponentArgsRest(__VLS_27));
    let __VLS_31;
    const __VLS_32 = {
        /** @type {typeof __VLS_31.click} */
        onClick: (__VLS_ctx.studio.resetAll),
    };
    void __VLS_32;
    var __VLS_29;
    var __VLS_30;
    const { default: __VLS_33 } = __VLS_nonNull(__VLS_29.slots);
    // @ts-ignore
    [studio, changed,];
    var __VLS_34 = {};
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostSegmentedControl | typeof GhostSegmentedControl} */
    GhostSegmentedControl;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
        // @ts-ignore
        modelValue: (__VLS_unwrap(mode, {})), size: "sm", 'aria-label': "Mode of the preview",
    }));
    const __VLS_38 = __VLS_37({
        modelValue: (__VLS_unwrap(mode, {})),
        size: "sm",
        'aria-label': "Mode of the preview",
    }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(modes, {})));
    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostSegmentedControlItem | typeof GhostSegmentedControlItem} */
        GhostSegmentedControlItem;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            key: (option.value), value: (option.value),
        }));
        const __VLS_45 = __VLS_44({
            key: (option.value),
            value: (option.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        (option.label);
        // @ts-ignore
        [mode, modes,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "theme-studio__files" },
        role: "group",
        'aria-label': "Theme file",
    });
    /** @type {__VLS_StyleScopedClasses['theme-studio__files']} */ ;
    const __VLS_49 = OpenTheme;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        studio: (__VLS_ctx.studio),
    }));
    const __VLS_51 = __VLS_50({
        studio: (__VLS_ctx.studio),
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    const __VLS_54 = ExportTheme;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        studio: (__VLS_ctx.studio),
    }));
    const __VLS_56 = __VLS_55({
        studio: (__VLS_ctx.studio),
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    let __VLS_59;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_60 = __VLS_asFunctionalComponent1(__VLS_59, new __VLS_59({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "theme-studio__toggle" }, variant: "outline", tone: "neutral", size: "sm", 'aria-label': "Theme settings", 'aria-expanded': (settingsOpen.value),
    }));
    const __VLS_61 = __VLS_60({
        ...{ 'onClick': {} },
        ...{ class: "theme-studio__toggle" },
        variant: "outline",
        tone: "neutral",
        size: "sm",
        'aria-label': "Theme settings",
        'aria-expanded': (settingsOpen.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_60));
    let __VLS_64;
    const __VLS_65 = {
        /** @type {typeof __VLS_64.click} */
        onClick: (...[$event]) => {
            void $event;
            return (settingsOpen.value = !settingsOpen.value);
            // @ts-ignore
            [studio, studio, settingsOpen, settingsOpen, settingsOpen,];
        },
    };
    void __VLS_65;
    /** @type {__VLS_StyleScopedClasses['theme-studio__toggle']} */ ;
    var __VLS_62;
    var __VLS_63;
    const { default: __VLS_66 } = __VLS_nonNull(__VLS_62.slots);
    // @ts-ignore
    [];
    var __VLS_35 = __VLS_34;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
const __VLS_export = {};
export default {};
