import { computed, nextTick, onMounted, useAttrs, watch } from 'vue';
import GhostDatePicker from './GhostDatePicker.vue';
import GhostDatePickerContent from './GhostDatePickerContent.vue';
import GhostDatePickerInput from './GhostDatePickerInput.vue';
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue';
import GhostDialog from './GhostDialog.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import GhostDialogOverlay from './GhostDialogOverlay.vue';
import GhostDialogTitle from './GhostDialogTitle.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { readConsumerDataAttrs } from './consumer-data-attrs';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import { rangeDays, readBaseline, readProgress, timelineLabels, } from './gantt-model';
import { GESTURE_STYLE, useGanttController, } from './use-gantt-controller';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * Headless GhostGantt (docs/components/gantt-spec.md): a `treegrid` whose
 * rows hold the task list (Task, Dates and `columns`) and an `aria-hidden`
 * timeline cell, followed by a polite status element and the Edit dates
 * dialog. The treegrid is the single scroll surface, so rows and bars align
 * without scroll synchronization; it is also the named widget that holds the
 * row Tab stop.
 *
 * `class` and `style` go to the root element; every other fallthrough
 * attribute, including `aria-label` and `aria-labelledby`, goes to the
 * treegrid.
 *
 * Layout is left to CSS: bars, markers, connectors, and day labels carry
 * integer day offsets as custom properties (`--ghost-gantt-offset`,
 * `--ghost-gantt-days`, …) that a stylesheet multiplies by
 * `--ghost-gantt-day-width`, so markup contains no measured pixels and is
 * identical on the server and the client.
 *
 * Built-in controls carry the class and attributes of their standalone
 * themed component, so a theme scope styles them like that component: the
 * Edit dates button is a small neutral `ghost-button` (it sits in a row),
 * Save the default solid one and Cancel a neutral one. They stay plain
 * `<button>` elements rather than the headless GhostButton, which would add
 * `data-part="root"` beside the documented part names and nothing else they
 * need. The editor's headless dialog parts already carry
 * `ghost-dialog-overlay` and `ghost-dialog-content`; none of these sets
 * `data-themed`, which would theme them on unthemed pages too.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    dependencies: () => [],
    startDependency: undefined,
    columns: () => ['dependencies'],
    expanded: undefined,
    defaultExpanded: 'all',
    selected: undefined,
    defaultSelected: undefined,
    selectionMode: 'single',
    taskErrors: () => [],
    taskAttrs: undefined,
    timeScale: 'day',
    isNonWorkingDay: undefined,
    today: undefined,
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    rowWindow: undefined,
    messages: undefined,
});
const configMessages = useConfigMessages('gantt', () => props.messages);
const emit = defineEmits();
const slots = defineSlots();
const attrs = useAttrs();
const resolvedLocale = useConfigLocale(props);
const baseId = useGhostId('ghost-gantt');
const gantt = useGanttController({
    tasks: () => props.tasks,
    dependencies: () => props.dependencies,
    range: () => props.range,
    timeScale: () => props.timeScale,
    isNonWorkingDay: () => props.isNonWorkingDay,
    onNonWorkingDayError: (error) => {
        if (process.env.NODE_ENV === 'production')
            return;
        warnOnce('non-working-day', () => {
            logGhostCode('GHOST081', { error: errorText(error) });
        });
    },
    expanded: () => props.expanded,
    defaultExpanded: () => props.defaultExpanded,
    selected: () => props.selected,
    defaultSelected: () => props.defaultSelected,
    selectionMode: () => props.selectionMode,
    taskErrors: () => props.taskErrors,
    locale: () => resolvedLocale.value,
    dir: () => props.dir,
    messages: () => configMessages.value,
    editorKey: () => baseId.value,
    onEditRequest: (request) => {
        emit('editRequest', request);
    },
    rowWindow: () => props.rowWindow,
    startDependency: () => props.startDependency,
    onUpdateExpanded: (expanded) => {
        emit('update:expanded', expanded);
    },
    onUpdateSelected: (selected) => {
        emit('update:selected', selected);
    },
});
const text = gantt.messages;
// ---- Development warnings, once per chart each ------------------------------------
const warned = new Set();
function warnOnce(key, report) {
    if (warned.has(key))
        return;
    warned.add(key);
    report();
}
const errorText = (error) => error instanceof Error ? error.message : 'not an Error';
// ---- Columns ---------------------------------------------------------------------
/*
 * The columns after Dates. Dependencies describes each row, so when it is left
 * out it is still rendered, last and visually hidden.
 */
