import { ref, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { GhostDataGrid, useGhostDataGridRanges, } from '@ghostvue/vue';
// The recipe loads after the themed components, which bring the table recipe.
import '@ghostvue/themes/recipes/data-grid.css';
const weeks = [1, 2, 3, 4].map((week) => ({
    id: `week-${String(week)}`,
    header: `Week ${String(week)}`,
}));
const plan = (id, name, hours) => ({
    id,
    name,
    hours: Object.fromEntries(weeks.map((week, index) => [week.id, hours[index] ?? null])),
});
const tasks = ref([
    plan('research', 'Research', [24, 8]),
    plan('design', 'Design', [12, 32, 16]),
    plan('build', 'Build', [null, 20, 40, 40]),
    plan('test', 'Test', [null, null, 12, 30]),
]);
const columns = [
    { id: 'task', header: 'Task', accessorKey: 'name', rowHeader: true },
    ...weeks.map(({ id, header }) => ({
        id,
        header,
        accessorFn: (task) => task.hours[id],
        align: 'end',
        editable: true,
        editorInputMode: 'numeric',
    })),
    {
        id: 'total',
        header: 'Total',
        accessorFn: (task) => Object.values(task.hours).reduce((sum, hours) => sum + (hours ?? 0), 0),
        align: 'end',
    },
];
const grid = useTemplateRef('grid');
const cellErrors = ref([]);
/**
 * Why a paste or a cut changed nothing. Only shown, and not in a live region,
 * because the grid has already spoken it.
 */
const problem = ref('');
/** What a button or an undo did. Spoken from here. */
const status = ref('');
const ranges = useGhostDataGridRanges({
    onEditRequest: ({ edits }) => {
        save(edits);
    },
    onReject: (message) => {
        problem.value = message;
    },
});
// One history for all kinds of edits. A paste is one step, whatever its size.
const undoSteps = [];
const redoSteps = [];
/** Saves all of these edits, or none when one of them is not possible. */
function save(edits) {
    const errors = [];
    const changes = [];
    for (const { rowId, columnId, draftText } of edits) {
        const task = tasks.value.find(({ id }) => id === rowId);
        if (!task)
            continue;
        const text = draftText.trim();
        const after = text === '' ? null : Number(text);
        if (after !== null && !(after >= 0 && after <= 40)) {
            const week = weeks.find(({ id }) => id === columnId)?.header ?? '';
            const message = `${task.name}, ${week}: enter 0 to 40 hours.`;
            errors.push({ rowId, columnId, message });
        }
        const before = task.hours[columnId] ?? null;
        changes.push({ rowId, columnId, before, after });
    }
    cellErrors.value = errors;
    problem.value =
        errors.length > 0 && edits.length > 1 ? 'Nothing was pasted.' : '';
    status.value = '';
    const [cell] = edits;
    if (errors.length > 0 || !cell)
        return;
    const { anchor, active } = ranges.range.value ?? {
        anchor: cell,
        active: cell,
    };
    undoSteps.push({ changes, anchor, active });
    redoSteps.length = 0;
    apply(changes, 'after');
}
function apply(changes, side) {
    tasks.value = tasks.value.map((task) => {
        const hours = { ...task.hours };
        for (const change of changes) {
            if (change.rowId === task.id)
                hours[change.columnId] = change[side];
        }
        return { ...task, hours };
    });
}
/** Takes the last step back, or repeats it, and selects its cells. */
function move(direction) {
    const [from, to] = direction === 'undo' ? [undoSteps, redoSteps] : [redoSteps, undoSteps];
    const step = from.pop();
    problem.value = '';
    if (!step) {
        status.value = `Nothing to ${direction}.`;
        return;
    }
    to.push(step);
    cellErrors.value = [];
    apply(step.changes, direction === 'undo' ? 'before' : 'after');
    ranges.selectRange(step.anchor, step.active);
    const count = step.changes.length;
    status.value = `${direction === 'undo' ? 'Undid' : 'Repeated'} ${String(count)} ${count === 1 ? 'change' : 'changes'}.`;
}
function onKeydown(event) {
    if (!event.ctrlKey && !event.metaKey)
        return;
    // The editor keeps its own undo.
    if (event.target instanceof HTMLInputElement)
        return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y')
        return;
    event.preventDefault();
    move(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    // Focus goes where the change was. That clears the range, so select it again.
    const range = ranges.range.value;
    if (range && grid.value?.focusCell(range.active)) {
        ranges.selectRange(range.anchor, range.active);
    }
}
// ---- Buttons, for touch and for people who can't drag or press Shift --------
function selectAllHours() {
    const [first, last] = [tasks.value.at(0), tasks.value.at(-1)];
    if (!first || !last)
        return;
    ranges.selectRange({ rowId: last.id, columnId: 'week-4' }, { rowId: first.id, columnId: 'week-1' });
}
async function copy() {
    try {
        await navigator.clipboard.writeText(ranges.getText());
        status.value = 'Copied.';
    }
    catch {
        status.value = 'Your browser did not allow this. Use the keys in the grid.';
    }
}
async function paste() {
    let text;
    try {
        text = await navigator.clipboard.readText();
    }
    catch {
        status.value = 'Your browser did not allow this. Use the keys in the grid.';
        return;
    }
    ranges.pasteText(text);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['plan-note']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "plan ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['plan']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        id: "plan-keys",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "plan-actions" },
        role: "group",
        'aria-label': "Planned hours",
    });
    /** @type {__VLS_StyleScopedClasses['plan-actions']} */ ;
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
        onClick: (selectAllHours),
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
        onClick: (copy),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (paste),
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    let __VLS_24;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_26 = __VLS_25({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    let __VLS_29;
    const __VLS_30 = {
        /** @type {typeof __VLS_29.click} */
        onClick: (...[$event]) => {
            void $event;
            return (move('undo'));
        },
    };
    void __VLS_30;
    var __VLS_27;
    var __VLS_28;
    const { default: __VLS_31 } = __VLS_nonNull(__VLS_27.slots);
    let __VLS_32;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_34 = __VLS_33({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    let __VLS_37;
    const __VLS_38 = {
        /** @type {typeof __VLS_37.click} */
        onClick: (...[$event]) => {
            void $event;
            return (move('redo'));
        },
    };
    void __VLS_38;
    var __VLS_35;
    var __VLS_36;
    const { default: __VLS_39 } = __VLS_nonNull(__VLS_35.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-table-scroll-container" },
        role: "region",
        'aria-label': "Planned hours, scrollable",
        tabindex: "0",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-table-scroll-container']} */ ;
    let __VLS_40;
    /** @ts-ignore @type { | typeof GhostDataGrid} */
    GhostDataGrid;
    // @ts-ignore
    const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        ...{ 'onEditRequest': {} }, ...{ 'onKeydown': {} }, ref: "grid", 'aria-label': "Planned hours", 'aria-describedby': "plan-keys", data: (__VLS_unwrap(tasks, {})), columns: (__VLS_unwrap(columns, {})), getRowId: ((task) => task.id), cellErrors: (__VLS_unwrap(cellErrors, {})), ranges: (__VLS_unwrap(ranges, {})),
    }));
    const __VLS_42 = __VLS_41({
        ...{ 'onEditRequest': {} },
        ...{ 'onKeydown': {} },
        ref: "grid",
        'aria-label': "Planned hours",
        'aria-describedby': "plan-keys",
        data: (__VLS_unwrap(tasks, {})),
        columns: (__VLS_unwrap(columns, {})),
        getRowId: ((task) => task.id),
        cellErrors: (__VLS_unwrap(cellErrors, {})),
        ranges: (__VLS_unwrap(ranges, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_41));
    let __VLS_45;
    const __VLS_46 = {
        /** @type {typeof __VLS_45.editRequest} */
        onEditRequest: (...[$event]) => {
            void $event;
            return (save([$event]));
            // @ts-ignore
            [tasks, columns, cellErrors, ranges,];
        },
    };
    void __VLS_46;
    const __VLS_47 = {
        /** @type {typeof __VLS_45.keydown} */
        onKeydown: (onKeydown),
    };
    void __VLS_47;
    var __VLS_43;
    var __VLS_44;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "plan-note" },
    });
    /** @type {__VLS_StyleScopedClasses['plan-note']} */ ;
    (__VLS_unwrap(problem, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "plan-note" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['plan-note']} */ ;
    (__VLS_unwrap(status, {}));
    // @ts-ignore
    [problem, status,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
