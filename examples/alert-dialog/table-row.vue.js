import { computed, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostAlertDialog, GhostButton, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostTable, } from '@ghostvue/themes';
import { GhostTableBody, GhostTableCell, GhostTableHead, GhostTableHeaderCell, GhostTableRow, } from '@ghostvue/vue';
const keys = ref([
    { id: 'web', name: 'Website', created: 'Jan 14' },
    { id: 'mobile', name: 'Mobile app', created: 'Feb 2' },
    { id: 'reports', name: 'Nightly reports', created: 'Mar 9' },
]);
const root = useTemplateRef('root');
const heading = useTemplateRef('heading');
const open = shallowRef(false);
const status = shallowRef('');
// Kept after the dialog closes, so its text does not change while it fades.
const target = shallowRef(null);
// The row that takes the place of the deleted one, or null.
const nextId = shallowRef(null);
const title = computed(() => `Delete the ${target.value?.name ?? ''} key?`);
function askToDelete(key) {
    target.value = key;
    nextId.value = null;
    open.value = true;
}
async function deleteKey() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const index = keys.value.findIndex(({ id }) => id === target.value?.id);
    const [deleted] = keys.value.splice(index, 1);
    nextId.value = (keys.value[index] ?? keys.value[index - 1])?.id ?? null;
    status.value = `Deleted the ${deleted?.name ?? ''} key.`;
}
/*
 * After Cancel the row's menu button is still there, so null sends focus back
 * to it. After a delete it is gone: focus goes to the row that took its place,
 * or to the heading when the list is empty.
 */
