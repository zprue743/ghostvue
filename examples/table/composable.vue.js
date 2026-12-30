import { useGhostTable, useGhostTableBody, useGhostTableCell, useGhostTableHead, useGhostTableHeaderCell, useGhostTableRow, } from '@ghostvue/vue';
const { tableProps } = useGhostTable();
const { rootProps: headProps } = useGhostTableHead();
const { rootProps: bodyProps } = useGhostTableBody();
const { rootProps: rowProps } = useGhostTableRow();
const { rootProps: nameHeaderProps } = useGhostTableHeaderCell({
    scope: () => 'col',
});
const { rootProps: seatsHeaderProps } = useGhostTableHeaderCell({
    scope: () => 'col',
});
const { rootProps: cellProps } = useGhostTableCell();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.table, __VLS_intrinsics.table)({
        ...(__VLS_unwrap(tableProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.thead, __VLS_intrinsics.thead)({
        ...(__VLS_unwrap(headProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
        ...(__VLS_unwrap(rowProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        ...(__VLS_unwrap(nameHeaderProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.th, __VLS_intrinsics.th)({
        ...(__VLS_unwrap(seatsHeaderProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tbody, __VLS_intrinsics.tbody)({
        ...(__VLS_unwrap(bodyProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.tr, __VLS_intrinsics.tr)({
        ...(__VLS_unwrap(rowProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
        ...(__VLS_unwrap(cellProps, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.td, __VLS_intrinsics.td)({
        ...(__VLS_unwrap(cellProps, {})),
    });
    // @ts-ignore
    [tableProps, headProps, rowProps, rowProps, nameHeaderProps, seatsHeaderProps, bodyProps, cellProps, cellProps,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
