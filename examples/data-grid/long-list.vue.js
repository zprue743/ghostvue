import { nextTick, ref, shallowRef, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { GhostDataGrid, useGhostDataGridRowWindow, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css';
const kinds = ['Bolt', 'Nut', 'Washer', 'Hinge', 'Bracket'];
const parts = shallowRef(Array.from({ length: 10_000 }, (_, index) => ({
    id: `P-${String(index + 1).padStart(5, '0')}`,
    name: `${kinds[index % kinds.length] ?? ''} M${String(2 + (index % 11))}`,
    shelf: `${String.fromCharCode(65 + (index % 26))}${String((index % 40) + 1)}`,
    stock: (index * 37) % 500,
})));
const columns = [
    { id: 'id', header: 'Part', accessorKey: 'id', rowHeader: true },
    { id: 'name', header: 'Name', accessorKey: 'name' },
    { id: 'shelf', header: 'Shelf', accessorKey: 'shelf', editable: true },
    {
        id: 'stock',
        header: 'In stock',
        accessorKey: 'stock',
        align: 'end',
        editable: true,
        editorInputMode: 'numeric',
    },
];
// Without widths, the columns would follow the rows that are in the page.
const columnWidths = { id: 120, name: 180, shelf: 130, stock: 210 };
// An error makes its row taller, so the heights are measured.
const rowWindow = useGhostDataGridRowWindow({
    rowHeight: 48,
    rowHeightMode: 'measured',
});
const grid = useTemplateRef('grid');
const cellErrors = ref([]);
function onEditRequest({ rowId, columnId, draftText }) {
    const text = draftText.trim();
    cellErrors.value = cellErrors.value.filter((error) => error.rowId !== rowId || error.columnId !== columnId);
    if (columnId === 'stock' && !/^\d+$/.test(text)) {
        cellErrors.value.push({
            rowId,
            columnId,
            draftText,
            message: 'Enter a whole number, such as 40.',
        });
        return;
    }
    parts.value = parts.value.map((part) => part.id !== rowId
        ? part
        : columnId === 'stock'
            ? { ...part, stock: Number(text) }
            : { ...part, shelf: text });
}
/** The row does not have to be in the page. */
function goToPart() {
    grid.value?.focusCell({ rowId: 'P-07500', columnId: 'stock' });
}
/** The grid keeps the visible rows in place, so the app goes to the top. */
async function sortByStock() {
    parts.value = [...parts.value].sort((a, b) => a.stock - b.stock);
    await nextTick();
    const [first] = parts.value;
    if (first)
        rowWindow.scrollToRow(first.id);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['parts']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "parts ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['parts']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "parts-actions" },
    });
    /** @type {__VLS_StyleScopedClasses['parts-actions']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (goToPart),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (sortByStock),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ref: "grid", 'aria-label': "Parts in stock", data: (__VLS_unwrap(parts, {})), columns: (__VLS_unwrap(columns, {})), columnWidths: (__VLS_unwrap(columnWidths, {})), getRowId: ((part) => part.id), cellErrors: (__VLS_unwrap(cellErrors, {})), rowWindow: (__VLS_unwrap(rowWindow, {})), viewportAttrs: ({ class: 'parts-viewport' }),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onEditRequest': {} },
        ref: "grid",
        'aria-label': "Parts in stock",
        data: (__VLS_unwrap(parts, {})),
        columns: (__VLS_unwrap(columns, {})),
        columnWidths: (__VLS_unwrap(columnWidths, {})),
        getRowId: ((part) => part.id),
        cellErrors: (__VLS_unwrap(cellErrors, {})),
        rowWindow: (__VLS_unwrap(rowWindow, {})),
        viewportAttrs: ({ class: 'parts-viewport' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.editRequest} */
        onEditRequest: (onEditRequest),
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    // @ts-ignore
    [parts, columns, columnWidths, cellErrors, rowWindow,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
