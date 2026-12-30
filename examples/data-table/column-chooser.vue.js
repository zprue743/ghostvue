import { nextTick, onMounted, ref, useTemplateRef, watch } from 'vue';
import { GhostButton, GhostCheckbox, GhostDataTable, GhostDataTableColumnResizer, GhostDataTablePreset, GhostPopover, GhostPopoverContent, GhostPopoverTrigger, defineDataTableColumns, useGhostDataTableColumnLayout, } from '@ghostvue/themes';
import { GhostVisuallyHidden } from '@ghostvue/vue';
const helper = defineDataTableColumns();
const columns = [
    helper.accessorKey('customer', { header: 'Customer' }),
    helper.accessorKey('id', { header: 'Invoice' }),
    helper.accessorKey('status', { header: 'Status' }),
    helper.accessorKey('due', { header: 'Due' }),
    helper.accessorKey('amount', { header: 'Amount' }),
];
const invoices = [
    {
        id: 'INV-2058',
        customer: 'Juniper Health',
        status: 'Open',
        due: '2027-01-06',
        amount: 645.75,
    },
    {
        id: 'INV-2057',
        customer: 'Orbit Analytics',
        status: 'Open',
        due: '2026-12-31',
        amount: 4200,
    },
    {
        id: 'INV-2056',
        customer: 'Lumen Works',
        status: 'Paid',
        due: '2026-12-24',
        amount: 1260,
    },
    {
        id: 'INV-2055',
        customer: 'Summit Supply',
        status: 'Past due',
        due: '2026-12-20',
        amount: 2140,
    },
    {
        id: 'INV-2054',
        customer: 'Harbor & Co.',
        status: 'Paid',
        due: '2026-12-14',
        amount: 980.5,
    },
];
const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
});
const storageKey = 'ghostvue-example:invoice-columns';
const sorting = ref([{ id: 'amount', desc: true }]);
// An empty layout, not `undefined`, means nothing is saved yet. The server
// cannot read browser storage, so the saved layout loads after mount.
const saved = ref({ order: [], hidden: [] });
const { layout, items, visibleColumns, setColumnVisible, setColumnWidths, setColumnPinned, moveColumn, resetLayout, } = useGhostDataTableColumnLayout({
    columns,
    layout: saved,
    onLayoutChange(next) {
        saved.value = next;
        store();
    },
    // Hiding the column the rows are sorted by would leave their order
    // unexplained, and its sort button could not clear the sort.
    alwaysVisible: () => ['customer', ...sorting.value.map(({ id }) => id)],
});
function store() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(saved.value));
    }
    catch {
        // Without storage the choice lasts until the page closes.
    }
}
// A drag brings new widths with every frame. They are shown at once, and
// stored when the handle reports `resizeEnd`.
function showWidths(widths) {
    saved.value = { ...layout.value, widths };
}
// Widths and pins need no check: the helper leaves out what cannot be drawn.
function isLayout(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    if (!('order' in value) || !('hidden' in value))
        return false;
    return [value.order, value.hidden].every((ids) => Array.isArray(ids) && ids.every((id) => typeof id === 'string'));
}
onMounted(() => {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) ?? '');
        if (isLayout(stored))
            saved.value = stored;
    }
    catch {
        // Nothing usable is stored: keep every column.
    }
});
// Sorting a column also un-hides it for good. Otherwise clearing the sort
// would remove a column that was saved as hidden, with focus on its header.
watch([sorting, saved], () => {
    for (const { id } of sorting.value)
        setColumnVisible(id, true);
}, { immediate: true });
const status = ref('');
const labelOf = (id) => items.value.find((item) => item.id === id)?.label ?? id;
/** A column moves only among those pinned to the same edge as itself. */
function canMove(index, step) {
    const neighbor = items.value[index + step];
    return !!neighbor && neighbor.pinned === items.value[index]?.pinned;
}
/** Says where a column went. */
async function announcePlace(event, id) {
    const button = event.currentTarget;
    await nextTick();
    // Moving a list item in the DOM can drop focus from the button inside it.
    if (button instanceof HTMLElement)
        button.focus();
    const index = items.value.findIndex((item) => item.id === id);
    const pinned = items.value[index]?.pinned ? ', pinned' : '';
    status.value = `${labelOf(id)}, column ${String(index + 1)} of ${String(items.value.length)}${pinned}`;
}
function move(event, id, toIndex) {
    if (moveColumn(id, toIndex))
        void announcePlace(event, id);
}
function togglePin(event, id, pinned) {
    if (setColumnPinned(id, pinned ? undefined : 'start')) {
        void announcePlace(event, id);
    }
}
const table = useTemplateRef('table');
/** The same change as dragging the handle, for people who cannot drag. */
function resize(id, change) {
    const widths = { ...layout.value.widths };
    // Until the first change the browser sizes the columns. Every column then
    // keeps the width it has.
    for (const header of table.value?.querySelectorAll('th[data-column-id]') ?? []) {
        widths[header.dataset['columnId'] ?? ''] ??=
            header.getBoundingClientRect().width;
    }
    const width = Math.min(600, Math.max(64, (widths[id] ?? 160) + change));
    setColumnWidths({ ...widths, [id]: Math.round(width) });
    status.value = `${labelOf(id)}, ${String(Math.round(width))} pixels wide`;
}
function reset() {
    resetLayout();
    status.value = 'All columns shown in their original order and width';
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(layout, {});
    __VLS_withDotValue(currency, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['columns__item']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "table",
    });
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataTable | typeof GhostDataTable} */
    GhostDataTable;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        sorting: (__VLS_unwrap(sorting, {})), data: (__VLS_unwrap(invoices, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((row) => row.id), variant: "card", size: "sm", 'aria-label': "Invoices with chosen columns",
    }));
    const __VLS_2 = __VLS_1({
        sorting: (__VLS_unwrap(sorting, {})),
        data: (__VLS_unwrap(invoices, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((row) => row.id),
        variant: "card",
        size: "sm",
        'aria-label': "Invoices with chosen columns",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostDataTablePreset | typeof GhostDataTablePreset} */
    GhostDataTablePreset;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        columns: (__VLS_unwrap(visibleColumns, {})), columnWidths: (layout.value.widths), pinnedColumns: (layout.value.pinned), headerControls: (['customer']), layoutSlots: (['toolbarEnd']), searchLabel: "Search invoices", containHorizontal: true, scrollLabel: "Invoices with chosen columns table",
    }));
    const __VLS_8 = __VLS_7({
        columns: (__VLS_unwrap(visibleColumns, {})),
        columnWidths: (layout.value.widths),
        pinnedColumns: (layout.value.pinned),
        headerControls: (['customer']),
        layoutSlots: (['toolbarEnd']),
        searchLabel: "Search invoices",
        containHorizontal: true,
        scrollLabel: "Invoices with chosen columns table",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { toolbarEnd: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        let __VLS_13;
        /** @ts-ignore @type { | typeof GhostPopover | typeof GhostPopover} */
        GhostPopover;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
        // @ts-ignore
        }));
        const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        let __VLS_19;
        /** @ts-ignore @type { | typeof GhostPopoverTrigger | typeof GhostPopoverTrigger} */
        GhostPopoverTrigger;
        // @ts-ignore
        const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
            // @ts-ignore
            as: (__VLS_unwrap(GhostButton, {})), size: "sm", tone: "neutral", variant: "outline",
        }));
        const __VLS_21 = __VLS_20({
            as: (__VLS_unwrap(GhostButton, {})),
            size: "sm",
            tone: "neutral",
            variant: "outline",
        }, ...__VLS_functionalComponentArgsRest(__VLS_20));
        var __VLS_22;
        const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
        // @ts-ignore
        [sorting, invoices, columns, visibleColumns, layout, layout, GhostButton,];
        let __VLS_25;
        /** @ts-ignore @type { | typeof GhostPopoverContent | typeof GhostPopoverContent} */
        GhostPopoverContent;
        // @ts-ignore
        const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
            // @ts-ignore
            offset: (8), placement: "bottom-end", 'aria-label': "Columns",
        }));
        const __VLS_27 = __VLS_26({
            offset: (8),
            placement: "bottom-end",
            'aria-label': "Columns",
        }, ...__VLS_functionalComponentArgsRest(__VLS_26));
        var __VLS_28;
        const { default: __VLS_30 } = __VLS_nonNull(__VLS_28.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "columns" },
        });
        /** @type {__VLS_StyleScopedClasses['columns']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "columns__scroll" },
            role: "region",
            'aria-label': "Column list",
        });
        /** @type {__VLS_StyleScopedClasses['columns__scroll']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "columns__list" },
        });
        /** @type {__VLS_StyleScopedClasses['columns__list']} */ ;
        const __VLS_31 = __VLS_tryAsConstant((__VLS_unwrap(items, {})));
        for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_31))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (item.id),
                ...{ class: "columns__item" },
            });
            /** @type {__VLS_StyleScopedClasses['columns__item']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "columns__label" },
            });
            /** @type {__VLS_StyleScopedClasses['columns__label']} */ ;
            let __VLS_32;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (item.visible), disabled: (item.visible && !item.canHide),
            }));
            const __VLS_34 = __VLS_33({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (item.visible),
                disabled: (item.visible && !item.canHide),
            }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            let __VLS_37;
            const __VLS_38 = {
                /** @type {typeof __VLS_37.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    return (__VLS_unwrap(setColumnVisible, {})(item.id, $event === true));
                    // @ts-ignore
                    [items, setColumnVisible,];
                },
            };
            void __VLS_38;
            var __VLS_35;
            var __VLS_36;
            (item.label);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "columns__actions" },
            });
            /** @type {__VLS_StyleScopedClasses['columns__actions']} */ ;
            let __VLS_39;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                // @ts-ignore
                ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': (`Move ${item.label} earlier`), 'aria-disabled': (canMove(index, -1) ? undefined : 'true'),
            }));
            const __VLS_41 = __VLS_40({
                ...{ 'onClick': {} },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-label': (`Move ${item.label} earlier`),
                'aria-disabled': (canMove(index, -1) ? undefined : 'true'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_40));
            let __VLS_44;
            const __VLS_45 = {
                /** @type {typeof __VLS_44.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (move($event, item.id, index - 1));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_45;
            var __VLS_42;
            var __VLS_43;
            const { default: __VLS_46 } = __VLS_nonNull(__VLS_42.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M8 13V3M4 7l4-4 4 4",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [];
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': (`Move ${item.label} later`), 'aria-disabled': (canMove(index, 1) ? undefined : 'true'),
            }));
            const __VLS_49 = __VLS_48({
                ...{ 'onClick': {} },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-label': (`Move ${item.label} later`),
                'aria-disabled': (canMove(index, 1) ? undefined : 'true'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            let __VLS_52;
            const __VLS_53 = {
                /** @type {typeof __VLS_52.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (move($event, item.id, index + 1));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_53;
            var __VLS_50;
            var __VLS_51;
            const { default: __VLS_54 } = __VLS_nonNull(__VLS_50.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M8 3v10M4 9l4 4 4-4",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [];
            let __VLS_55;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_56 = __VLS_asFunctionalComponent1(__VLS_55, new __VLS_55({
                // @ts-ignore
                ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': (`Make ${item.label} narrower`), disabled: (!item.visible),
            }));
            const __VLS_57 = __VLS_56({
                ...{ 'onClick': {} },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-label': (`Make ${item.label} narrower`),
                disabled: (!item.visible),
            }, ...__VLS_functionalComponentArgsRest(__VLS_56));
            let __VLS_60;
            const __VLS_61 = {
                /** @type {typeof __VLS_60.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (resize(item.id, -32));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_61;
            var __VLS_58;
            var __VLS_59;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_58.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M1 8h5M4 5.5 6.5 8 4 10.5M15 8h-5M12 5.5 9.5 8l2.5 2.5",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [];
            let __VLS_63;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
                // @ts-ignore
                ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': (`Make ${item.label} wider`), disabled: (!item.visible),
            }));
            const __VLS_65 = __VLS_64({
                ...{ 'onClick': {} },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-label': (`Make ${item.label} wider`),
                disabled: (!item.visible),
            }, ...__VLS_functionalComponentArgsRest(__VLS_64));
            let __VLS_68;
            const __VLS_69 = {
                /** @type {typeof __VLS_68.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (resize(item.id, 32));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_69;
            var __VLS_66;
            var __VLS_67;
            const { default: __VLS_70 } = __VLS_nonNull(__VLS_66.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M7 8H1.5M4 5.5 1.5 8 4 10.5M9 8h5.5M12 5.5 14.5 8 12 10.5",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [];
            let __VLS_71;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_72 = __VLS_asFunctionalComponent1(__VLS_71, new __VLS_71({
                // @ts-ignore
                ...{ 'onClick': {} }, iconOnly: true, size: "sm", tone: "neutral", variant: "ghost", 'aria-label': (`Pin ${item.label}`), 'aria-pressed': (item.pinned !== undefined),
            }));
            const __VLS_73 = __VLS_72({
                ...{ 'onClick': {} },
                iconOnly: true,
                size: "sm",
                tone: "neutral",
                variant: "ghost",
                'aria-label': (`Pin ${item.label}`),
                'aria-pressed': (item.pinned !== undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_72));
            let __VLS_76;
            const __VLS_77 = {
                /** @type {typeof __VLS_76.click} */
                onClick: (...[$event]) => {
                    void $event;
                    return (togglePin($event, item.id, item.pinned !== undefined));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_77;
            var __VLS_74;
            var __VLS_75;
            const { default: __VLS_78 } = __VLS_nonNull(__VLS_74.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                'data-part': "icon",
                'aria-hidden': "true",
                viewBox: "0 0 16 16",
                width: "16",
                height: "16",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M5.5 2.5h5M6.5 2.5v4L4 9.5h8l-2.5-3v-4M8 9.5v4",
                fill: "none",
                stroke: "currentColor",
                'stroke-width': "1.5",
            });
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        let __VLS_79;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_80 = __VLS_asFunctionalComponent1(__VLS_79, new __VLS_79({
            // @ts-ignore
            ...{ 'onClick': {} }, size: "sm", tone: "neutral", variant: "soft",
        }));
        const __VLS_81 = __VLS_80({
            ...{ 'onClick': {} },
            size: "sm",
            tone: "neutral",
            variant: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_80));
        let __VLS_84;
        const __VLS_85 = {
            /** @type {typeof __VLS_84.click} */
            onClick: (reset),
        };
        void __VLS_85;
        var __VLS_82;
        var __VLS_83;
        const { default: __VLS_86 } = __VLS_nonNull(__VLS_82.slots);
        // @ts-ignore
        [];
        let __VLS_87;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_88 = __VLS_asFunctionalComponent1(__VLS_87, new __VLS_87({
            // @ts-ignore
            role: "status",
        }));
        const __VLS_89 = __VLS_88({
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_88));
        var __VLS_90;
        const { default: __VLS_92 } = __VLS_nonNull(__VLS_90.slots);
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    {
        const { headerControl: __VLS_93 } = __VLS_nonNull(__VLS_9.slots);
        const [{ columnId, label, disabled }] = __VLS_vSlot(__VLS_nonNull(__VLS_93));
        let __VLS_94;
        /** @ts-ignore @type { | typeof GhostDataTableColumnResizer} */
        GhostDataTableColumnResizer;
        // @ts-ignore
        const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
            // @ts-ignore
            ...{ 'onUpdate:widths': {} }, ...{ 'onResizeEnd': {} }, columnId: (columnId), label: (`Width of ${label}`), widths: (layout.value.widths), min: (64), max: (600), disabled: (disabled),
        }));
        const __VLS_96 = __VLS_95({
            ...{ 'onUpdate:widths': {} },
            ...{ 'onResizeEnd': {} },
            columnId: (columnId),
            label: (`Width of ${label}`),
            widths: (layout.value.widths),
            min: (64),
            max: (600),
            disabled: (disabled),
        }, ...__VLS_functionalComponentArgsRest(__VLS_95));
        let __VLS_99;
        const __VLS_100 = {
            /** @type {typeof __VLS_99.'update:widths'} */
            'onUpdate:widths': (showWidths),
        };
        void __VLS_100;
        const __VLS_101 = {
            /** @type {typeof __VLS_99.resizeEnd} */
            onResizeEnd: (store),
        };
        void __VLS_101;
        var __VLS_97;
        var __VLS_98;
        // @ts-ignore
        [layout,];
    }
    {
        const { amount: __VLS_102 } = __VLS_nonNull(__VLS_9.slots);
        const [{ value }] = __VLS_vSlot(__VLS_nonNull(__VLS_102));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "invoice-amount" },
        });
        /** @type {__VLS_StyleScopedClasses['invoice-amount']} */ ;
        (currency.value.format(value));
        // @ts-ignore
        [currency,];
    }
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
