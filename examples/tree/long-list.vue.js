import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostCard, GhostTree, GhostTreeTrigger, GhostTreeVirtualItems, } from '@ghostvue/themes';
const words = (text) => text.trim().split(/\s+/);
const areas = words(`
  accounts billing calendar catalog checkout contacts dashboard documents
  inventory invoices messages notifications orders payments products reports
  search settings shipping support
`);
const kinds = words(`
  api assets components composables constants docs fixtures forms hooks icons
  layouts models pages queries routes stores styles tests types utils
`);
// 10,000 generated files stand in for a real project: 25 in each of 400 folders.
const entries = areas.map((area) => ({
    value: area,
    label: area,
    children: kinds.map((kind) => ({
        value: `${area}/${kind}`,
        label: kind,
        children: Array.from({ length: 25 }, (_, index) => {
            const label = `${area}-${String(index + 1).padStart(2, '0')}.ts`;
            return {
                value: `${area}/${kind}/${label}`,
                label,
                size: `${String(1 + ((index * 37) % 90))} kB`,
            };
        }),
    })),
}));
const file = ref();
const folders = entries.flatMap(({ value, children }) => [
    value,
    ...(children ?? []).map((folder) => folder.value),
]);
const open = ref(['accounts', 'accounts/api']);
const fileName = computed(() => file.value?.split('/').at(-1));
const list = useTemplateRef('list');
async function showFile(path) {
    const [area = '', kind = ''] = path.split('/');
    open.value = [...new Set([...open.value, area, `${area}/${kind}`])];
    // The rows of folders that were closed exist after the next update.
    await nextTick();
    list.value?.scrollToItem(path);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(open, {});
    __VLS_withDotValue(fileName, {});
    __VLS_withDotValue(file, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['project__mark']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCard | typeof GhostCard} */
    GhostCard;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ class: "project" },
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "project" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['project']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { header: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "project__header" },
        });
        /** @type {__VLS_StyleScopedClasses['project__header']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            ...{ class: "project__title" },
        });
        /** @type {__VLS_StyleScopedClasses['project__title']} */ ;
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", size: "sm",
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (...[$event]) => {
                void $event;
                return (open.value = [...__VLS_unwrap(folders, {})]);
                // @ts-ignore
                [open, folders,];
            },
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    let __VLS_15;
    /** @ts-ignore @type { | typeof GhostTree | typeof GhostTree} */
    GhostTree;
    // @ts-ignore
    const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
        // @ts-ignore
        modelValue: (file.value), expanded: (open.value), 'aria-label': "Project files", ...{ class: "project__tree" },
    }));
    const __VLS_17 = __VLS_16({
        modelValue: (file.value),
        expanded: (open.value),
        'aria-label': "Project files",
        ...{ class: "project__tree" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_16));
    /** @type {__VLS_StyleScopedClasses['project__tree']} */ ;
    var __VLS_18;
    const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
    let __VLS_21;
    /** @ts-ignore @type { | typeof GhostTreeVirtualItems | typeof GhostTreeVirtualItems} */
    GhostTreeVirtualItems;
    // @ts-ignore
    const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
        // @ts-ignore
        ref: "list", items: (__VLS_unwrap(entries, {})),
    }));
    const __VLS_23 = __VLS_22({
        ref: "list",
        items: (__VLS_unwrap(entries, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_22));
    var __VLS_24;
    {
        const { default: __VLS_26 } = __VLS_nonNull(__VLS_24.slots);
        const [{ item, expandable, expanded }] = __VLS_vSlot(__VLS_nonNull(__VLS_26));
        let __VLS_27;
        /** @ts-ignore @type { | typeof GhostTreeTrigger | typeof GhostTreeTrigger} */
        GhostTreeTrigger;
        // @ts-ignore
        const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        }));
        const __VLS_29 = __VLS_28({}, ...__VLS_functionalComponentArgsRest(__VLS_28));
        var __VLS_30;
        const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "project__mark" },
            'aria-hidden': "true",
            'data-open': (expanded),
        });
        /** @type {__VLS_StyleScopedClasses['project__mark']} */ ;
        (expandable ? '›' : '');
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "project__name" },
        });
        /** @type {__VLS_StyleScopedClasses['project__name']} */ ;
        (item.label);
        if (item.size) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "project__size" },
            });
            /** @type {__VLS_StyleScopedClasses['project__size']} */ ;
            (item.size);
        }
        // @ts-ignore
        [open, file, entries,];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    {
        const { footer: __VLS_33 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "project__footer" },
        });
        /** @type {__VLS_StyleScopedClasses['project__footer']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            role: "status",
        });
        (fileName.value ?? 'No file selected');
        let __VLS_34;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new __VLS_34({
            // @ts-ignore
            ...{ 'onClick': {} }, type: "button", variant: "ghost", size: "sm", disabled: (!file.value),
        }));
        const __VLS_36 = __VLS_35({
            ...{ 'onClick': {} },
            type: "button",
            variant: "ghost",
            size: "sm",
            disabled: (!file.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_35));
        let __VLS_39;
        const __VLS_40 = {
            /** @type {typeof __VLS_39.click} */
            onClick: (...[$event]) => {
                void $event;
                return (file.value && showFile(file.value));
                // @ts-ignore
                [file, file, file, fileName,];
            },
        };
        void __VLS_40;
        var __VLS_37;
        var __VLS_38;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_37.slots);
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
