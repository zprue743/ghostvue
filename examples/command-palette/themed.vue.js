import { computed, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteGroup, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteLabel, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteSeparator, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, GhostKbd, } from '@ghostvue/themes';
import { useGhostHotkeys } from '@ghostvue/vue';
const groups = [
    {
        id: 'suggested',
        label: 'Suggested',
        commands: [
            { id: 'new-doc', label: 'New document', keys: ['mod', 'n'] },
            { id: 'search-docs', label: 'Search documents', keys: ['mod', 'p'] },
            { id: 'share', label: 'Share current document' },
        ],
    },
    {
        id: 'preferences',
        label: 'Preferences',
        commands: [
            { id: 'theme-dark', label: 'Switch to dark theme' },
            { id: 'theme-light', label: 'Switch to light theme' },
            { id: 'shortcuts', label: 'Keyboard shortcuts', keys: ['?'] },
        ],
    },
];
const palette = useTemplateRef('palette');
const search = ref('');
const lastCommand = ref('None yet');
/*
 * The application owns the shortcut that the trigger advertises. Mod+K is the
 * usual choice; this app binds Mod+J because its site search already owns
 * Mod+K. Focus returns to whatever was focused when the shortcut fired.
 */
useGhostHotkeys([
    {
        keys: ['mod', 'j'],
        handler: () => {
            palette.value?.open();
        },
        allowInEditable: true,
    },
]);
const visibleGroups = computed(() => {
    const query = search.value.trim().toLowerCase();
    return groups
        .map((group) => ({
        ...group,
        commands: group.commands.filter((command) => command.label.toLowerCase().includes(query)),
    }))
        .filter((group) => group.commands.length > 0);
});
function runCommand({ id }) {
    lastCommand.value =
        groups.flatMap((group) => group.commands).find((c) => c.id === id)?.label ??
            id;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "palette-themed" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-themed']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommand': {} }, ref: "palette", search: (__VLS_unwrap(search, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommand': {} },
        ref: "palette",
        search: (__VLS_unwrap(search, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.command} */
        onCommand: (runCommand),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTrigger | typeof GhostCommandPaletteTrigger} */
    GhostCommandPaletteTrigger;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), variant: "outline", 'aria-keyshortcuts': "Control+J Meta+J",
    }));
    const __VLS_10 = __VLS_9({
        as: (__VLS_unwrap(GhostButton, {})),
        variant: "outline",
        'aria-keyshortcuts': "Control+J Meta+J",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostKbd | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        keys: (['mod']),
    }));
    const __VLS_16 = __VLS_15({
        keys: (['mod']),
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    var __VLS_17;
    const { default: __VLS_19 } = __VLS_nonNull(__VLS_17.slots);
    // @ts-ignore
    [search, GhostButton,];
    // @ts-ignore
    [];
    let __VLS_20;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new __VLS_20({
    // @ts-ignore
    }));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
    GhostCommandPaletteTitle;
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
    /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
    GhostCommandPaletteInput;
    // @ts-ignore
    const __VLS_38 = __VLS_asFunctionalComponent1(__VLS_37, new __VLS_37({
        // @ts-ignore
        placeholder: "Type a command or search",
    }));
    const __VLS_39 = __VLS_38({
        placeholder: "Type a command or search",
    }, ...__VLS_functionalComponentArgsRest(__VLS_38));
    let __VLS_42;
    /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
    GhostCommandPaletteList;
    // @ts-ignore
    const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
    // @ts-ignore
    }));
    const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
    var __VLS_45;
    const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
    const __VLS_48 = __VLS_tryAsConstant((__VLS_unwrap(visibleGroups, {})));
    for (const [group, index] of __VLS_vFor(__VLS_nonNull(__VLS_48))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (group.id),
        });
        if (index > 0) {
            let __VLS_49;
            /** @ts-ignore @type { | typeof GhostCommandPaletteSeparator} */
            GhostCommandPaletteSeparator;
            // @ts-ignore
            const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
            // @ts-ignore
            }));
            const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        }
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        }));
        const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        let __VLS_60;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_61 = __VLS_asFunctionalComponent1(__VLS_60, new __VLS_60({
        // @ts-ignore
        }));
        const __VLS_62 = __VLS_61({}, ...__VLS_functionalComponentArgsRest(__VLS_61));
        var __VLS_63;
        const { default: __VLS_65 } = __VLS_nonNull(__VLS_63.slots);
        (group.label);
        // @ts-ignore
        [visibleGroups,];
        const __VLS_66 = __VLS_tryAsConstant((group.commands));
        for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_66))) {
            let __VLS_67;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
                // @ts-ignore
                id: (command.id), key: (command.id), textValue: (command.label), ...{ class: "palette-themed__item" },
            }));
            const __VLS_69 = __VLS_68({
                id: (command.id),
                key: (command.id),
                textValue: (command.label),
                ...{ class: "palette-themed__item" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_68));
            /** @type {__VLS_StyleScopedClasses['palette-themed__item']} */ ;
            var __VLS_70;
            const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "palette-themed__label" },
            });
            /** @type {__VLS_StyleScopedClasses['palette-themed__label']} */ ;
            (command.label);
            if (command.keys) {
                let __VLS_73;
                /** @ts-ignore @type { | typeof GhostKbd} */
                GhostKbd;
                // @ts-ignore
                const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
                    // @ts-ignore
                    keys: (command.keys),
                }));
                const __VLS_75 = __VLS_74({
                    keys: (command.keys),
                }, ...__VLS_functionalComponentArgsRest(__VLS_74));
            }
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
    let __VLS_78;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
    // @ts-ignore
    const __VLS_79 = __VLS_asFunctionalComponent1(__VLS_78, new __VLS_78({
    // @ts-ignore
    }));
    const __VLS_80 = __VLS_79({}, ...__VLS_functionalComponentArgsRest(__VLS_79));
    var __VLS_81;
    const { default: __VLS_83 } = __VLS_nonNull(__VLS_81.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "palette-themed__footer" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-themed__footer']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_84;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_85 = __VLS_asFunctionalComponent1(__VLS_84, new __VLS_84({
        // @ts-ignore
        keys: "up",
    }));
    const __VLS_86 = __VLS_85({
        keys: "up",
    }, ...__VLS_functionalComponentArgsRest(__VLS_85));
    let __VLS_89;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_90 = __VLS_asFunctionalComponent1(__VLS_89, new __VLS_89({
        // @ts-ignore
        keys: "down",
    }));
    const __VLS_91 = __VLS_90({
        keys: "down",
    }, ...__VLS_functionalComponentArgsRest(__VLS_90));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_94;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
        // @ts-ignore
        keys: "enter",
    }));
    const __VLS_96 = __VLS_95({
        keys: "enter",
    }, ...__VLS_functionalComponentArgsRest(__VLS_95));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    let __VLS_99;
    /** @ts-ignore @type { | typeof GhostKbd} */
    GhostKbd;
    // @ts-ignore
    const __VLS_100 = __VLS_asFunctionalComponent1(__VLS_99, new __VLS_99({
        // @ts-ignore
        keys: "esc",
    }));
    const __VLS_101 = __VLS_100({
        keys: "esc",
    }, ...__VLS_functionalComponentArgsRest(__VLS_100));
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "palette-themed__status" },
    });
    /** @type {__VLS_StyleScopedClasses['palette-themed__status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(lastCommand, {}));
    // @ts-ignore
    [lastCommand,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
