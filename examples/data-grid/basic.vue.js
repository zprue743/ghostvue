import { GhostDataGrid } from '@ghostvue/vue';
const releases = [
    { version: '0.3.0', channel: 'Next', date: '2026-12-15' },
    { version: '0.2.1', channel: 'Stable', date: '2026-11-30' },
    { version: '0.2.0', channel: 'Stable', date: '2026-11-12' },
];
// Read-only columns: every cell is reachable with the arrow keys and exposes
// aria-readonly. The Version column labels each row.
const columns = [
    { id: 'version', header: 'Version', accessorKey: 'version', rowHeader: true },
    { id: 'channel', header: 'Channel', accessorKey: 'channel' },
    { id: 'date', header: 'Released', accessorKey: 'date' },
];
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDataGrid | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        'aria-label': "Releases", data: (__VLS_unwrap(releases, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((release) => release.version),
    }));
    const __VLS_2 = __VLS_1({
        'aria-label': "Releases",
        data: (__VLS_unwrap(releases, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((release) => release.version),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [releases, columns,];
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