function returnFocus() {
    if (keys.value.some(({ id }) => id === target.value?.id))
        return null;
    return (root.value?.querySelector(`[data-key-menu="${String(nextId.value)}"]`) ?? heading.value);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "api-keys" },
    });
    /** @type {__VLS_StyleScopedClasses['api-keys']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ref: "heading",
        ...{ class: "api-keys__heading" },
        tabindex: "-1",
    });
    /** @type {__VLS_StyleScopedClasses['api-keys__heading']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostTable | typeof GhostTable} */
    GhostTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "API keys",
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "API keys",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostTableHead | typeof GhostTableHead} */
    GhostTableHead;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
    // @ts-ignore
    }));
    const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
    GhostTableRow;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    let __VLS_18;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
    // @ts-ignore
    }));
    const __VLS_20 = __VLS_19({}, ...__VLS_functionalComponentArgsRest(__VLS_19));
    var __VLS_21;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
    // @ts-ignore
    }));
    const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
    var __VLS_27;
    const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_30;
    /** @ts-ignore @type { | typeof GhostTableHeaderCell | typeof GhostTableHeaderCell} */
    GhostTableHeaderCell;
    // @ts-ignore
    const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
    // @ts-ignore
    }));
    const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
    var __VLS_33;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
    let __VLS_36;
    /** @ts-ignore @type { | typeof GhostTableBody | typeof GhostTableBody} */
    GhostTableBody;
    // @ts-ignore
    const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
    // @ts-ignore
    }));
    const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
    var __VLS_39;
    const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
    const __VLS_42 = __VLS_tryAsConstant((__VLS_unwrap(keys, {})));
    for (const [key] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
        let __VLS_43;
        /** @ts-ignore @type { | typeof GhostTableRow | typeof GhostTableRow} */
        GhostTableRow;
        // @ts-ignore
        const __VLS_44 = __VLS_asFunctionalComponent1(__VLS_43, new __VLS_43({
            // @ts-ignore
            key: (key.id),
        }));
        const __VLS_45 = __VLS_44({
            key: (key.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_44));
        var __VLS_46;
        const { default: __VLS_48 } = __VLS_nonNull(__VLS_46.slots);
        let __VLS_49;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        }));
        const __VLS_51 = __VLS_50({}, ...__VLS_functionalComponentArgsRest(__VLS_50));
        var __VLS_52;
        const { default: __VLS_54 } = __VLS_nonNull(__VLS_52.slots);
        (key.name);
        // @ts-ignore
        [keys,];
        let __VLS_55;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
        // @ts-ignore
        }));
        const __VLS_57 = __VLS_56({}, ...__VLS_functionalComponentArgsRest(__VLS_56));
        var __VLS_58;
        const { default: __VLS_60 } = __VLS_nonNull(__VLS_58.slots);
        (key.created);
        // @ts-ignore
        [];
        let __VLS_61;
        /** @ts-ignore @type { | typeof GhostTableCell | typeof GhostTableCell} */
        GhostTableCell;
        // @ts-ignore
        const __VLS_62 = __VLS_asFunctionalComponent1(__VLS_61, new __VLS_61({
        // @ts-ignore
        }));
        const __VLS_63 = __VLS_62({}, ...__VLS_functionalComponentArgsRest(__VLS_62));
        var __VLS_64;
        const { default: __VLS_66 } = __VLS_nonNull(__VLS_64.slots);
        let __VLS_67;
        /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
        GhostDropdownMenu;
        // @ts-ignore
        const __VLS_68 = __VLS_asFunctionalComponent1(__VLS_67, new __VLS_67({
        // @ts-ignore
        }));
        const __VLS_69 = __VLS_68({}, ...__VLS_functionalComponentArgsRest(__VLS_68));
        var __VLS_70;
        const { default: __VLS_72 } = __VLS_nonNull(__VLS_70.slots);
        let __VLS_73;
        /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
        GhostDropdownMenuTrigger;
        // @ts-ignore
        const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), variant: "ghost", tone: "neutral", size: "sm", 'aria-label': (`Actions for ${key.name}`), dataKeyMenu: (key.id),
        }));
        const __VLS_75 = __VLS_74({
            as: (__VLS_unwrap(GhostButton, {})),
            variant: "ghost",
            tone: "neutral",
            size: "sm",
            'aria-label': (`Actions for ${key.name}`),
            dataKeyMenu: (key.id),
        }, ...__VLS_functionalComponentArgsRest(__VLS_74));
        var __VLS_76;
        const { default: __VLS_78 } = __VLS_nonNull(__VLS_76.slots);
        // @ts-ignore
        [GhostButton,];
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
        GhostDropdownMenuContent;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
        // @ts-ignore
        }));
        const __VLS_81 = __VLS_80({}, ...__VLS_functionalComponentArgsRest(__VLS_80));
        var __VLS_82;
        const { default: __VLS_84 } = __VLS_nonNull(__VLS_82.slots);
        let __VLS_85;
        /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
        GhostDropdownMenuItem;
        // @ts-ignore
        const __VLS_86 = __VLS_asFunctionalComponent1(__VLS_85, new __VLS_85({
            // @ts-ignore
            ...{ 'onSelect': {} },
        }));
        const __VLS_87 = __VLS_86({
            ...{ 'onSelect': {} },
        }, ...__VLS_functionalComponentArgsRest(__VLS_86));
        let __VLS_90;
        const __VLS_91 = {
            /** @type {typeof __VLS_90.select} */
            onSelect: (...[$event]) => {
                void $event;
                return (askToDelete(key));
                // @ts-ignore
                [];
            },
        };
        void __VLS_91;
        var __VLS_88;
        var __VLS_89;
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_88.slots);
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
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "api-keys__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['api-keys__status']} */ ;
    (__VLS_unwrap(status, {}));
    let __VLS_93;
    /** @ts-ignore @type { | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_94 = __VLS_asFunctionalComponent1(__VLS_93, new __VLS_93({
        // @ts-ignore
        open: (__VLS_unwrap(open, {})), title: (__VLS_unwrap(title, {})), description: "Requests that use this key stop working right away.", confirmLabel: "Delete key", action: (deleteKey), returnFocus: (returnFocus),
    }));
    const __VLS_95 = __VLS_94({
        open: (__VLS_unwrap(open, {})),
        title: (__VLS_unwrap(title, {})),
        description: "Requests that use this key stop working right away.",
        confirmLabel: "Delete key",
        action: (deleteKey),
        returnFocus: (returnFocus),
    }, ...__VLS_functionalComponentArgsRest(__VLS_94));
    // @ts-ignore
    [status, open, title,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
