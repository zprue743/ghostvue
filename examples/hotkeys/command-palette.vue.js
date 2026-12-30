import { ref } from 'vue';
import { GhostButton, GhostCard, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, GhostInput, GhostKbd, GhostSwitch, } from '@ghostvue/themes';
import { useGhostHotkeys } from '@ghostvue/vue';
const issues = ref(['Export skips archived projects', 'Invoice total is empty']);
const singleKeys = ref(true);
const paletteOpen = ref(false);
const commands = [
    { id: 'new-issue', label: 'New issue' },
    { id: 'clear', label: 'Clear the list' },
];
function addIssue() {
    issues.value.push(`Untitled issue ${String(issues.value.length + 1)}`);
}
function runCommand({ id }) {
    if (id === 'new-issue')
        addIssue();
    else
        issues.value = [];
}
// Mod+K is the usual choice. This page uses Mod+J, because the search of the
// documentation site owns Mod+K.
useGhostHotkeys([
    {
        keys: ['mod', 'j'],
        handler: () => {
            paletteOpen.value = true;
        },
        allowInEditable: true,
    },
    { keys: 'n', handler: addIssue, disabled: () => !singleKeys.value },
]);
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(singleKeys, {});
    __VLS_withDotValue(issues, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['issue-keys__list']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "issue-keys" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "issue-keys" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['issue-keys']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "issue-keys__bar" },
        });
        /** @type {__VLS_StyleScopedClasses['issue-keys__bar']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-keyshortcuts': (singleKeys.value ? 'N' : undefined),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            'aria-keyshortcuts': (singleKeys.value ? 'N' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (addIssue),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        if (singleKeys.value) {
            let __VLS_15;
            /** @ts-ignore @type { | typeof GhostKbd} */
            GhostKbd;
            // @ts-ignore
            const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
                // @ts-ignore
                keys: "n", size: "sm",
            }));
            const __VLS_17 = __VLS_16({
                keys: "n",
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        }
        // @ts-ignore
        [singleKeys, singleKeys,];
        let __VLS_20;
        /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
        GhostCommandPalette;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
            // @ts-ignore
            ...{ 'onCommand': {} }, open: (__VLS_unwrap(paletteOpen, {})),
        }));
        const __VLS_22 = __VLS_21({
            ...{ 'onCommand': {} },
            open: (__VLS_unwrap(paletteOpen, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        let __VLS_25;
        const __VLS_26 = {
            /** @type {typeof __VLS_25.command} */
            onCommand: (runCommand),
        };
        void __VLS_26;
        var __VLS_23;
        var __VLS_24;
        const { default: __VLS_27 } = __VLS_nonNull(__VLS_23.slots);
        let __VLS_28;
        /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
        GhostCommandPaletteTrigger;
        // @ts-ignore
        const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "outline", 'aria-keyshortcuts': "Control+J Meta+J",
        }));
        const __VLS_30 = __VLS_29({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "outline",
            'aria-keyshortcuts': "Control+J Meta+J",
        }, ...__VLS_functionalComponentArgsRest(__VLS_29));
        var __VLS_31;
        const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostKbd} */
        GhostKbd;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            keys: (['mod', 'j']), size: "sm",
        }));
        const __VLS_36 = __VLS_35({
            keys: (['mod', 'j']),
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        // @ts-ignore
        [paletteOpen, GhostButton,];
        let __VLS_39;
        /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
        GhostCommandPaletteOverlay;
        // @ts-ignore
        const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
        // @ts-ignore
        }));
        const __VLS_41 = __VLS_40({}, ...__VLS_functionalComponentArgsRest(__VLS_40));
        let __VLS_44;
        /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
        GhostCommandPaletteContent;
        // @ts-ignore
        const __VLS_45 = __VLS_asFunctionalComponent1(__VLS_44, new __VLS_44({
        // @ts-ignore
        }));
        const __VLS_46 = __VLS_45({}, ...__VLS_functionalComponentArgsRest(__VLS_45));
        var __VLS_47;
        const { default: __VLS_49 } = __VLS_nonNull(__VLS_47.slots);
        let __VLS_50;
        /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
        GhostCommandPaletteTitle;
        // @ts-ignore
        const __VLS_51 = __VLS_asFunctionalComponent1(__VLS_50, new __VLS_50({
        // @ts-ignore
        }));
        const __VLS_52 = __VLS_51({}, ...__VLS_functionalComponentArgsRest(__VLS_51));
        var __VLS_53;
        const { default: __VLS_55 } = __VLS_nonNull(__VLS_53.slots);
        // @ts-ignore
        [];
        let __VLS_56;
        /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
        GhostCommandPaletteInput;
        // @ts-ignore
        const __VLS_57 = __VLS_asFunctionalComponent1(__VLS_56, new __VLS_56({
            // @ts-ignore
            placeholder: "Type a command",
        }));
        const __VLS_58 = __VLS_57({
            placeholder: "Type a command",
        }, ...__VLS_functionalComponentArgsRest(__VLS_57));
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
        GhostCommandPaletteList;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        const __VLS_67 = __VLS_tryAsConstant((__VLS_unwrap(commands, {})));
        for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_67))) {
            let __VLS_68;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                id: (command.id), key: (command.id),
            }));
            const __VLS_70 = __VLS_69({
                id: (command.id),
                key: (command.id),
            }, ...__VLS_functionalComponentArgsRest(__VLS_69));
            var __VLS_71;
            const { default: __VLS_73 } = __VLS_nonNull(__VLS_71.slots);
            (command.label);
            // @ts-ignore
            [commands,];
            // @ts-ignore
            [];
        }
        let __VLS_74;
        /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
        GhostCommandPaletteEmpty;
        // @ts-ignore
        const __VLS_75 = __VLS_asFunctionalComponent1(__VLS_74, new __VLS_74({
        // @ts-ignore
        }));
        const __VLS_76 = __VLS_75({}, ...__VLS_functionalComponentArgsRest(__VLS_75));
        var __VLS_77;
        const { default: __VLS_79 } = __VLS_nonNull(__VLS_77.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "issue-keys__body" },
    });
    /** @type {__VLS_StyleScopedClasses['issue-keys__body']} */ ;
    let __VLS_80;
    /** @ts-ignore @type { | typeof GhostInput} */
    GhostInput;
    // @ts-ignore
    const __VLS_81 = __VLS_asFunctionalComponent1(__VLS_80, new __VLS_80({
        // @ts-ignore
        ...{ class: "issue-keys__comment" }, 'aria-label': "Comment", placeholder: "Type n here: no new issue",
    }));
    const __VLS_82 = __VLS_81({
        ...{ class: "issue-keys__comment" },
        'aria-label': "Comment",
        placeholder: "Type n here: no new issue",
    }, ...__VLS_functionalComponentArgsRest(__VLS_81));
    /** @type {__VLS_StyleScopedClasses['issue-keys__comment']} */ ;
    if (issues.value.length > 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "issue-keys__list" },
        });
        /** @type {__VLS_StyleScopedClasses['issue-keys__list']} */ ;
        const __VLS_85 = __VLS_tryAsConstant((issues.value));
        for (const [issue] of __VLS_vFor(__VLS_nonNull(__VLS_85))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (issue),
            });
            (issue);
            // @ts-ignore
            [issues, issues,];
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "issue-keys__list" },
        });
        /** @type {__VLS_StyleScopedClasses['issue-keys__list']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "issue-keys__setting" },
    });
    /** @type {__VLS_StyleScopedClasses['issue-keys__setting']} */ ;
    let __VLS_86;
    /** @ts-ignore @type { | typeof GhostSwitch} */
    GhostSwitch;
    // @ts-ignore
    const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
        // @ts-ignore
        id: "single-keys", modelValue: (singleKeys.value),
    }));
    const __VLS_88 = __VLS_87({
        id: "single-keys",
        modelValue: (singleKeys.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_87));
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        for: "single-keys",
    });
    // @ts-ignore
    [singleKeys,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
