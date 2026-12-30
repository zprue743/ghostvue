import { computed, ref } from 'vue';
import { GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteGroup, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteLabel, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteSeparator, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, } from '@ghostvue/vue';
// Static catalog keyed by the same ids the items emit on `command`.
const groups = [
    {
        id: 'navigation',
        label: 'Navigation',
        commands: [
            { id: 'go-dashboard', label: 'Go to dashboard' },
            { id: 'go-issues', label: 'Go to issues' },
            { id: 'go-billing', label: 'Go to billing', disabled: true },
        ],
    },
    {
        id: 'actions',
        label: 'Actions',
        commands: [
            { id: 'create-issue', label: 'Create issue' },
            { id: 'invite-member', label: 'Invite teammate' },
        ],
    },
];
const search = ref('');
const lastCommand = ref('None yet');
// The palette never filters: the consumer decides which items are mounted.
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
    const command = groups
        .flatMap((group) => group.commands)
        .find((entry) => entry.id === id);
    lastCommand.value = command?.label ?? id;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCommandPalette | typeof GhostCommandPalette} */
    GhostCommandPalette;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onCommand': {} }, search: (__VLS_unwrap(search, {})),
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onCommand': {} },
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
    }));
    const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [search,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ class: "command-palette-demo__overlay" },
    }));
    const __VLS_16 = __VLS_15({
        ...{ class: "command-palette-demo__overlay" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    /** @type {__VLS_StyleScopedClasses['command-palette-demo__overlay']} */ ;
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "command-palette-demo" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "command-palette-demo" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['command-palette-demo']} */ ;
    var __VLS_22;
    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
    let __VLS_25;
    /** @ts-ignore @type { | typeof GhostCommandPaletteTitle | typeof GhostCommandPaletteTitle} */
    GhostCommandPaletteTitle;
    // @ts-ignore
    const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
    // @ts-ignore
    }));
    const __VLS_27 = __VLS_26({}, ...__VLS_functionalComponentArgsRest(__VLS_26));
    var __VLS_28;
    const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
    // @ts-ignore
    [];
    let __VLS_31;
    /** @ts-ignore @type { | typeof GhostCommandPaletteInput} */
    GhostCommandPaletteInput;
    // @ts-ignore
    const __VLS_32 = __VLS_asFunctionalComponent1(__VLS_31, new __VLS_31({
        // @ts-ignore
        placeholder: "Type a command",
    }));
    const __VLS_33 = __VLS_32({
        placeholder: "Type a command",
    }, ...__VLS_functionalComponentArgsRest(__VLS_32));
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostCommandPaletteList | typeof GhostCommandPaletteList} */
    GhostCommandPaletteList;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(visibleGroups, {})));
    for (const [group, index] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (group.id),
        });
        if (index > 0) {
            let __VLS_43;
            /** @ts-ignore @type { | typeof GhostCommandPaletteSeparator} */
            GhostCommandPaletteSeparator;
            // @ts-ignore
            const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            }));
            const __VLS_45 = __VLS_44({}, ...__VLS_functionalComponentArgsRest(__VLS_44));
        }
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        }));
        const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        let __VLS_54;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        }));
        const __VLS_56 = __VLS_55({}, ...__VLS_functionalComponentArgsRest(__VLS_55));
        var __VLS_57;
        const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
        (group.label);
        // @ts-ignore
        [visibleGroups,];
        const __VLS_60 = __VLS_tryAsConstant((group.commands));
        for (const [command] of __VLS_vFor(__VLS_nonNull(__VLS_60))) {
            let __VLS_61;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
                // @ts-ignore
                id: (command.id), key: (command.id), disabled: (command.disabled === true),
            }));
            const __VLS_63 = __VLS_62({
                id: (command.id),
                key: (command.id),
                disabled: (command.disabled === true),
            }, ...__VLS_functionalComponentArgsRest(__VLS_62));
            var __VLS_64;
            const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
            (command.label);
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
    let __VLS_67;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
    // @ts-ignore
    const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
    // @ts-ignore
    }));
    const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
    var __VLS_70;
    const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.output, __VLS_intrinsics.output)({});
    (__VLS_unwrap(lastCommand, {}));
    // @ts-ignore
    [lastCommand,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