const listColumns = computed(() => {
    const shown = new Map();
    const leftOut = [];
    for (const column of props.columns) {
        const isOwn = column === 'dependencies';
        const id = isOwn ? column : column.id;
        if (shown.has(id) || (!isOwn && id === 'dependencies'))
            leftOut.push(id);
        else
            shown.set(id, column);
    }
    const hidesDependencies = !shown.has('dependencies');
    return {
        all: [
            ...shown.values(),
            ...(hidesDependencies ? ['dependencies'] : []),
        ],
        hidesDependencies,
        leftOut,
    };
});
const dependenciesStyle = computed(() => listColumns.value.hidesDependencies ? visuallyHiddenStyle : undefined);
// ---- Attributes ------------------------------------------------------------------
const rootAttrs = computed(() => ({
    class: attrs.class,
    style: attrs.style,
    dir: props.dir,
}));
const emptyId = computed(() => `${baseId.value}-empty`);
const treegridAttrs = computed(() => {
    const merged = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'class' && key !== 'style')
            merged[key] = value;
    }
    const empty = gantt.visibleRows.value.length === 0;
    if (empty) {
        // The empty chart is the Tab stop and describes itself with its content.
        const described = attrs['aria-describedby'];
        merged['aria-describedby'] =
            typeof described === 'string' && described.length > 0
                ? `${described} ${emptyId.value}`
                : emptyId.value;
    }
    return {
        ...merged,
        role: 'treegrid',
        // Firefox makes an element that scrolls a Tab stop, beside the active row.
        tabindex: empty ? 0 : gantt.usedWindow.value ? -1 : undefined,
        // The header is a row too.
        'aria-rowcount': gantt.usedWindow.value && !empty
            ? gantt.visibleRows.value.length + 1
            : undefined,
        'aria-multiselectable': gantt.selectable.value && props.selectionMode === 'multiple'
            ? true
            : undefined,
        'data-part': 'treegrid',
        // Inherited by every timeline element: day columns in `range`, and what
        // comes between them and the Dates column when that is not the default.
        style: {
            '--ghost-gantt-range-days': String(rangeDays(props.range)),
            '--ghost-gantt-columns': listColumns.value.all.length > 1
                ? String(listColumns.value.all.length - 1)
                : undefined,
            '--ghost-gantt-dependencies': listColumns.value.hidesDependencies
                ? '0'
                : undefined,
        },
    };
});
/* SSR-stable IDs from the task's position in the full hierarchy. */
function idFor(id, part) {
    return `${baseId.value}-${String(gantt.hierarchyIndex.value.get(id) ?? 'x')}-${part}`;
}
/* Rows are only numbered when some of them are not mounted. */
const rowIndex = (index) => gantt.usedWindow.value ? index + 2 : undefined;
/* The first space marks where the rows start. */
const setWindowStart = (element) => {
    const list = gantt.usedWindow.value;
    if (list)
        list.start.value = element;
};
const flag = (value) => (value ? '' : undefined);
/* What a row is, then what it waits for, then what went wrong. */
const descriptionIds = (id) => [
    gantt.getDetailsText(id) !== '' && idFor(id, 'details'),
    idFor(id, 'dependencies'),
    gantt.getError(id) !== undefined && idFor(id, 'error'),
]
    .filter(Boolean)
    .join(' ');
/* The chart's own `data-*` names, on any part, which `taskAttrs` cannot set. */
const PROTECTED_DATA = /^data-(?:(?:ghost|gantt)-|(?:part|time-scale|kind|level|expanded|selected|editable|state|invalid|clipped-start|clipped-finish|dangling|column-id|link-target)$)/;
/*
 * `taskAttrs` for a task's row. It gets the task as supplied, so a drag
 * preview or a rejection does not change it.
 */
function consumerAttrs(task) {
    return readConsumerDataAttrs(() => props.taskAttrs?.(task), PROTECTED_DATA, process.env.NODE_ENV === 'production'
        ? undefined
        : {
            dropped: (name, stored) => {
                warnOnce(`attrs:${stored}`, () => {
                    logGhostCode('GHOST077', { name });
                });
            },
            threw: (error) => {
                warnOnce('attrs-threw', () => {
                    logGhostCode('GHOST078', { id: task.id, error: errorText(error) });
                });
            },
        });
}
// ---- Timeline header ---------------------------------------------------------------
const timeline = computed(() => timelineLabels(props.range, props.timeScale, resolvedLocale.value, text.value.quarter));
const todayOffset = computed(() => {
    const today = props.today;
    if (!today || !gantt.hasTimeline.value)
        return undefined;
    if (today.compare(props.range.start) < 0 ||
        today.compare(props.range.finish) > 0) {
        return undefined;
    }
    return today.compare(props.range.start);
});
const position = (offset, days) => days === undefined
    ? { '--ghost-gantt-offset': String(offset) }
    : {
        '--ghost-gantt-offset': String(offset),
        '--ghost-gantt-days': String(days),
    };
/* Drawings that a press must reach the bar through, also without a stylesheet. */
const PRESS_THROUGH = { 'pointer-events': 'none' };
// ---- Gestures -----------------------------------------------------------------------
/*
 * Listeners of a bar or milestone that can be dragged. Others get none, so
 * touch over them stays passive. The body's press is a move; an edge's
 * press stops before it reaches the body.
 */
function gestureListeners(task) {
    if (!gantt.canDrag(task))
        return {};
    return {
        pointerdown: (event) => {
            gantt.onGesturePointerDown(task.id, 'move', event);
        },
        touchmove: gantt.onGestureTouchMove,
        contextmenu: gantt.onGestureContextMenu,
    };
}
// ---- Editor -------------------------------------------------------------------------
const editorOpen = computed(() => gantt.editor.value !== null);
function onEditorOpenChange(open) {
    if (!open)
        gantt.cancelEditor();
}
const fieldId = (field) => `${baseId.value}-field-${field}`;
const fieldErrorId = (field) => `${baseId.value}-field-${field}-error`;
const editorErrorId = computed(() => `${baseId.value}-editor-error`);
const editorNoticeId = computed(() => `${baseId.value}-editor-notice`);
const editorError = computed(() => {
    const state = gantt.editor.value;
    return state ? gantt.getError(state.taskId) : undefined;
});
const editorFields = computed(() => gantt.editor.value?.fields === 'milestone' ? ['date'] : ['start', 'finish']);
const fieldLabel = (field) => field === 'start'
    ? text.value.fieldStart
    : field === 'finish'
        ? text.value.fieldFinish
        : text.value.fieldDate;
