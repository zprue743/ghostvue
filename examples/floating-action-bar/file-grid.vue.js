import { computed, ref, shallowRef } from 'vue';
import { GhostAlertDialog, GhostButton, GhostCheckbox, GhostDropdownMenu, GhostDropdownMenuContent, GhostDropdownMenuItem, GhostDropdownMenuTrigger, GhostFloatingActionBar, } from '@ghostvue/themes';
const names = [
    'Budget',
    'Contract',
    'Floor plan',
    'Guest list',
    'Invoice March',
    'Invoice April',
    'Launch notes',
    'Logo draft',
    'Meeting notes',
    'Price list',
    'Roadmap',
    'Travel plan',
];
const files = ref(names.map((name, index) => ({ id: index + 1, name })));
const selected = ref([2, 3]);
const isDeleting = shallowRef(false);
const status = shallowRef('');
const count = computed(() => selected.value.length === 1
    ? '1 file'
    : `${String(selected.value.length)} files`);
function toggle(id, isSelected) {
    selected.value = isSelected
        ? [...selected.value, id]
        : selected.value.filter((other) => other !== id);
}
/** Takes the selected files out of the folder, which also ends the selection. */
function removeSelected(done) {
    status.value = `${count.value} ${done}`;
    files.value = files.value.filter(({ id }) => !selected.value.includes(id));
    selected.value = [];
}
async function deleteSelected() {
    await new Promise((resolve) => setTimeout(resolve, 400));
    removeSelected('deleted');
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(isDeleting, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "folder" },
    });
    /** @type {__VLS_StyleScopedClasses['folder']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "folder__scroll" },
        role: "region",
        'aria-label': "Folder",
    });
    /** @type {__VLS_StyleScopedClasses['folder__scroll']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ class: "folder__files" },
        'aria-label': "Files",
    });
    /** @type {__VLS_StyleScopedClasses['folder__files']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(files, {})));
    for (const [file] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (file.id),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "folder__file" },
        });
        /** @type {__VLS_StyleScopedClasses['folder__file']} */ ;
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            ...{ 'onUpdate:modelValue': {} }, modelValue: (selected.value.includes(file.id)),
        }));
        const __VLS_3 = __VLS_2({
            ...{ 'onUpdate:modelValue': {} },
            modelValue: (selected.value.includes(file.id)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        let __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_6.'update:modelValue'} */
            'onUpdate:modelValue': (...[$event]) => {
                void $event;
                return (toggle(file.id, $event));
                // @ts-ignore
                [files, selected,];
            },
        };
        void __VLS_7;
        var __VLS_4;
        var __VLS_5;
        (file.name);
        // @ts-ignore
        [];
    }
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostFloatingActionBar | typeof GhostFloatingActionBar} */
    GhostFloatingActionBar;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        open: (selected.value.length > 0), label: "File actions",
    }));
    const __VLS_10 = __VLS_9({
        open: (selected.value.length > 0),
        label: "File actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    {
        const { summary: __VLS_14 } = __VLS_nonNull(__VLS_11.slots);
        (selected.value.length);
        // @ts-ignore
        [selected, selected,];
    }
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostDropdownMenu | typeof GhostDropdownMenu} */
    GhostDropdownMenu;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
    // @ts-ignore
    }));
    const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostDropdownMenuTrigger | typeof GhostDropdownMenuTrigger} */
    GhostDropdownMenuTrigger;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        as: (__VLS_unwrap(GhostButton, {})), size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_23 = __VLS_22({
        as: (__VLS_unwrap(GhostButton, {})),
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
    // @ts-ignore
    [GhostButton,];
    let __VLS_27;
    /** @ts-ignore @type { | typeof GhostDropdownMenuContent | typeof GhostDropdownMenuContent} */
    GhostDropdownMenuContent;
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
    // @ts-ignore
    }));
    const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    let __VLS_33;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_34 = __VLS_asFunctionalComponent1(__VLS_33, new __VLS_33({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_35 = __VLS_34({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_34));
    let __VLS_38;
    const __VLS_39 = {
        /** @type {typeof __VLS_38.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (removeSelected('moved to Archive'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_39;
    var __VLS_36;
    var __VLS_37;
    const { default: __VLS_40 } = __VLS_nonNull(__VLS_36.slots);
    // @ts-ignore
    [];
    let __VLS_41;
    /** @ts-ignore @type { | typeof GhostDropdownMenuItem | typeof GhostDropdownMenuItem} */
    GhostDropdownMenuItem;
    // @ts-ignore
    const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
        // @ts-ignore
        ...{ 'onSelect': {} },
    }));
    const __VLS_43 = __VLS_42({
        ...{ 'onSelect': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_42));
    let __VLS_46;
    const __VLS_47 = {
        /** @type {typeof __VLS_46.select} */
        onSelect: (...[$event]) => {
            void $event;
            return (removeSelected('moved to Shared'));
            // @ts-ignore
            [];
        },
    };
    void __VLS_47;
    var __VLS_44;
    var __VLS_45;
    const { default: __VLS_48 } = __VLS_nonNull(__VLS_44.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    let __VLS_49;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_50 = __VLS_asFunctionalComponent1(__VLS_49, new __VLS_49({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "danger",
    }));
    const __VLS_51 = __VLS_50({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "danger",
    }, ...__VLS_functionalComponentArgsRest(__VLS_50));
    let __VLS_54;
    const __VLS_55 = {
        /** @type {typeof __VLS_54.click} */
        onClick: (...[$event]) => {
            void $event;
            return (isDeleting.value = true);
            // @ts-ignore
            [isDeleting,];
        },
    };
    void __VLS_55;
    var __VLS_52;
    var __VLS_53;
    const { default: __VLS_56 } = __VLS_nonNull(__VLS_52.slots);
    // @ts-ignore
    [];
    let __VLS_57;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "ghost", tone: "neutral",
    }));
    const __VLS_59 = __VLS_58({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "ghost",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_58));
    let __VLS_62;
    const __VLS_63 = {
        /** @type {typeof __VLS_62.click} */
        onClick: (...[$event]) => {
            void $event;
            return (selected.value = []);
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_63;
    var __VLS_60;
    var __VLS_61;
    const { default: __VLS_64 } = __VLS_nonNull(__VLS_60.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "folder__status" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['folder__status']} */ ;
    (__VLS_unwrap(status, {}));
    let __VLS_65;
    /** @ts-ignore @type { | typeof GhostAlertDialog} */
    GhostAlertDialog;
    // @ts-ignore
    const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
        // @ts-ignore
        open: (isDeleting.value), title: "Delete the selected files?", description: "They are gone for everyone who can open this folder.", confirmLabel: "Delete files", action: (deleteSelected),
    }));
    const __VLS_67 = __VLS_66({
        open: (isDeleting.value),
        title: "Delete the selected files?",
        description: "They are gone for everyone who can open this folder.",
        confirmLabel: "Delete files",
        action: (deleteSelected),
    }, ...__VLS_functionalComponentArgsRest(__VLS_66));
    // @ts-ignore
    [isDeleting, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
