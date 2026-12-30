/**
 * Typed column factory for DataTable. Pass the row type once; each builder
 * infers the column's value type so `cell` receives a typed `value` and
 * `getValue()`:
 *
 * ```ts
 * const columns = defineDataTableColumns<Invoice>()
 * const defs = [
 *   columns.accessorKey('amount', {
 *     header: 'Amount',
 *     cell: ({ value }) => `${value.toFixed(2)} USD`,
 *   }),
 * ]
 * ```
 *
 * Holds no state and does not touch Vue reactivity. Each builder returns a
 * new {@link DataTableColumnDef} and never mutates the options object.
 * Generic contexts (for example `getBodyCellContext` in the `GhostDataTable`
 * slot) still type `getValue()` as `unknown`, because one column array mixes
 * value types.
 */
export function defineDataTableColumns() {
    return {
        accessorKey(key, column) {
            const { cell, id, ...rest } = column;
            const def = {
                ...rest,
                id: id ?? key,
                accessorKey: key,
            };
            if (cell) {
                // Reading `row[key]` here, rather than casting `context.getValue()`,
                // keeps `value` typed without an assertion. It is the same read the
                // pipeline's `getDataTableCellValue` performs for an accessorKey column.
                def.cell = (context) => cell(typedContext(context, context.row[key]));
            }
            return def;
        },
        accessorFn(id, column) {
            const { cell, accessorFn, ...rest } = column;
            const def = { ...rest, id, accessorFn };
            if (cell) {
                def.cell = (context) => cell(typedContext(context, accessorFn(context.row, context.rowIndex)));
            }
            return def;
        },
    };
}
/*
 * Builds a fresh context (the incoming one may be a cached slot binding, and
 * the library never mutates contexts it hands out). The value is read once
 * per `cell` call so `value` and `getValue()` always agree.
 */
function typedContext(context, value) {
    return {
        row: context.row,
        rowId: context.rowId,
        rowIndex: context.rowIndex,
        column: context.column,
        value,
        getValue: () => value,
    };
}