const fieldValue = (field) => field === 'start'
    ? gantt.draftStart.value
    : field === 'finish'
        ? gantt.draftFinish.value
        : gantt.draftDate.value;
function fieldDescription(field) {
    const ids = [];
    if (gantt.fieldErrors.value[field] !== undefined)
        ids.push(fieldErrorId(field));
    if (editorError.value !== undefined)
        ids.push(editorErrorId.value);
    if (gantt.editorNotice.value)
        ids.push(editorNoticeId.value);
    return ids.length > 0 ? ids.join(' ') : undefined;
}
/*
 * Save reads committed dates only. Text a picker could not parse keeps the
 * previous committed value, so saving then would propose dates other than
 * the ones shown. The picker reports such text (its own error, or a pending
 * draft) and Save waits for the planner to fix it. The check runs after the
 * blur commit from pressing Save has rendered.
 */
/* Only text the picker could not turn into a committed date blocks Save. */
const UNPARSED_CODES = new Set([
    'parse',
    'incomplete',
    'uncommitted',
]);
function hasUnparsedText(picker) {
    return (picker.pending ||
        picker.errors.some((error) => UNPARSED_CODES.has(error.code)));
}
async function onEditorSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    await nextTick();
    if (form instanceof HTMLFormElement &&
        form.querySelector('[data-gantt-unparsed]')) {
        return;
    }
    await gantt.saveEditor();
}
// ---- Development diagnostics ----------------------------------------------------------
if (process.env.NODE_ENV !== 'production') {
    onMounted(() => {
        if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
            warnOnce('name', () => {
                logGhostCode('GHOST045');
            });
        }
    });
    watch([gantt.hierarchy, gantt.dependencyProblems], ([hierarchy, dependencies]) => {
        for (const id of hierarchy.problems.duplicateIds) {
            warnOnce(`task:${id}`, () => {
                logGhostCode('GHOST046', { kind: 'task', id });
            });
        }
        for (const id of dependencies.duplicateIds) {
            warnOnce(`dependency:${id}`, () => {
                logGhostCode('GHOST046', { kind: 'dependency', id });
            });
        }
        for (const { id, type } of dependencies.unknownTypes) {
            warnOnce(`dependency-type:${id}`, () => {
                logGhostCode('GHOST079', { id, type });
            });
        }
        for (const { id, lagDays } of dependencies.badLags) {
            warnOnce(`dependency-lag:${id}`, () => {
                logGhostCode('GHOST080', { id, lagDays: String(lagDays) });
            });
        }
        for (const { id, parentId } of hierarchy.problems.missingParents) {
            warnOnce(`missing:${id}:${parentId}`, () => {
                logGhostCode('GHOST047', {
                    id,
                    parentId,
                    problem: 'names no task in tasks',
                });
            });
        }
        for (const { id, parentId } of hierarchy.problems.cyclicParents) {
            warnOnce(`cycle:${id}:${parentId}`, () => {
                logGhostCode('GHOST047', {
                    id,
                    parentId,
                    problem: 'forms a parent cycle',
                });
            });
        }
        for (const entry of hierarchy.rows) {
            const { task } = entry;
            const { schedule } = task;
            if (schedule.kind === 'span' &&
                schedule.finish.compare(schedule.start) < 0) {
                warnOnce(`span:${entry.id}`, () => {
                    logGhostCode('GHOST048', { id: entry.id });
                });
            }
            if (task.progress != null && readProgress(task) === undefined) {
                warnOnce(`progress:${entry.id}`, () => {
                    logGhostCode('GHOST082', {
                        id: entry.id,
                        progress: String(task.progress),
                    });
                });
            }
            if (task.baseline && !readBaseline(task)) {
                warnOnce(`baseline:${entry.id}`, () => {
                    logGhostCode('GHOST083', { id: entry.id });
                });
            }
        }
    }, { immediate: true });
    watch(gantt.lateWindow, (isLate) => {
        if (isLate) {
            warnOnce('late-window', () => {
                logGhostCode('GHOST086');
            });
        }
    });
    watch(() => listColumns.value.leftOut, (ids) => {
        for (const id of ids) {
            warnOnce(`column:${id}`, () => {
                logGhostCode('GHOST084', { id });
            });
        }
    }, { immediate: true });
    watch(() => props.range, (range) => {
        if (range.finish.compare(range.start) < 0) {
            warnOnce(`range:${range.start.toString()}:${range.finish.toString()}`, () => {
                logGhostCode('GHOST049', {
                    start: range.start.toString(),
                    finish: range.finish.toString(),
                });
            });
        }
    }, { immediate: true });
    watch(() => props.tasks.length === 0 && !slots.empty, (missing) => {
        if (missing) {
            warnOnce('empty', () => {
                logGhostCode('GHOST050');
            });
        }
    }, { immediate: true });
}
let __VLS_exposed;
defineExpose({
    focusTask: gantt.focusTask,
    announce: gantt.announce,
});
const __VLS_defaults = {
    dependencies: () => [],
    startDependency: undefined,
    columns: () => ['dependencies'],
    expanded: undefined,
    defaultExpanded: 'all',
    selected: undefined,
    defaultSelected: undefined,
    selectionMode: 'single',
    taskErrors: () => [],
    taskAttrs: undefined,
    timeScale: 'day',
    isNonWorkingDay: undefined,
    today: undefined,
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    rowWindow: undefined,
    messages: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(gantt, {});
    __VLS_withDotValue(text, {});
    __VLS_withDotValue(listColumns, {});
    __VLS_withDotValue(timeline, {});
    __VLS_withDotValue(todayOffset, {});
    __VLS_withDotValue(editorOpen, {});
    __VLS_withDotValue(editorError, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...(__VLS_unwrap(rootAttrs, {})),
        ...{ class: "ghost-gantt" },
        'data-part': "root",
        'data-ghost-gantt': true,
        'data-time-scale': (__VLS_ctx.timeScale),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-gantt']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: (gantt.value.treegridRef),
        ...(__VLS_unwrap(treegridAttrs, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "row",
        'data-part': "header",
        'aria-rowindex': (__VLS_unwrap(rowIndex, {})(-1)),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "columnheader",
        'data-part': "title",
    });
    (text.value.columnTask);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        role: "columnheader",
        'data-part': "dates",
    });
    (text.value.columnDates);
    const __VLS_0 = __VLS_tryAsConstant((listColumns.value.all));
    for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (column === 'dependencies' ? column : column.id),
        });
        if (column === 'dependencies') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                role: "columnheader",
                'data-part': "dependencies",
                ...{ style: (__VLS_unwrap(dependenciesStyle, {})) },
            });
            (text.value.columnDependencies);
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                role: "columnheader",
                'data-part': "cell",
                'data-column-id': (column.id),
            });
            (column.header);
        }
        // @ts-ignore
        [rootAttrs, timeScale, gantt, treegridAttrs, rowIndex, text, text, text, listColumns, dependenciesStyle,];
    }
    if (gantt.value.hasTimeline.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'aria-hidden': "true",
            'data-part': "timeline",
        });
        const __VLS_1 = __VLS_tryAsConstant((timeline.value.upper));
        for (const [unit] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (unit.offset),
                'data-gantt-month': true,
                ...{ style: (__VLS_unwrap(position, {})(unit.offset, unit.days)) },
            });
            (unit.label);
            // @ts-ignore
            [gantt, timeline, position,];
        }
        const __VLS_2 = __VLS_tryAsConstant((timeline.value.lower));
        for (const [unit] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (unit.offset),
                'data-gantt-day': true,
                ...{ style: (__VLS_unwrap(position, {})(unit.offset, unit.days)) },
            });
            (unit.label);
            // @ts-ignore
            [timeline, position,];
        }
    }
    if (gantt.value.visibleRows.value.length > 0) {
        const __VLS_3 = __VLS_tryAsConstant((gantt.value.mountedRows.value));
        for (const [{ key, entry, index, size }, at] of __VLS_vFor(__VLS_nonNull(__VLS_3))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (key),
            });
            if (entry) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onKeydown: (...[$event]) => {
                            void $event;
                            if (!(gantt.value.visibleRows.value.length > 0))
                                throw 0;
                            if (!(entry))
                                throw 0;
                            return (gantt.value.onRowKeydown(entry, $event));
                            // @ts-ignore
                            [gantt, gantt, gantt,];
                        } },
                    ...{ onFocus: (...[$event]) => {
                            void $event;
                            if (!(gantt.value.visibleRows.value.length > 0))
                                throw 0;
                            if (!(entry))
                                throw 0;
                            return (gantt.value.onRowFocus(entry.id, $event));
                            // @ts-ignore
                            [gantt,];
                        } },
                    ...(consumerAttrs(entry.task)),
                    ref: (gantt.value.rowRef(entry.id)),
                    role: "row",
                    'data-part': "row",
                    'aria-rowindex': (__VLS_unwrap(rowIndex, {})(index)),
                    tabindex: (gantt.value.tabTargetId.value === entry.id ? 0 : -1),
                    'aria-level': (entry.level),
                    'aria-setsize': (entry.setSize),
                    'aria-posinset': (entry.posInSet),
                    'aria-expanded': (gantt.value.isExpanded(entry)),
                    'aria-selected': (gantt.value.isSelected(entry.id)),
                    'aria-labelledby': (`${idFor(entry.id, 'title')} ${idFor(entry.id, 'dates')}`),
                    'aria-describedby': (__VLS_unwrap(descriptionIds, {})(entry.id)),
                    'data-level': (entry.level),
                    'data-kind': (gantt.value.getBar(entry.task)?.kind ?? entry.task.schedule.kind),
                    'data-expanded': (__VLS_unwrap(flag, {})(gantt.value.isExpanded(entry))),
                    'data-selected': (__VLS_unwrap(flag, {})(gantt.value.isSelected(entry.id))),
                    'data-editable': (__VLS_unwrap(flag, {})(entry.task.editable)),
                    'data-invalid': (__VLS_unwrap(flag, {})(gantt.value.getError(entry.id) !== undefined)),
                    'data-link-target': (gantt.value.getLinkTarget(entry.id)),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    id: (idFor(entry.id, 'title')),
                    role: "rowheader",
                    'data-part': "title",
                });
                if (entry.hasChildren) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!(gantt.value.visibleRows.value.length > 0))
                                    throw 0;
                                if (!(entry))
                                    throw 0;
                                if (!(entry.hasChildren))
                                    throw 0;
                                return (gantt.value.onToggleClick(entry, $event));
                                // @ts-ignore
                                [gantt, gantt, gantt, gantt, gantt, gantt, gantt, gantt, gantt, gantt, rowIndex, descriptionIds, flag, flag, flag, flag,];
                            } },
                        'aria-hidden': "true",
                        'data-part': "toggle",
                        'data-expanded': (__VLS_unwrap(flag, {})(gantt.value.isExpanded(entry))),
                    });
                }
                const __VLS_5 = __VLS_asFunctionalSlot(slots.task);
                __VLS_5({
                    ...(gantt.value.getSlotProps(entry)),
                });
                (entry.task.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    role: "gridcell",
                    'data-part': "dates",
                    'aria-readonly': (entry.task.editable ? undefined : 'true'),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (idFor(entry.id, 'dates')),
                });
                (gantt.value.getDatesText(entry.task));
                if (gantt.value.getDetailsText(entry.id) !== '') {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        id: (idFor(entry.id, 'details')),
                        'data-part': "details",
                    });
                    (gantt.value.getDetailsText(entry.id));
                }
                if (entry.task.editable) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!(gantt.value.visibleRows.value.length > 0))
                                    throw 0;
                                if (!(entry))
                                    throw 0;
                                if (!(entry.task.editable))
                                    throw 0;
                                return (gantt.value.onEditButtonClick(entry.id));
                                // @ts-ignore
                                [gantt, gantt, gantt, gantt, gantt, gantt, flag,];
                            } },
                        type: "button",
                        tabindex: "-1",
                        ...{ class: "ghost-button" },
                        'data-part': "edit-button",
                        'data-tone': "neutral",
                        'data-size': "sm",
                        'aria-label': (text.value.editDatesButton(entry.task)),
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                    (text.value.editDatesButtonLabel);
                }
                if (gantt.value.getError(entry.id) !== undefined) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        id: (idFor(entry.id, 'error')),
                        'data-part': "error",
                    });
                    (gantt.value.getError(entry.id));
                }
                const __VLS_6 = __VLS_tryAsConstant((listColumns.value.all));
                for (const [column] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                        key: (column === 'dependencies' ? column : column.id),
                    });
                    if (column === 'dependencies') {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            id: (idFor(entry.id, 'dependencies')),
                            role: "gridcell",
                            'data-part': "dependencies",
                            ...{ style: (__VLS_unwrap(dependenciesStyle, {})) },
                        });
                        const __VLS_7 = __VLS_tryAsConstant((gantt.value.getDependencyLines(entry.id)));
                        for (const [line, nth] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                                key: (line.dependency.id + line.direction),
                            });
                            if (nth > 0) {
                                (' ');
                            }
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                'data-dangling': (__VLS_unwrap(flag, {})(line.dangling)),
                            });
                            (gantt.value.getDependencyText(line));
                            // @ts-ignore
                            [gantt, gantt, gantt, gantt, text, text, listColumns, dependenciesStyle, flag,];
                        }
                    }
                    else {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            role: "gridcell",
                            'data-part': "cell",
                            'data-column-id': (column.id),
                        });
                        const __VLS_9 = __VLS_asFunctionalSlot(slots.cell);
                        __VLS_9({
                            ...(gantt.value.getSlotProps(entry)),
                            column: (column),
                        });
                        (column.text(entry.task));
                    }
                    // @ts-ignore
                    [gantt,];
                }
                if (gantt.value.hasTimeline.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'aria-hidden': "true",
                        'data-part': "timeline",
                        ...{ style: (gantt.value.canDraw(entry.task)
                                ? gantt.value.getGestureStyle(entry.task)
                                : undefined) },
                    });
                    (gantt.value.canDraw(entry.task) ? gestureListeners(entry.task) : {});
                    const __VLS_10 = __VLS_tryAsConstant(([gantt.value.getBaselineBar(entry.task)]));
                    for (const [baseline] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                            key: (baseline?.kind ?? 'none'),
                        });
                        if (baseline) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                                'data-part': "baseline",
                                'data-kind': (baseline.kind),
                                'data-clipped-start': (__VLS_unwrap(flag, {})(baseline.kind === 'span' && baseline.clippedStart)),
                                'data-clipped-finish': (__VLS_unwrap(flag, {})(baseline.kind === 'span' && baseline.clippedFinish)),
                                ...{ style: ([
                                        __VLS_unwrap(position, {})(baseline.offset, baseline.kind === 'span' ? baseline.days : undefined),
                                        __VLS_unwrap(PRESS_THROUGH, {}),
                                    ]) },
                            });
                        }
                        // @ts-ignore
                        [gantt, gantt, gantt, gantt, gantt, position, flag, flag, PRESS_THROUGH,];
                    }
                    const __VLS_11 = __VLS_tryAsConstant(([gantt.value.getBar(entry.task)]));
                    for (const [bar] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                            key: (bar?.kind ?? 'none'),
                        });
                        if (bar?.kind === 'span') {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                ref: (gantt.value.barRef(entry.id)),
                                'data-part': "bar",
                                'data-kind': "span",
                                'data-clipped-start': (__VLS_unwrap(flag, {})(bar.clippedStart)),
                                'data-clipped-finish': (__VLS_unwrap(flag, {})(bar.clippedFinish)),
                                'data-editable': (__VLS_unwrap(flag, {})(entry.task.editable)),
                                'data-state': (gantt.value.isPreviewing(entry.id) ? 'previewing' : undefined),
                                ...{ style: ([
                                        __VLS_unwrap(position, {})(bar.offset, bar.days),
                                        gantt.value.getGestureStyle(entry.task),
                                    ]) },
                            });
                            (gestureListeners(entry.task));
                            if (gantt.value.getProgressFill(entry.task, bar) > 0) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                                    'data-part': "progress",
                                    ...{ style: ([
                                            {
                                                '--ghost-gantt-progress': String(gantt.value.getProgressFill(entry.task, bar)),
                                            },
                                            __VLS_unwrap(PRESS_THROUGH, {}),
                                        ]) },
                                });
                            }
                            if (gantt.value.getGestureTargets(entry.task).start &&
                                !bar.clippedStart) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                                    ...{ onPointerdown: (...[$event]) => {
                                            void $event;
                                            if (!(gantt.value.visibleRows.value.length > 0))
                                                throw 0;
                                            if (!(entry))
                                                throw 0;
                                            if (!(gantt.value.hasTimeline.value))
                                                throw 0;
                                            if (!(bar?.kind === 'span'))
                                                throw 0;
                                            if (!(gantt.value.getGestureTargets(entry.task).start &&
                                                !bar.clippedStart))
                                                throw 0;
                                            return (gantt.value.onGesturePointerDown(entry.id, 'change-start', $event));
                                            // @ts-ignore
                                            [gantt, gantt, gantt, gantt, gantt, gantt, gantt, gantt, position, flag, flag, flag, PRESS_THROUGH,];
                                        } },
                                    'data-part': "start-edge",
                                });
                            }
                            const __VLS_13 = __VLS_asFunctionalSlot(slots.bar);
                            __VLS_13({
                                ...(gantt.value.getSlotProps(entry)),
                            });
                            if (gantt.value.getGestureTargets(entry.task).finish &&
                                !bar.clippedFinish) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                                    ...{ onPointerdown: (...[$event]) => {
                                            void $event;
                                            if (!(gantt.value.visibleRows.value.length > 0))
                                                throw 0;
                                            if (!(entry))
                                                throw 0;
                                            if (!(gantt.value.hasTimeline.value))
                                                throw 0;
                                            if (!(bar?.kind === 'span'))
                                                throw 0;
                                            if (!(gantt.value.getGestureTargets(entry.task).finish &&
                                                !bar.clippedFinish))
                                                throw 0;
                                            return (gantt.value.onGesturePointerDown(entry.id, 'change-finish', $event));
                                            // @ts-ignore
                                            [gantt, gantt, gantt,];
                                        } },
                                    'data-part': "finish-edge",
                                });
                            }
                        }
                        else if (bar?.kind === 'milestone') {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                ref: (gantt.value.barRef(entry.id)),
                                'data-part': "milestone",
                                'data-kind': "milestone",
                                'data-editable': (__VLS_unwrap(flag, {})(entry.task.editable)),
                                'data-state': (gantt.value.isPreviewing(entry.id) ? 'previewing' : undefined),
                                ...{ style: ([
                                        __VLS_unwrap(position, {})(bar.offset),
                                        gantt.value.getGestureStyle(entry.task),
                                    ]) },
                            });
                            (gestureListeners(entry.task));
                            const __VLS_15 = __VLS_asFunctionalSlot(slots.bar);
                            __VLS_15({
                                ...(gantt.value.getSlotProps(entry)),
                            });
                        }
                        if (bar) {
                            const __VLS_16 = __VLS_tryAsConstant((gantt.value.getLinkEdges(entry.task, bar)));
                            for (const [edge] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                                    ...{ onPointerdown: (...[$event]) => {
                                            void $event;
                                            if (!(gantt.value.visibleRows.value.length > 0))
                                                throw 0;
                                            if (!(entry))
                                                throw 0;
                                            if (!(gantt.value.hasTimeline.value))
                                                throw 0;
                                            if (!(bar))
                                                throw 0;
                                            return (gantt.value.onLinkPointerDown(entry.id, edge, $event));
                                            // @ts-ignore
                                            [gantt, gantt, gantt, gantt, gantt, gantt, position, flag,];
                                        } },
                                    ...{ onTouchmove: (gantt.value.onGestureTouchMove) },
                                    ...{ onContextmenu: (gantt.value.onGestureContextMenu) },
                                    key: (edge),
                                    'data-part': (`link-${edge}`),
                                    'data-kind': (bar.kind),
                                    ...{ style: ([
                                            __VLS_unwrap(position, {})(bar.offset, bar.kind === 'span' ? bar.days : undefined),
                                            __VLS_unwrap(GESTURE_STYLE, {}),
                                        ]) },
                                });
                                // @ts-ignore
                                [gantt, gantt, position, GESTURE_STYLE,];
                            }
                        }
                        // @ts-ignore
                        [];
                    }
                }
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                    ref: (at === 0 ? __VLS_unwrap(setWindowStart, {}) : undefined),
                    'aria-hidden': "true",
                    'data-virtual-spacer': true,
                    ...{ style: ({ blockSize: `${size}px` }) },
                });
            }
            // @ts-ignore
            [setWindowStart,];
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            role: "row",
            'data-part': "row",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(emptyId, {})),
            role: "gridcell",
            'data-part': "empty",
        });
        const __VLS_18 = __VLS_asFunctionalSlot(slots.empty);
        __VLS_18({});
    }
    if (gantt.value.hasTimeline.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'aria-hidden': "true",
            'data-gantt-layer': true,
            ...{ style: ({
                    '--ghost-gantt-rows': String(gantt.value.visibleRows.value.length),
                }) },
        });
        const __VLS_19 = __VLS_tryAsConstant((gantt.value.shadedDays.value));
        for (const [run] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                key: (run.offset),
                'data-part': "non-working",
                ...{ style: ([__VLS_unwrap(position, {})(run.offset, run.days), __VLS_unwrap(PRESS_THROUGH, {})]) },
            });
            // @ts-ignore
            [gantt, gantt, gantt, position, PRESS_THROUGH, emptyId,];
        }
        if (__VLS_ctx.timeScale !== 'day') {
            const __VLS_20 = __VLS_tryAsConstant((timeline.value.lower));
            for (const [unit] of __VLS_vFor(__VLS_nonNull(__VLS_20))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    key: (unit.offset),
                    'data-part': "unit-line",
                    ...{ style: (__VLS_unwrap(position, {})(unit.offset)) },
                });
                // @ts-ignore
                [timeScale, timeline, position,];
            }
        }
        if (todayOffset.value !== undefined) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                'data-part': "today",
                ...{ style: (__VLS_unwrap(position, {})(todayOffset.value, 1)) },
            });
        }
        const __VLS_21 = __VLS_tryAsConstant((gantt.value.mountedConnectors.value));
        for (const [connector] of __VLS_vFor(__VLS_nonNull(__VLS_21))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                key: (connector.dependency.id),
                'data-part': "connector",
                'data-type': (connector.dependency.type),
                ...{ style: ({
                        '--ghost-gantt-from-day': String(connector.fromDay),
                        '--ghost-gantt-from-row': String(connector.fromRow),
                        '--ghost-gantt-to-day': String(connector.toDay),
                        '--ghost-gantt-to-row': String(connector.toRow),
                    }) },
            });
            // @ts-ignore
            [gantt, position, todayOffset, todayOffset,];
        }
        if (gantt.value.linkStart.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                ref: (gantt.value.linkRef),
                'data-part': "link-preview",
                ...{ style: ({
                        '--ghost-gantt-from-day': String(gantt.value.linkStart.value.day),
                        '--ghost-gantt-from-row': String(gantt.value.linkStart.value.row),
                    }) },
            });
        }
    }
    const __VLS_22 = GhostVisuallyHidden || GhostVisuallyHidden;
    // @ts-ignore
    const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
        // @ts-ignore
        role: "status", 'aria-live': "polite", dataPart: "status",
    }));
    const __VLS_24 = __VLS_23({
        role: "status",
        'aria-live': "polite",
        dataPart: "status",
    }, ...__VLS_functionalComponentArgsRest(__VLS_23));
    var __VLS_25;
    const { default: __VLS_27 } = __VLS_nonNull(__VLS_25.slots);
    (gantt.value.statusMessage.value);
    // @ts-ignore
    [gantt, gantt, gantt, gantt, gantt,];
    const __VLS_28 = GhostDialog || GhostDialog;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
        // @ts-ignore
        ...{ 'onUpdate:open': {} }, open: (editorOpen.value),
    }));
    const __VLS_30 = __VLS_29({
        ...{ 'onUpdate:open': {} },
        open: (editorOpen.value),
    }, ...__VLS_functionalComponentArgsRest(__VLS_29));
    let __VLS_33;
    const __VLS_34 = {
        /** @type {typeof __VLS_33.'update:open'} */
        'onUpdate:open': (onEditorOpenChange),
    };
    void __VLS_34;
    var __VLS_31;
    var __VLS_32;
    const { default: __VLS_35 } = __VLS_nonNull(__VLS_31.slots);
    if (editorOpen.value) {
        const __VLS_36 = GhostDialogOverlay;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            portalTo: (__VLS_ctx.portalTo), dataGhostGanttEditorOverlay: true,
        }));
        const __VLS_38 = __VLS_37({
            portalTo: (__VLS_ctx.portalTo),
            dataGhostGanttEditorOverlay: true,
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
    }
    if (editorOpen.value && gantt.value.editorTask.value) {
        const __VLS_41 = GhostDialogContent || GhostDialogContent;
        // @ts-ignore
        const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
            // @ts-ignore
            portalTo: (__VLS_ctx.portalTo), dataGanttEditor: (__VLS_unwrap(baseId, {})), dataGhostGanttEditor: true, returnFocus: (gantt.value.editorReturnElement),
        }));
        const __VLS_43 = __VLS_42({
            portalTo: (__VLS_ctx.portalTo),
            dataGanttEditor: (__VLS_unwrap(baseId, {})),
            dataGhostGanttEditor: true,
            returnFocus: (gantt.value.editorReturnElement),
        }, ...__VLS_functionalComponentArgsRest(__VLS_42));
        var __VLS_44;
        const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
        const __VLS_47 = GhostDialogTitle || GhostDialogTitle;
        // @ts-ignore
        const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
        // @ts-ignore
        }));
        const __VLS_49 = __VLS_48({}, ...__VLS_functionalComponentArgsRest(__VLS_48));
        var __VLS_50;
        const { default: __VLS_52 } = __VLS_nonNull(__VLS_50.slots);
        (text.value.editDates(gantt.value.editorTask.value));
        // @ts-ignore
        [gantt, gantt, gantt, text, editorOpen, editorOpen, editorOpen, portalTo, portalTo, baseId,];
        if (gantt.value.editorNotice.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (__VLS_unwrap(editorNoticeId, {})),
                'data-part': "editor-notice",
            });
            (gantt.value.editorNotice.value);
        }
        if (editorError.value !== undefined) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                id: (__VLS_unwrap(editorErrorId, {})),
                'data-part': "error",
            });
            (editorError.value);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...{ onSubmit: (...[$event]) => {
                    void $event;
                    if (!(editorOpen.value && gantt.value.editorTask.value))
                        throw 0;
                    return (void onEditorSubmit($event));
                    // @ts-ignore
                    [gantt, gantt, editorNoticeId, editorError, editorError, editorErrorId,];
                } },
            novalidate: true,
            'data-part': "editor-form",
        });
        const __VLS_53 = __VLS_tryAsConstant((__VLS_unwrap(editorFields, {})));
        for (const [field] of __VLS_vFor(__VLS_nonNull(__VLS_53))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                key: (field),
                'data-gantt-field': (field),
                'data-part': "field",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                for: (__VLS_unwrap(fieldId, {})(field)),
            });
            (__VLS_unwrap(fieldLabel, {})(field));
            const __VLS_54 = GhostDatePicker || GhostDatePicker;
            // @ts-ignore
            const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(fieldValue, {})(field)), locale: (__VLS_unwrap(resolvedLocale, {})), today: (props.today), invalid: (gantt.value.fieldErrors.value[field] !== undefined),
            }));
            const __VLS_56 = __VLS_55({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (__VLS_unwrap(fieldValue, {})(field)),
                locale: (__VLS_unwrap(resolvedLocale, {})),
                today: (props.today),
                invalid: (gantt.value.fieldErrors.value[field] !== undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_55));
            let __VLS_59;
            const __VLS_60 = {
                /** @type {typeof __VLS_59.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(editorOpen.value && gantt.value.editorTask.value))
                        throw 0;
                    return (gantt.value.setDraft(field, $event));
                    // @ts-ignore
                    [gantt, gantt, editorFields, fieldId, fieldLabel, fieldValue, resolvedLocale,];
                },
            };
            void __VLS_60;
            var __VLS_57;
            var __VLS_58;
            const { default: __VLS_61 } = __VLS_nonNull(__VLS_57.slots);
            {
                const { default: __VLS_62 } = __VLS_nonNull(__VLS_57.slots);
                const [picker] = __VLS_vSlot(__VLS_nonNull(__VLS_62));
                const __VLS_63 = GhostDatePickerInput;
                // @ts-ignore
                const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
                    // @ts-ignore
                    id: (__VLS_unwrap(fieldId, {})(field)), 'aria-describedby': (fieldDescription(field)), dataGanttUnparsed: (hasUnparsedText(picker) ? '' : undefined),
                }));
                const __VLS_65 = __VLS_64({
                    id: (__VLS_unwrap(fieldId, {})(field)),
                    'aria-describedby': (fieldDescription(field)),
                    dataGanttUnparsed: (hasUnparsedText(picker) ? '' : undefined),
                }, ...__VLS_functionalComponentArgsRest(__VLS_64));
                const __VLS_68 = GhostDatePickerTrigger;
                // @ts-ignore
                const __VLS_69 = __VLS_asFunctionalComponent1(__VLS_68, new __VLS_68({
                // @ts-ignore
                }));
                const __VLS_70 = __VLS_69({}, ...__VLS_functionalComponentArgsRest(__VLS_69));
                const __VLS_73 = GhostDatePickerContent;
                // @ts-ignore
                const __VLS_74 = __VLS_asFunctionalComponent1(__VLS_73, new __VLS_73({
                    // @ts-ignore
                    portalTo: (__VLS_ctx.portalTo),
                }));
                const __VLS_75 = __VLS_74({
                    portalTo: (__VLS_ctx.portalTo),
                }, ...__VLS_functionalComponentArgsRest(__VLS_74));
                // @ts-ignore
                [portalTo, fieldId,];
            }
            // @ts-ignore
            [];
            if (gantt.value.fieldErrors.value[field] !== undefined) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (__VLS_unwrap(fieldErrorId, {})(field)),
                    'data-part': "field-error",
                });
                (gantt.value.fieldErrors.value[field]);
            }
            // @ts-ignore
            [gantt, gantt, fieldErrorId,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
            ...{ class: "ghost-button" },
            'data-part': "save",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
        (text.value.save);
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(editorOpen.value && gantt.value.editorTask.value))
                        throw 0;
                    return (gantt.value.cancelEditor());
                    // @ts-ignore
                    [gantt, text,];
                } },
            type: "button",
            ...{ class: "ghost-button" },
            'data-part': "cancel",
            'data-tone': "neutral",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
        (text.value.cancel);
        // @ts-ignore
        [text,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
