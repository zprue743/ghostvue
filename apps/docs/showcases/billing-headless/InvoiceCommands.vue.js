import { computed, ref } from 'vue';
import { GhostButton, GhostCommandPalette, GhostCommandPaletteContent, GhostCommandPaletteEmpty, GhostCommandPaletteGroup, GhostCommandPaletteInput, GhostCommandPaletteItem, GhostCommandPaletteLabel, GhostCommandPaletteList, GhostCommandPaletteOverlay, GhostCommandPaletteTitle, GhostCommandPaletteTrigger, } from '@ghostvue/vue';
import { invoiceActionIds, } from '../billing-ops/invoice-actions';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const EXPORT_COMMAND = 'export-csv';
const search = ref('');
function matches(label) {
    return label.toLowerCase().includes(search.value.trim().toLowerCase());
}
const visibleActions = computed(() => props.actions.filter((action) => action.visible && matches(action.label)));
function runCommand({ id }) {
    if (id === EXPORT_COMMAND) {
        emit('exportCsv');
        return;
    }
    const action = invoiceActionIds.find((entry) => entry === id);
    if (action)
        emit('run', action);
}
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
    __VLS_withDotValue(visibleActions, {});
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
        id: (__VLS_ctx.triggerId), as: (__VLS_unwrap(GhostButton, {})), dataVariant: "outline",
    }));
    const __VLS_10 = __VLS_9({
        id: (__VLS_ctx.triggerId),
        as: (__VLS_unwrap(GhostButton, {})),
        dataVariant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [search, triggerId, GhostButton,];
    let __VLS_14;
    /** @ts-ignore @type { | typeof GhostCommandPaletteOverlay} */
    GhostCommandPaletteOverlay;
    // @ts-ignore
    const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
        // @ts-ignore
        ...{ class: "ledger-scrim" },
    }));
    const __VLS_16 = __VLS_15({
        ...{ class: "ledger-scrim" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_15));
    /** @type {__VLS_StyleScopedClasses['ledger-scrim']} */ ;
    let __VLS_19;
    /** @ts-ignore @type { | typeof GhostCommandPaletteContent | typeof GhostCommandPaletteContent} */
    GhostCommandPaletteContent;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
        // @ts-ignore
        ...{ class: "ledger ledger-commands" },
    }));
    const __VLS_21 = __VLS_20({
        ...{ class: "ledger ledger-commands" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    /** @type {__VLS_StyleScopedClasses['ledger']} */ ;
    /** @type {__VLS_StyleScopedClasses['ledger-commands']} */ ;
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
        placeholder: "Search commands",
    }));
    const __VLS_33 = __VLS_32({
        placeholder: "Search commands",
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
    if (visibleActions.value.length) {
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        }));
        const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
        var __VLS_45;
        const { default: __VLS_47 } = __VLS_nonNull(__VLS_45.slots);
        let __VLS_48;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_49 = __VLS_asFunctionalComponent1(__VLS_48, new __VLS_48({
        // @ts-ignore
        }));
        const __VLS_50 = __VLS_49({}, ...__VLS_functionalComponentArgsRest(__VLS_49));
        var __VLS_51;
        const { default: __VLS_53 } = __VLS_nonNull(__VLS_51.slots);
        (__VLS_ctx.selection);
        // @ts-ignore
        [visibleActions, selection,];
        const __VLS_54 = __VLS_tryAsConstant((visibleActions.value));
        for (const [action] of __VLS_vFor(__VLS_nonNull(__VLS_54))) {
            let __VLS_55;
            /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
            GhostCommandPaletteItem;
            // @ts-ignore
            const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
                // @ts-ignore
                id: (action.id), key: (action.id), disabled: (!action.enabled), textValue: (action.label),
            }));
            const __VLS_57 = __VLS_56({
                id: (action.id),
                key: (action.id),
                disabled: (!action.enabled),
                textValue: (action.label),
            }, ...__VLS_functionalComponentArgsRest(__VLS_56));
            var __VLS_58;
            const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
            (action.label);
            // @ts-ignore
            [visibleActions,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    if (matches('Export CSV')) {
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostCommandPaletteGroup | typeof GhostCommandPaletteGroup} */
        GhostCommandPaletteGroup;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostCommandPaletteLabel | typeof GhostCommandPaletteLabel} */
        GhostCommandPaletteLabel;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        }));
        const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
        var __VLS_70;
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        // @ts-ignore
        [];
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostCommandPaletteItem | typeof GhostCommandPaletteItem} */
        GhostCommandPaletteItem;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            id: (__VLS_unwrap(EXPORT_COMMAND, {})), textValue: "Export CSV",
        }));
        const __VLS_75 = __VLS_74({
            id: (__VLS_unwrap(EXPORT_COMMAND, {})),
            textValue: "Export CSV",
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        var __VLS_76;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
        // @ts-ignore
        [EXPORT_COMMAND,];
        // @ts-ignore
        [];
    }
    let __VLS_79;
    /** @ts-ignore @type { | typeof GhostCommandPaletteEmpty | typeof GhostCommandPaletteEmpty} */
    GhostCommandPaletteEmpty;
    // @ts-ignore
    const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
    // @ts-ignore
    }));
    const __VLS_81 = __VLS_80({}, ...__VLS_functionalComponentArgsRest(__VLS_80));
    var __VLS_82;
    const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (!__VLS_ctx.selection) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "ledger-commands__hint" },
        });
        /** @type {__VLS_StyleScopedClasses['ledger-commands__hint']} */ ;
    }
    // @ts-ignore
    [selection,];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
