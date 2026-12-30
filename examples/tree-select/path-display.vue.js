import { ref } from 'vue';
import { GhostButton, GhostDialog, GhostDialogClose, GhostDialogContent, GhostDialogOverlay, GhostDialogTitle, GhostDialogTrigger, GhostTreeSelect, GhostTreeSelectContent, GhostTreeSelectTrigger, GhostTreeSelectValue, } from '@ghostvue/themes';
// "Drafts" exists twice, so the value is the path.
const folders = [
    {
        value: 'marketing',
        label: 'Marketing',
        files: 2,
        children: [
            { value: 'marketing/drafts', label: 'Drafts', files: 14 },
            { value: 'marketing/published', label: 'Published', files: 38 },
        ],
    },
    {
        value: 'legal',
        label: 'Legal',
        files: 0,
        children: [
            { value: 'legal/drafts', label: 'Drafts', files: 5 },
            { value: 'legal/contracts', label: 'Contracts', files: 21 },
        ],
    },
];
const folder = ref('legal/drafts');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDialog | typeof GhostDialog} */
    GhostDialog;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDialogTrigger | typeof GhostDialogTrigger} */
    GhostDialogTrigger;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_8 = __VLS_7({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_12;
    /** @ts-ignore @type { | typeof GhostDialogOverlay} */
    GhostDialogOverlay;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
    // @ts-ignore
    }));
    const __VLS_14 = __VLS_13({}, ...__VLS_functionalComponentArgsRest(__VLS_13));
    let __VLS_17;
    /** @ts-ignore @type { | typeof GhostDialogContent | typeof GhostDialogContent} */
    GhostDialogContent;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new __VLS_17({
        // @ts-ignore
        ...{ class: "move" },
    }));
    const __VLS_19 = __VLS_18({
        ...{ class: "move" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    /** @type {__VLS_StyleScopedClasses['move']} */ ;
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    let __VLS_23;
    /** @ts-ignore @type { | typeof GhostDialogTitle | typeof GhostDialogTitle} */
    GhostDialogTitle;
    // @ts-ignore
    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
    // @ts-ignore
    }));
    const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    var __VLS_26;
    const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
    // @ts-ignore
    [];
    let __VLS_29;
    /** @ts-ignore @type { | typeof GhostTreeSelect | typeof GhostTreeSelect} */
    GhostTreeSelect;
    // @ts-ignore
    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
        // @ts-ignore
        modelValue: (__VLS_unwrap(folder, {})), items: (__VLS_unwrap(folders, {})),
    }));
    const __VLS_31 = __VLS_30({
        modelValue: (__VLS_unwrap(folder, {})),
        items: (__VLS_unwrap(folders, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    var __VLS_32;
    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
    {
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_32.slots);
        let __VLS_36;
        /** @ts-ignore @type { | typeof GhostTreeSelectTrigger | typeof GhostTreeSelectTrigger} */
        GhostTreeSelectTrigger;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            'aria-label': "Folder", block: true,
        }));
        const __VLS_38 = __VLS_37({
            'aria-label': "Folder",
            block: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        let __VLS_42;
        /** @ts-ignore @type { | typeof GhostTreeSelectValue} */
        GhostTreeSelectValue;
        // @ts-ignore
        const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
        // @ts-ignore
        }));
        const __VLS_44 = __VLS_43({}, ...__VLS_functionalComponentArgsRest(__VLS_43));
        // @ts-ignore
        [folder, folders,];
        let __VLS_47;
        /** @ts-ignore @type { | typeof GhostTreeSelectContent} */
        GhostTreeSelectContent;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        }));
        const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
        // @ts-ignore
        [];
    }
    {
        const { value: __VLS_52 } = __VLS_nonNull(__VLS_32.slots);
        const [{ path }] = __VLS_vSlot(__VLS_nonNull(__VLS_52));
        (path.map((item) => item.label).join(' / '));
        // @ts-ignore
        [];
    }
    {
        const { item: __VLS_53 } = __VLS_nonNull(__VLS_32.slots);
        const [{ item }] = __VLS_vSlot(__VLS_nonNull(__VLS_53));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "folder" },
        });
        /** @type {__VLS_StyleScopedClasses['folder']} */ ;
        (item.label);
        __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
        (item.files === 1 ? '1 file' : `${String(item.files)} files`);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    let __VLS_54;
    /** @ts-ignore @type { | typeof GhostDialogClose | typeof GhostDialogClose} */
    GhostDialogClose;
    // @ts-ignore
    const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})),
    }));
    const __VLS_56 = __VLS_55({
        as: (__VLS_unwrap(GhostButton, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_55));
    var __VLS_57;
    const { default: __VLS_59 } = __VLS_nonNull(__VLS_57.slots);
    // @ts-ignore
    [GhostButton,];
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
