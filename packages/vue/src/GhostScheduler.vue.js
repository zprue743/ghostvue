import { toCalendarDate, toTimeZone } from '@internationalized/date';
import { computed, nextTick, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { readConsumerDataAttrs } from './consumer-data-attrs';
import { logGhostCode } from './dev-codes';
import { useConfigLocale, useConfigMessages } from './ghost-config-provider';
import GhostButton from './GhostButton.vue';
import GhostCalendarGrid from './GhostCalendarGrid.vue';
import GhostCalendarHeader from './GhostCalendarHeader.vue';
import GhostCalendarHeading from './GhostCalendarHeading.vue';
import GhostCalendarNextButton from './GhostCalendarNextButton.vue';
import GhostCalendarPrevButton from './GhostCalendarPrevButton.vue';
import GhostDatePicker from './GhostDatePicker.vue';
import GhostDatePickerCalendar from './GhostDatePickerCalendar.vue';
import GhostDatePickerContent from './GhostDatePickerContent.vue';
import GhostDatePickerInput from './GhostDatePickerInput.vue';
import GhostDatePickerTrigger from './GhostDatePickerTrigger.vue';
import GhostDialog from './GhostDialog.vue';
import GhostDialogContent from './GhostDialogContent.vue';
import GhostDialogDescription from './GhostDialogDescription.vue';
import GhostDialogOverlay from './GhostDialogOverlay.vue';
import GhostDialogTitle from './GhostDialogTitle.vue';
import GhostField from './GhostField.vue';
import GhostFieldControl from './GhostFieldControl.vue';
import GhostFieldDescription from './GhostFieldDescription.vue';
import GhostFieldError from './GhostFieldError.vue';
import GhostFieldLabel from './GhostFieldLabel.vue';
import GhostInlineAlert from './GhostInlineAlert.vue';
import GhostInput from './GhostInput.vue';
import GhostRadioGroup from './GhostRadioGroup.vue';
import GhostRadioGroupItem from './GhostRadioGroupItem.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { placeInDays } from './scheduler-days';
import { clipToRange, dayStartMarks, hourMarks, instantMs, isEnglishLocale, isValidTimeZone, repeatedOccurrence, } from './scheduler-model';
import { DRAG_STYLE, useSchedulerController, } from './use-scheduler-controller';
import { useGhostId } from './use-ghost-id';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Headless GhostScheduler (docs/components/scheduler-spec.md). App-owned,
     * timed events render in a timeline (a `grid` on an elapsed-time axis, spec
     * S2, S9), in the same grid with a column for each day on a shared clock axis
     * (spec S23), or in a compact agenda (headed days of lists in a named region),
     * in one labeled display zone. `resources` divide the timeline into a column
     * for each, on its own axis, and are text in the other views (spec S24).
     * `allDayEvents` are a list before the grid, on the day columns banners in
     * the head, and in the agenda items of their dates (spec S28). Editable events offer a Reschedule action that
     * opens a modal editor; Save calls `requestReschedule` once and the
     * application answers with an outcome (spec S4). Editable timeline events
     * can also be dragged with a pointer or touch; a drop makes the same request
     * as the editor. With `resizable`, an allowed event also gets an end edge to
     * drag and a Duration field in the editor, which change its length through
     * the same request. With `reassignable`, it can be dragged into another
     * resource's column and gets a Resource field. With `startCreate`, a span can be drawn on the empty
     * timeline and is handed to the application. The scheduler never writes
     * `events`.
     *
     * `class` and `style` go to the root; every other fallthrough attribute,
     * including the required `aria-label` or `aria-labelledby`, goes to the
     * current view's scroll surface.
     *
     * Layout is left to CSS: events, hour labels and markers carry elapsed
     * minutes from `range.start` as custom properties that a stylesheet
     * multiplies by `--ghost-scheduler-hour-size / 60`, so markup contains no
     * measured pixels and is identical on the server and the client.
     *
     * Built-in controls carry the class and attributes of their standalone
     * themed component, so a theme scope styles them like that component, as
     * on the Gantt chart and the board: Reschedule and Select are small neutral
     * `ghost-button`s (they sit in an event), and the editor's Cancel is a
     * neutral GhostButton beside the default Save. Reschedule and Select stay
     * plain `<button>` elements rather than the headless GhostButton, which
     * would add `data-part="root"` beside their documented part names. None of
     * them sets `data-themed`, which would theme them on unthemed pages too.
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        view: 'timeline',
        resources: undefined,
        eventResource: undefined,
        reassignable: false,
        countsAsOverlap: undefined,
        eventAttrs: undefined,
        requestReschedule: undefined,
        resizable: false,
        selectedEvents: undefined,
        defaultSelectedEvents: undefined,
        selectionMode: 'single',
        selectedInterval: undefined,
        shadedIntervals: () => [],
        allDayEvents: () => [],
        startCreate: undefined,
        snapMinutes: 15,
        now: undefined,
        locale: undefined,
        parseTime: undefined,
        formatTime: undefined,
        headingLevel: 3,
        portalTo: undefined,
        messages: undefined,
    });
    const configMessages = useConfigMessages('scheduler', () => props.messages);
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const resolvedLocale = useConfigLocale(props);
    const baseId = useGhostId('ghost-scheduler');
    const root = useTemplateRef('root');
    const surface = useTemplateRef('surface');
    const head = useTemplateRef('head');
    /* Runs a development warning once per key for this scheduler. */
    const warned = new Set();
    function warnOnce(key, report) {
        if (warned.has(key))
            return;
        warned.add(key);
        report();
    }
    const errorText = (error) => error instanceof Error ? error.message : 'not an Error';
    const scheduler = useSchedulerController({
        events: () => props.events,
        timeZone: () => props.timeZone,
        range: () => props.range,
        view: () => props.view,
        resources: () => props.resources,
        eventResource: () => props.eventResource,
        countsAsOverlap: () => props.countsAsOverlap,
        onOverlapProblem: process.env.NODE_ENV === 'production'
            ? undefined
            : (problem) => {
                if ('error' in problem) {
                    logGhostCode('GHOST107', { error: errorText(problem.error) });
                    return;
                }
                warnOnce('overlap-answer', () => {
                    const { answer } = problem;
                    logGhostCode('GHOST108', {
                        answer: answer instanceof Promise
                            ? 'a promise'
                            : `a value of type ${typeof answer}`,
                    });
                });
            },
        requestReschedule: () => props.requestReschedule,
        resizable: () => props.resizable,
        reassignable: () => props.reassignable,
        startCreate: () => props.startCreate,
        selectedEvents: () => props.selectedEvents,
        defaultSelectedEvents: () => props.defaultSelectedEvents,
        selectionMode: () => props.selectionMode,
        snapMinutes: () => props.snapMinutes,
        locale: () => resolvedLocale.value,
        parseTime: () => props.parseTime,
        formatTime: () => props.formatTime,
        messages: () => configMessages.value,
        root,
        surface,
        head,
        onUpdateSelected: (next) => {
            emit('update:selectedEvents', next);
        },
        uncommittedDate: () => {
            const state = fieldElement('date')?.dataset['schedulerDateState'];
            return state === 'unreadable' || state === 'unconfirmed';
        },
        calendarOpen: () => fieldElement('date')?.dataset['schedulerDateOpen'] !== undefined,
    });
    const text = scheduler.messages;
    const format = scheduler.format;
    const layout = scheduler.layout;
    // ---- Attributes ------------------------------------------------------------------
    const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }));
    const zoneId = computed(() => `${baseId.value}-zone`);
    const emptyId = computed(() => `${baseId.value}-empty`);
    const isEmpty = computed(() => layout.value.entries.length === 0);
    const surfaceAttrs = computed(() => {
        const merged = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'class' && key !== 'style')
                merged[key] = value;
        }
        // Every view is described by the zone label, clock changes, the selected
        // interval and the current time (spec "Semantics").
        const ids = [zoneId.value];
        if (props.view !== 'agenda' && isEmpty.value)
            ids.push(emptyId.value);
        const described = attrs['aria-describedby'];
        merged['aria-describedby'] =
            typeof described === 'string' && described.length > 0
                ? `${described} ${ids.join(' ')}`
                : ids.join(' ');
        return merged;
    });
    const flag = (value) => (value ? '' : undefined);
    /* SSR-stable IDs from the event's position in `events`; no random values. */
    const idFor = (entry, part) => `${baseId.value}-${String(entry.ordinal)}-${part}`;
    const headingTag = computed(() => `h${String(props.headingLevel)}`);
    const dayHeadingId = (key) => `${baseId.value}-day-${key}`;
    // ---- Zone description ----------------------------------------------------------------
    const zoneLabel = computed(() => text.value.timeZoneLabel(format.value, scheduler.timeZone.value));
    const clockChangeTexts = computed(() => layout.value.clockChanges.map((change) => ({
        key: String(instantMs(change.at)),
        style: position(changePlace(instantMs(change.at))),
        direction: change.direction,
        text: text.value.clockChange(change, format.value),
    })));
    /* Without its resource, an interval would seem to be in all of them. */
    const isKnown = ({ resourceId }) => resourceId === undefined ||
        !scheduler.resources.value ||
        scheduler.resourceById(resourceId) !== undefined;
    const selected = computed(() => props.selectedInterval && isKnown(props.selectedInterval)
        ? props.selectedInterval
        : undefined);
    const selectedIntervalText = computed(() => selected.value
        ? text.value.selectedInterval(selected.value, format.value, scheduler.resourceById(selected.value.resourceId))
        : undefined);
    /* The shaded intervals that meet `range`, in time order. */
    const shaded = computed(() => props.shadedIntervals
        .filter((interval) => clipToRange(layout.value, interval) && isKnown(interval))
        .sort((a, b) => a.start.compare(b.start) || a.end.compare(b.end)));
    const nowPlace = computed(() => props.now ? placeOf(instantMs(props.now)) : undefined);
    const currentTimeText = computed(() => props.now && nowPlace.value
        ? text.value.currentTime(props.now, format.value)
        : undefined);
    /* Where the grid shows an instant, if it does. */
    function placeOf(ms) {
        if (scheduler.days.value)
            return placeInDays(scheduler.days.value, ms);
        const { validRange, startMs, endMs } = layout.value;
        return validRange && ms >= startMs && ms < endMs
            ? { offset: (ms - startMs) / 60_000 }
            : undefined;
    }
    /* A clock change is marked where the time that it skips starts. */
    function changePlace(ms) {
        const place = placeOf(ms) ?? { offset: 0 };
        const skipped = scheduler.days.value?.columns[place.column ?? 0]?.missing.find(({ offset, length }) => offset + length === place.offset);
        return skipped ? { ...place, offset: skipped.offset } : place;
    }
    const hours = computed(() => (scheduler.days.value?.hours ??
        hourMarks(layout.value, scheduler.timeZone.value)).map(({ offset, instant }) => ({
        key: String(instantMs(instant)),
        style: position({ offset }),
        repeated: repeatedOccurrence(instant) !== undefined,
        label: format.value.time(instant),
    })));
    const dayStarts = computed(() => 
    // Day columns have headings instead.
    (scheduler.days.value
        ? []
        : dayStartMarks(layout.value, scheduler.timeZone.value)).map(({ key, offset, date }) => ({
        key,
        style: position({ offset }),
        label: format.value.calendarDate(date),
    })));
    /* The clock times of the axis that a day does not have. */
    const missingTimes = computed(() => (scheduler.days.value?.columns ?? []).flatMap(({ missing }, column) => missing.map((time) => position({ column, ...time }))));
    /* The geometry that a stylesheet reads, in the order of its variables. */
    function position({ column, offset, length, }) {
        return {
            ...(column === undefined
                ? {}
                : { '--ghost-scheduler-column': String(column) }),
            '--ghost-scheduler-offset': String(offset),
            ...(length === undefined
                ? {}
                : { '--ghost-scheduler-length': String(length) }),
        };
    }
    /*
     * An interval's bands on the axis: one, or one for each column that it meets.
     * In a day column, the band of one resource would cover them all.
     */
    const bandsOf = (interval) => !interval ||
        (scheduler.days.value &&
            scheduler.resources.value &&
            interval.resourceId !== undefined)
        ? []
        : scheduler.placesOf(interval, interval.resourceId).map(position);
    // ---- Columns -----------------------------------------------------------------------------
    /* The days or the resources. Empty for a timeline without resources. */
    const columns = computed(() => scheduler.days.value?.columns.map(({ key, date }) => ({
        key,
        heading: text.value.dayHeading(date, format.value),
        day: key,
    })) ??
        scheduler.resourceColumns.value?.map(({ id, title }) => ({
            key: id,
            heading: title,
        })) ??
        []);
    /*
     * The all-day events that touch a shown date, by start and then in array
     * order. Dates are compared with dates, so none moves with the display zone,
     * and one that ends before it starts has no date at all.
     */
    const allDay = computed(() => {
        const { days } = layout.value;
        return [...props.allDayEvents]
            .sort((a, b) => a.start.compare(b.start))
            .flatMap((event) => {
            const dates = days.filter(({ date }) => date.compare(event.start) >= 0 && date.compare(event.end) <= 0);
            const [first] = dates;
            return first ? [{ event, dates, column: days.indexOf(first) }] : [];
        });
    });
    const allDayOn = (day) => allDay.value.filter(({ dates }) => dates.includes(day));
    /* The banner of an all-day event: its columns, and where it goes on. */
    function bannerAttrs({ event, dates, column }) {
        const [first] = layout.value.days;
        const last = layout.value.days.at(-1);
        return {
            'data-clipped-start': flag(first && event.start.compare(first.date) < 0),
            'data-clipped-end': flag(last && event.end.compare(last.date) > 0),
            style: {
                '--ghost-scheduler-column': String(column),
                '--ghost-scheduler-column-span': String(dates.length),
            },
        };
    }
    const columnsStyle = computed(() => columns.value.length > 0
        ? { '--ghost-scheduler-columns': String(columns.value.length) }
        : {});
    const today = computed(() => props.now
        ? toCalendarDate(toTimeZone(props.now, scheduler.timeZone.value)).toString()
        : undefined);
    /*
     * The head and the grid scroll sideways together. Each remembers its last
     * position, so the report of a scroll that this caused does nothing. It can
     * come after a later scroll of the other one, which it must not undo.
     */
    const lefts = new WeakMap();
    function scrollTogether(from, to) {
        if (!from || !to || from.scrollLeft === lefts.get(from))
            return;
        to.scrollLeft = from.scrollLeft;
        for (const box of [from, to])
            lefts.set(box, box.scrollLeft);
    }
    /*
     * A dragged event is drawn at its preview interval; lanes do not change
     * during a drag (spec "Preview"). Events with a drag target also carry the
     * behavioral touch and selection styles, which are not theming hooks. The
     * first block of an event is its row, and later day columns go on with it.
     */
    const blocks = computed(() => layout.value.entries.map((entry) => {
        const pieces = scheduler.piecesOf(entry).map((piece) => ({
            column: piece.column,
            style: {
                ...position(piece),
                '--ghost-scheduler-lane': String(piece.lane),
                '--ghost-scheduler-lanes': String(piece.lanes),
                ...scheduler.dragStyle(entry),
            },
        }));
        return { entry, place: pieces[0]?.style, later: pieces.slice(1) };
    }));
    /* What a row and its later blocks have in common, for the stylesheet. */
    const stateAttrs = (entry) => ({
        'data-event-id': entry.id,
        'data-editable': flag(scheduler.isEditable(entry.event)),
        'data-selected': flag(scheduler.isSelected(entry.id)),
        'data-pending': flag(scheduler.outstanding.value.has(entry.id)),
        'data-reschedule-error': flag(scheduler.lateErrors.value.has(entry.id)),
        'data-overlapping': flag(scheduler.overlapsOf(entry).length > 0),
        'data-clipped-start': flag(entry.clippedStart),
        'data-clipped-end': flag(entry.clippedEnd),
        'data-state': scheduler.isPreviewing(entry.id) ? 'previewing' : undefined,
        'data-resizable': flag(scheduler.hasEndEdge(entry)),
        'data-gesture': scheduler.previewGesture(entry.id),
    });
    /*
     * The names an application cannot set through `eventAttrs`: anything but
     * `class` and `data-*`, and the scheduler's own `data-*` names, on any part
     * (spec "Protected attributes").
     */
    const PROTECTED_DATA = /^data-(?:(?:ghost|scheduler)-|(?:part|event-id|editable|resizable|selected|pending|reschedule-error|overlapping|clipped-start|clipped-end|state|gesture|repeated|direction|view|day|today)$)/;
    /*
     * `eventAttrs` for an event's root element. It gets the record as supplied,
     * so a drag preview, a pending request or a rejection does not change it.
     */
    function consumerAttrs(entry) {
        return readConsumerDataAttrs(() => props.eventAttrs?.(entry.event), PROTECTED_DATA, process.env.NODE_ENV === 'production'
            ? undefined
            : {
                dropped: (name, stored) => {
                    warnOnce(`attrs:${stored}`, () => {
                        logGhostCode('GHOST109', { name });
                    });
                },
                threw: (error) => {
                    warnOnce('attrs-threw', () => {
                        logGhostCode('GHOST110', {
                            id: entry.id,
                            error: errorText(error),
                        });
                    });
                },
            });
    }
    /*
     * Listeners of an event body with a drag target. Others get none, so touch
     * over them stays passive.
     */
    function dragListeners(entry) {
        if (scheduler.dragStyle(entry) === undefined)
            return {};
        return {
            pointerdown: (event) => {
                scheduler.onRowPointerDown(entry.id, event);
            },
            touchmove: scheduler.onRowTouchMove,
            contextmenu: scheduler.onRowContextMenu,
        };
    }
    /* The same for the empty timeline while spans can be drawn on it. */
    const drawListeners = computed(() => scheduler.drawable.value
        ? {
            pointerdown: scheduler.onSurfacePointerDown,
            touchmove: scheduler.onRowTouchMove,
            contextmenu: scheduler.onSurfaceContextMenu,
        }
        : {});
    /* The span being drawn (spec "Drawing a new event"). */
    const draftBand = computed(() => {
        const interval = scheduler.drawnInterval.value;
        const [style] = bandsOf(interval && { ...interval, ...scheduler.drawnContext.value });
        return interval && style && { style, text: format.value.interval(interval) };
    });
    function rowDescribedBy(entry) {
        const ids = [idFor(entry, 'overlaps')];
        if (scheduler.resources.value)
            ids.unshift(idFor(entry, 'resource'));
        if (scheduler.statusText(entry.id) !== undefined)
            ids.push(idFor(entry, 'status'));
        return ids.join(' ');
    }
    function overlapsText(entry) {
        return text.value.overlaps(scheduler.overlapsOf(entry));
    }
    /* A column shows its resource, so there only the text for assistive technology
       is needed. */
    const resourceStyle = computed(() => scheduler.resourceColumns.value ? visuallyHiddenStyle : undefined);
    function onResourceChange(event) {
        if (event.target instanceof HTMLSelectElement) {
            scheduler.setDraftResource(event.target.value);
        }
    }
    function onSelectClick(id) {
        scheduler.toggleSelection(id);
    }
    // ---- Editor -----------------------------------------------------------------------------
    const editorOpen = computed(() => scheduler.editor.value !== null);
    const pendingOpen = computed(() => scheduler.editor.value?.phase === 'pending');
    const editorKey = computed(() => baseId.value);
    const editorCurrentId = computed(() => `${baseId.value}-editor-current`);
    const editorZoneId = computed(() => `${baseId.value}-editor-zone`);
    const endsAtId = computed(() => `${baseId.value}-ends-at`);
    const draftOverlapsId = computed(() => `${baseId.value}-draft-overlaps`);
    const draftOutsideRangeId = computed(() => `${baseId.value}-draft-outside-range`);
    const rejectionId = computed(() => `${baseId.value}-rejection`);
    const occurrenceLabelId = computed(() => `${baseId.value}-occurrence-label`);
    const endsAtText = computed(() => {
        const proposal = scheduler.draftProposal.value;
        return proposal ? text.value.endsAt(proposal, format.value) : undefined;
    });
    const draftOverlapsText = computed(() => {
        const titles = scheduler.draftOverlapTitles.value;
        return titles.length > 0 ? text.value.draftOverlaps(titles) : undefined;
    });
    const saveDescribedBy = computed(() => {
        const ids = [];
        if (endsAtText.value !== undefined)
            ids.push(endsAtId.value);
        if (draftOverlapsText.value !== undefined)
            ids.push(draftOverlapsId.value);
        if (scheduler.draftNote.value !== undefined)
            ids.push(draftOutsideRangeId.value);
        if (scheduler.editor.value?.error !== undefined)
            ids.push(rejectionId.value);
        return ids.length > 0 ? ids.join(' ') : undefined;
    });
    const occurrenceOptions = computed(() => {
        const typed = scheduler.editor.value?.typed;
        if (typed?.kind !== 'repeated')
            return [];
        return [
            {
                value: 'first',
                label: text.value.occurrence(typed.first, 'first', format.value),
            },
            {
                value: 'second',
                label: text.value.occurrence(typed.second, 'second', format.value),
            },
        ];
    });
    const occurrenceLabel = computed(() => {
        const time = scheduler.occurrenceTime.value;
        return time ? text.value.fieldOccurrence(time, format.value) : '';
    });
    /* Every picker error code maps to a scheduler message (spec "Editor"). */
    function pickerMessage(error) {
        if (error.code === 'required')
            return text.value.dateRequired;
        if (error.code === 'uncommitted')
            return text.value.dateUnconfirmed;
        return text.value.dateUnreadable;
    }
    /*
     * Save reads the committed date only. Text the picker could not parse keeps
     * the previous committed value, so the input reports it, and Save reads the
     * report after the blur commit from pressing Save has rendered.
     */
    function dateState(picker) {
        if (picker.errors.some((error) => error.code === 'parse' || error.code === 'incomplete')) {
            return 'unreadable';
        }
        return picker.pending ? 'unconfirmed' : undefined;
    }
    function editorElement() {
        if (typeof document === 'undefined')
            return null;
        for (const element of document.querySelectorAll('[data-scheduler-editor]')) {
            if (element.dataset['schedulerEditor'] === editorKey.value)
                return element;
        }
        return null;
    }
    function fieldElement(field) {
        const container = editorElement()?.querySelector(`[data-scheduler-part="${field}-field"]`);
        if (!container)
            return null;
        if (field === 'occurrence') {
            return (container.querySelector('input[type="radio"]:checked') ??
                container.querySelector('input[type="radio"]'));
        }
        // The picker also renders a hidden input that carries the committed value.
        return container.querySelector('input:not([type="hidden"])');
    }
    function initialFocus() {
        if (pendingOpen.value) {
            return (editorElement()?.querySelector('[data-scheduler-part="cancel"]') ?? null);
        }
        return fieldElement('date');
    }
    /*
     * When the controller rewrites the draft, the picker shows the new date by
     * itself unless it holds text it could not commit. Only then is it
     * re-created, and only while its calendar is closed, so the focused control
     * is never destroyed inside an open calendar. Focus on the re-created
     * input or trigger is put back, because an external change never moves
     * focus. Malformed text typed before opening the calendar survives a
     * rewrite while it is open, and Save reports it.
     */
    const pickerKey = shallowRef(0);
    let restoreDateFocus = null;
    watch(() => scheduler.editor.value?.dateKey, () => {
        const input = fieldElement('date');
        if (input?.dataset['schedulerDateState'] === undefined)
            return;
        if (input.dataset['schedulerDateOpen'] !== undefined)
            return;
        const active = typeof document === 'undefined' ? null : document.activeElement;
        const field = input.closest('[data-scheduler-part="date-field"]');
        restoreDateFocus =
            active === input
                ? 'input'
                : active instanceof HTMLElement && field?.contains(active)
                    ? 'trigger'
                    : null;
        pickerKey.value += 1;
    }, { flush: 'pre' });
    watch(pickerKey, () => {
        const target = restoreDateFocus;
        restoreDateFocus = null;
        if (target === 'input')
            fieldElement('date')?.focus();
        else if (target === 'trigger') {
            editorElement()
                ?.querySelector('[data-scheduler-part="date-field"] [data-part="trigger"]')
                ?.focus();
        }
    }, { flush: 'post' });
    watch(scheduler.fieldFocusRequests, ({ field }) => {
        void nextTick(() => {
            fieldElement(field)?.focus();
        });
    }, { flush: 'post' });
    function onEditorOpenChange(open) {
        if (!open)
            scheduler.dismissEditor();
    }
    async function requestSave() {
        // Let the blur commit of a focused field render first.
        await nextTick();
        const dateInput = fieldElement('date');
        const problem = dateInput?.dataset['schedulerDateState'];
        scheduler.save(problem === 'unreadable' || problem === 'unconfirmed' ? problem : undefined);
        /*
         * Pending disables the fields. A field that saved with Enter would lose
         * focus to the page when it is disabled, so focus moves to Save first,
         * which stays focusable while busy (spec "State model": focus stays on
         * Save).
         */
        if (pendingOpen.value) {
            const active = typeof document === 'undefined' ? null : document.activeElement;
            const editorRoot = editorElement();
            const save = editorRoot?.querySelector('[data-scheduler-part="save"]');
            if (save && active instanceof HTMLElement && editorRoot?.contains(active)) {
                save.focus();
            }
        }
    }
    function onEditorSubmit(event) {
        event.preventDefault();
        if (pendingOpen.value)
            return;
        void requestSave();
    }
    /*
     * A press on Save or Cancel leaves focus in the field. Losing it on the press
     * would commit the draft, and a note that appears above the buttons moves
     * them out from under the pointer, so the release would miss and the click
     * be lost. The click commits the field instead, by moving focus to Save
     * before the form submits. `detail` is 0 for the click a browser dispatches
     * on Save for `Enter` in a field, which keeps focus where it is.
     */
    function onActionMousedown(event) {
        event.preventDefault();
    }
    function onSaveClick(event) {
        if (event.detail > 0 && event.currentTarget instanceof HTMLElement) {
            event.currentTarget.focus();
        }
    }
    /*
     * Enter in the Date field's text input, with its calendar closed, commits
     * the field and then acts as Save (spec "Typed times"). The picker cancels
     * the form's implicit submission when it commits edited text, so Save runs
     * here then; otherwise the implicit submission saves.
     */
    function onDateKeydown(event, picker) {
        if (event.key !== 'Enter' || picker.open)
            return;
        queueMicrotask(() => {
            if (event.defaultPrevented)
                void requestSave();
        });
    }
    /* Enter in the occurrence group acts as Save. */
    function onOccurrenceKeydown(event) {
        if (event.key !== 'Enter' || event.defaultPrevented)
            return;
        event.preventDefault();
        void requestSave();
    }
    // ---- Development diagnostics ----------------------------------------------------------
    if (process.env.NODE_ENV !== 'production') {
        onMounted(() => {
            if (!attrs['aria-label'] && !attrs['aria-labelledby']) {
                warnOnce('name', () => {
                    logGhostCode('GHOST097');
                });
            }
        });
        watch([layout, () => props.events, () => props.requestReschedule], ([current, events, requestReschedule]) => {
            for (const id of current.problems.duplicateIds) {
                warnOnce(`duplicate:${id}`, () => {
                    logGhostCode('GHOST098', { id });
                });
            }
            for (const id of current.problems.invertedIds) {
                warnOnce(`inverted:${id}`, () => {
                    logGhostCode('GHOST099', { id });
                });
            }
            if (!requestReschedule) {
                for (const event of events) {
                    if (event.editable === true) {
                        warnOnce(`editable:${event.id}`, () => {
                            logGhostCode('GHOST102', { id: event.id });
                        });
                    }
                }
            }
        }, { immediate: true });
        watch(scheduler.unknownResources, ([id]) => {
            if (id === undefined)
                return;
            warnOnce('resource', () => {
                logGhostCode('GHOST285', { id });
            });
        }, { immediate: true });
        watch(() => props.allDayEvents.filter(({ start, end }) => end.compare(start) < 0), (inverted) => {
            for (const { id } of inverted) {
                warnOnce(`all-day:${id}`, () => {
                    logGhostCode('GHOST287', { id });
                });
            }
        }, { immediate: true });
        watch(() => props.resources !== undefined && !props.eventResource, (ignored) => {
            if (!ignored)
                return;
            warnOnce('resources', () => {
                logGhostCode('GHOST286');
            });
        }, { immediate: true });
        watch(() => props.range, (range) => {
            if (!(instantMs(range.end) > instantMs(range.start))) {
                warnOnce(`range:${range.start.toString()}:${range.end.toString()}`, () => {
                    logGhostCode('GHOST100', {
                        start: range.start.toString(),
                        end: range.end.toString(),
                    });
                });
            }
        }, { immediate: true });
        watch(() => props.shadedIntervals.filter(({ start, end }) => !(instantMs(end) > instantMs(start))), (unusable) => {
            for (const { label, start, end } of unusable) {
                const at = { start: start.toString(), end: end.toString() };
                warnOnce(`shaded:${label}:${at.start}:${at.end}`, () => {
                    logGhostCode('GHOST111', { label, ...at });
                });
            }
        }, { immediate: true });
        watch(() => props.timeZone, (timeZone) => {
            if (!isValidTimeZone(timeZone)) {
                warnOnce(`zone:${timeZone}`, () => {
                    logGhostCode('GHOST101', { timeZone });
                });
            }
        }, { immediate: true });
        watch(() => [
            props.parseTime !== undefined,
            props.formatTime !== undefined,
            resolvedLocale.value,
        ], ([hasParse, hasFormat, locale]) => {
            if (hasParse !== hasFormat) {
                warnOnce('pairing', () => {
                    logGhostCode('GHOST103', {
                        supplied: hasParse ? 'parseTime' : 'formatTime',
                        missing: hasParse ? 'formatTime' : 'parseTime',
                    });
                });
            }
            else if (!hasParse && !isEnglishLocale(locale)) {
                warnOnce(`locale:${locale}`, () => {
                    logGhostCode('GHOST104', { locale });
                });
            }
        }, { immediate: true });
    }
    const currentView = computed(() => props.view);
    let __VLS_exposed;
    defineExpose({
        focusEvent: scheduler.focusEvent,
        openReschedule: scheduler.openReschedule,
        scrollToTime: scheduler.scrollToTime,
        announce: scheduler.announce,
    });
    const __VLS_defaults = {
        view: 'timeline',
        resources: undefined,
        eventResource: undefined,
        reassignable: false,
        countsAsOverlap: undefined,
        eventAttrs: undefined,
        requestReschedule: undefined,
        resizable: false,
        selectedEvents: undefined,
        defaultSelectedEvents: undefined,
        selectionMode: 'single',
        selectedInterval: undefined,
        shadedIntervals: () => [],
        allDayEvents: () => [],
        startCreate: undefined,
        snapMinutes: 15,
        now: undefined,
        locale: undefined,
        parseTime: undefined,
        formatTime: undefined,
        headingLevel: 3,
        portalTo: undefined,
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
        __VLS_withDotValue(selectedIntervalText, {});
        __VLS_withDotValue(currentTimeText, {});
        __VLS_withDotValue(shaded, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(currentView, {});
        __VLS_withDotValue(scheduler, {});
        __VLS_withDotValue(allDay, {});
        __VLS_withDotValue(columns, {});
        __VLS_withDotValue(today, {});
        __VLS_withDotValue(isEmpty, {});
        __VLS_withDotValue(layout, {});
        __VLS_withDotValue(draftBand, {});
        __VLS_withDotValue(nowPlace, {});
        __VLS_withDotValue(format, {});
        __VLS_withDotValue(editorOpen, {});
        __VLS_withDotValue(occurrenceOptions, {});
        __VLS_withDotValue(endsAtText, {});
        __VLS_withDotValue(draftOverlapsText, {});
        __VLS_withDotValue(pendingOpen, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...(__VLS_unwrap(rootAttrs, {})),
            'data-part': "root",
            'data-ghost-scheduler': true,
            'data-view': (currentView.value),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(zoneId, {})),
            'data-part': "time-zone",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (__VLS_unwrap(zoneLabel, {}));
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(clockChangeTexts, {})));
        for (const [change] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (change.key),
            });
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (change.text);
            // @ts-ignore
            [rootAttrs, currentView, zoneId, zoneLabel, clockChangeTexts,];
        }
        if (selectedIntervalText.value !== undefined) {
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (selectedIntervalText.value);
        }
        if (currentTimeText.value !== undefined) {
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (currentTimeText.value);
        }
        if (shaded.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                role: "list",
                'aria-label': (text.value.shadedIntervals),
                'data-part': "shaded-list",
                ...{ style: (currentView.value === 'agenda' ? undefined : __VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            const __VLS_1 = __VLS_tryAsConstant((shaded.value));
            for (const [interval, index] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (index),
                });
                (text.value.shadedInterval(interval, format.value, scheduler.value.resourceById(interval.resourceId)));
                // @ts-ignore
                [currentView, selectedIntervalText, selectedIntervalText, currentTimeText, currentTimeText, shaded, shaded, text, text, visuallyHiddenStyle, format, scheduler,];
            }
        }
        if (currentView.value === 'timeline' && allDay.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                role: "list",
                'aria-label': (text.value.allDayEvents),
                'data-part': "all-day-list",
            });
            const __VLS_2 = __VLS_tryAsConstant((allDay.value));
            for (const [{ event }] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (event.id),
                    'data-part': "all-day-event",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "title",
                });
                const __VLS_4 = __VLS_asFunctionalSlot(__VLS_slots.allDayEvent);
                __VLS_4({
                    event: (event),
                });
                (event.title);
                (' ');
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "time",
                });
                (text.value.allDayDates(event, format.value));
                // @ts-ignore
                [currentView, text, text, format, allDay, allDay,];
            }
        }
        if (columns.value.length > 0) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ onScroll: (...[$event]) => {
                        void $event;
                        if (!(columns.value.length > 0))
                            throw 0;
                        return (scrollTogether(__VLS_unwrap(head, {}), __VLS_unwrap(surface, {})));
                        // @ts-ignore
                        [columns, head, surface,];
                    } },
                ref: "head",
                'data-part': "head",
                ...{ style: (__VLS_unwrap(columnsStyle, {})) },
            });
            const __VLS_5 = __VLS_tryAsConstant((columns.value));
            for (const [{ key, heading, day }, column] of __VLS_vFor(__VLS_nonNull(__VLS_5))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    key: (key),
                    'aria-hidden': "true",
                    'data-part': "column-heading",
                    'data-day': (day),
                    'data-today': (__VLS_unwrap(flag, {})(day !== undefined && day === today.value)),
                    ...{ style: ({ '--ghost-scheduler-column': String(column) }) },
                });
                (heading);
                // @ts-ignore
                [columns, columnsStyle, flag, today,];
            }
            if (currentView.value === 'days' && allDay.value.length > 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                    role: "list",
                    'aria-label': (text.value.allDayEvents),
                    'data-part': "all-day-list",
                });
                const __VLS_6 = __VLS_tryAsConstant((allDay.value));
                for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (item.event.id),
                        ...(bannerAttrs(item)),
                        'data-part': "all-day-event",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'data-part': "title",
                    });
                    const __VLS_8 = __VLS_asFunctionalSlot(__VLS_slots.allDayEvent);
                    __VLS_8({
                        event: (item.event),
                    });
                    (item.event.title);
                    (' ');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        'data-part': "time",
                        ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
                    });
                    (text.value.allDayDates(item.event, format.value));
                    // @ts-ignore
                    [currentView, text, text, visuallyHiddenStyle, format, allDay, allDay,];
                }
            }
        }
        if (currentView.value !== 'agenda') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ onScroll: (...[$event]) => {
                        void $event;
                        if (!(currentView.value !== 'agenda'))
                            throw 0;
                        return (scrollTogether(__VLS_unwrap(surface, {}), __VLS_unwrap(head, {})));
                        // @ts-ignore
                        [currentView, head, surface,];
                    } },
                ref: "surface",
                ...(__VLS_unwrap(surfaceAttrs, {})),
                role: "grid",
                'data-part': "timeline",
                tabindex: (isEmpty.value ? 0 : undefined),
                'aria-rowcount': (isEmpty.value ? 2 : layout.value.entries.length + 1),
                'aria-multiselectable': (scheduler.value.selectable.value && props.selectionMode === 'multiple'
                    ? 'true'
                    : undefined),
                ...{ style: ({
                        ...__VLS_unwrap(columnsStyle, {}),
                        '--ghost-scheduler-range-minutes': String(scheduler.value.days.value?.minutes ?? layout.value.rangeMinutes),
                        ...(scheduler.value.drawable.value ? __VLS_unwrap(DRAG_STYLE, {}) : {}),
                    }) },
            });
            (__VLS_unwrap(drawListeners, {}));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                role: "row",
                'aria-rowindex': "1",
                'data-part': "header",
                ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                role: "columnheader",
            });
            (text.value.columnEvent);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                role: "columnheader",
            });
            (text.value.columnTime);
            if (scheduler.value.resources.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    role: "columnheader",
                });
                (text.value.columnResource);
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                role: "columnheader",
            });
            (text.value.columnOverlaps);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'aria-hidden': "true",
                'data-part': "axis",
            });
            const __VLS_9 = __VLS_tryAsConstant((shaded.value));
            for (const [interval, index] of __VLS_vFor(__VLS_nonNull(__VLS_9))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (index),
                });
                const __VLS_10 = __VLS_tryAsConstant((__VLS_unwrap(bandsOf, {})(interval)));
                for (const [band, piece] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        key: (piece),
                        'data-part': "shaded-interval",
                        ...{ style: (band) },
                    });
                    (interval.label);
                    // @ts-ignore
                    [shaded, text, text, text, text, visuallyHiddenStyle, scheduler, scheduler, scheduler, scheduler, columnsStyle, surfaceAttrs, isEmpty, isEmpty, layout, layout, DRAG_STYLE, drawListeners, bandsOf,];
                }
                // @ts-ignore
                [];
            }
            const __VLS_11 = __VLS_tryAsConstant((__VLS_unwrap(missingTimes, {})));
            for (const [band, index] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    key: (index),
                    'data-part': "missing-time",
                    ...{ style: (band) },
                });
                // @ts-ignore
                [missingTimes,];
            }
            const __VLS_12 = __VLS_tryAsConstant((__VLS_unwrap(hours, {})));
            for (const [hour] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    key: (hour.key),
                    'data-part': "hour",
                    'data-repeated': (__VLS_unwrap(flag, {})(hour.repeated)),
                    ...{ style: (hour.style) },
                });
                if (columns.value.length > 0) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                    (hour.label);
                }
                else {
                    (hour.label);
                }
                // @ts-ignore
                [columns, flag, hours,];
            }
            const __VLS_13 = __VLS_tryAsConstant((__VLS_unwrap(dayStarts, {})));
            for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    key: (day.key),
                    'data-part': "day-start",
                    ...{ style: (day.style) },
                });
                (day.label);
                // @ts-ignore
                [dayStarts,];
            }
            const __VLS_14 = __VLS_tryAsConstant((__VLS_unwrap(clockChangeTexts, {})));
            for (const [change] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    key: (change.key),
                    'data-part': "clock-change",
                    'data-direction': (change.direction),
                    ...{ style: (change.style) },
                });
                (change.text);
                // @ts-ignore
                [clockChangeTexts,];
            }
            const __VLS_15 = __VLS_tryAsConstant((__VLS_unwrap(bandsOf, {})(__VLS_unwrap(selected, {}))));
            for (const [band, index] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    key: (index),
                    'data-part': "selected-interval",
                    ...{ style: (band) },
                });
                // @ts-ignore
                [bandsOf, selected,];
            }
            if (draftBand.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "draft-interval",
                    ...{ style: (draftBand.value.style) },
                });
                (draftBand.value.text);
            }
            if (nowPlace.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    'data-part': "now",
                    ...{ style: (position(nowPlace.value)) },
                });
            }
            const __VLS_16 = __VLS_tryAsConstant((__VLS_unwrap(blocks, {})));
            for (const [{ entry, place, later }] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                    key: (entry.id),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onKeydown: (...[$event]) => {
                            void $event;
                            if (!(currentView.value !== 'agenda'))
                                throw 0;
                            return (scheduler.value.onRowKeydown(entry, $event));
                            // @ts-ignore
                            [scheduler, draftBand, draftBand, draftBand, nowPlace, nowPlace, blocks,];
                        } },
                    ...{ onFocus: (...[$event]) => {
                            void $event;
                            if (!(currentView.value !== 'agenda'))
                                throw 0;
                            return (scheduler.value.onRowFocus(entry.id, $event));
                            // @ts-ignore
                            [scheduler,];
                        } },
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(currentView.value !== 'agenda'))
                                throw 0;
                            return (scheduler.value.onRowClick(entry.id, $event));
                            // @ts-ignore
                            [scheduler,];
                        } },
                    ...({ ...consumerAttrs(entry), ...__VLS_unwrap(stateAttrs, {})(entry) }),
                    role: "row",
                    'data-part': "row",
                    tabindex: (scheduler.value.tabTargetId.value === entry.id ? 0 : -1),
                    'aria-rowindex': (entry.index + 2),
                    'aria-selected': (scheduler.value.isSelected(entry.id)),
                    'aria-labelledby': (`${__VLS_unwrap(idFor, {})(entry, 'title')} ${__VLS_unwrap(idFor, {})(entry, 'time')}`),
                    'aria-describedby': (rowDescribedBy(entry)),
                    ...{ style: (place) },
                });
                (dragListeners(entry));
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "event",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    id: (__VLS_unwrap(idFor, {})(entry, 'title')),
                    role: "rowheader",
                    'data-part': "title",
                });
                const __VLS_18 = __VLS_asFunctionalSlot(__VLS_slots.event);
                __VLS_18({
                    ...(scheduler.value.slotProps(entry, currentView.value)),
                });
                (entry.event.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "event-details",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    role: "gridcell",
                    'data-part': "time",
                    'aria-readonly': (scheduler.value.isEditable(entry.event) ? undefined : 'true'),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (__VLS_unwrap(idFor, {})(entry, 'time')),
                });
                (scheduler.value.timeText(entry));
                if (scheduler.value.statusText(entry.id) !== undefined) {
                    (' ');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        id: (__VLS_unwrap(idFor, {})(entry, 'status')),
                        'data-part': "event-status",
                    });
                    (scheduler.value.statusText(entry.id));
                }
                if (scheduler.value.isEditable(entry.event)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!(currentView.value !== 'agenda'))
                                    throw 0;
                                if (!(scheduler.value.isEditable(entry.event)))
                                    throw 0;
                                return (scheduler.value.openReschedule(entry.id));
                                // @ts-ignore
                                [currentView, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, stateAttrs, idFor, idFor, idFor, idFor, idFor,];
                            } },
                        type: "button",
                        tabindex: "-1",
                        ...{ class: "ghost-button" },
                        'data-part': "reschedule-button",
                        'data-tone': "neutral",
                        'data-size': "sm",
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                    (text.value.rescheduleButton);
                    const __VLS_19 = GhostVisuallyHidden || GhostVisuallyHidden;
                    // @ts-ignore
                    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                    // @ts-ignore
                    }));
                    const __VLS_21 = __VLS_20({}, ...__VLS_functionalComponentArgsRest(__VLS_20));
                    var __VLS_22;
                    const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
                    (' ' + text.value.rescheduleButtonContext(entry.event));
                    // @ts-ignore
                    [text, text,];
                }
                if (scheduler.value.selectable.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!(currentView.value !== 'agenda'))
                                    throw 0;
                                if (!(scheduler.value.selectable.value))
                                    throw 0;
                                return (onSelectClick(entry.id));
                                // @ts-ignore
                                [scheduler,];
                            } },
                        type: "button",
                        tabindex: "-1",
                        ...{ class: "ghost-button" },
                        'data-part': "select-button",
                        'data-tone': "neutral",
                        'data-size': "sm",
                        'aria-pressed': (scheduler.value.isSelected(entry.id) ? 'true' : 'false'),
                        'aria-label': (text.value.selectButton(entry.event)),
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                    (text.value.selectButtonLabel);
                }
                if (scheduler.value.resources.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        id: (__VLS_unwrap(idFor, {})(entry, 'resource')),
                        role: "gridcell",
                        'data-part': "resource",
                        ...{ style: (__VLS_unwrap(resourceStyle, {})) },
                    });
                    (scheduler.value.shownResource(entry)?.title);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    id: (__VLS_unwrap(idFor, {})(entry, 'overlaps')),
                    role: "gridcell",
                    'data-part': "overlaps",
                });
                (overlapsText(entry));
                if (later.length === 0 && scheduler.value.hasEndEdge(entry)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                        'aria-hidden': "true",
                        'data-part': "end-edge",
                    });
                }
                const __VLS_25 = __VLS_tryAsConstant((later));
                for (const [piece, index] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!(currentView.value !== 'agenda'))
                                    throw 0;
                                return (scheduler.value.onRowClick(entry.id, $event));
                                // @ts-ignore
                                [text, text, scheduler, scheduler, scheduler, scheduler, scheduler, idFor, idFor, resourceStyle,];
                            } },
                        key: (piece.column),
                        ...({ ...consumerAttrs(entry), ...__VLS_unwrap(stateAttrs, {})(entry) }),
                        'aria-hidden': "true",
                        'data-part': "continuation",
                        ...{ style: (piece.style) },
                    });
                    (dragListeners(entry));
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'data-part': "event",
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        'data-part': "title",
                    });
                    (entry.event.title);
                    if (index === later.length - 1 && scheduler.value.hasEndEdge(entry)) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
                            'data-part': "end-edge",
                        });
                    }
                    // @ts-ignore
                    [scheduler, stateAttrs,];
                }
                // @ts-ignore
                [];
            }
            if (isEmpty.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    role: "row",
                    'aria-rowindex': "2",
                    'data-part': "row",
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    id: (__VLS_unwrap(emptyId, {})),
                    role: "gridcell",
                    'data-part': "empty",
                });
                const __VLS_27 = __VLS_asFunctionalSlot(__VLS_slots.empty);
                __VLS_27({});
            }
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ref: "surface",
                ...(__VLS_unwrap(surfaceAttrs, {})),
                role: "region",
                tabindex: "0",
                'data-part': "agenda",
            });
            if (layout.value.validRange) {
                const __VLS_28 = __VLS_tryAsConstant((layout.value.days));
                for (const [day] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                        key: (day.key),
                        tabindex: "-1",
                        'aria-labelledby': (__VLS_unwrap(dayHeadingId, {})(day.key)),
                        'data-part': "day",
                        'data-day': (day.key),
                    });
                    const __VLS_29 = (__VLS_unwrap(headingTag, {}));
                    // @ts-ignore
                    const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                        // @ts-ignore
                        id: (__VLS_unwrap(dayHeadingId, {})(day.key)), dataPart: "day-heading",
                    }));
                    const __VLS_31 = __VLS_30({
                        id: (__VLS_unwrap(dayHeadingId, {})(day.key)),
                        dataPart: "day-heading",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_30));
                    var __VLS_32;
                    const { default: __VLS_34 } = __VLS_nonNull(__VLS_32.slots);
                    (format.value.calendarDate(day.date));
                    // @ts-ignore
                    [format, surfaceAttrs, isEmpty, layout, layout, emptyId, dayHeadingId, dayHeadingId, headingTag,];
                    if (day.entries.length + __VLS_unwrap(allDayOn, {})(day).length > 0) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                            'data-part': "day-events",
                        });
                        const __VLS_35 = __VLS_tryAsConstant((__VLS_unwrap(allDayOn, {})(day)));
                        for (const [{ event }] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                                key: (event.id),
                                'data-part': "all-day-event",
                            });
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                'data-part': "title",
                            });
                            const __VLS_37 = __VLS_asFunctionalSlot(__VLS_slots.allDayEvent);
                            __VLS_37({
                                event: (event),
                            });
                            (event.title);
                            (' ');
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                                'data-part': "time",
                            });
                            (text.value.allDayDates(event, format.value));
                            // @ts-ignore
                            [text, format, allDayOn, allDayOn,];
                        }
                        const __VLS_38 = __VLS_tryAsConstant((day.entries));
                        for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_38))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                                key: (entry.id),
                                ...(consumerAttrs(entry)),
                                tabindex: "-1",
                                'data-part': "item",
                                'data-event-id': (entry.id),
                                'data-editable': (__VLS_unwrap(flag, {})(scheduler.value.isEditable(entry.event))),
                                'data-selected': (__VLS_unwrap(flag, {})(scheduler.value.isSelected(entry.id))),
                                'data-pending': (__VLS_unwrap(flag, {})(scheduler.value.outstanding.value.has(entry.id))),
                                'data-reschedule-error': (__VLS_unwrap(flag, {})(scheduler.value.lateErrors.value.has(entry.id))),
                                'data-overlapping': (__VLS_unwrap(flag, {})(entry.overlaps.length > 0)),
                                'data-clipped-start': (__VLS_unwrap(flag, {})(entry.clippedStart)),
                                'data-clipped-end': (__VLS_unwrap(flag, {})(entry.clippedEnd)),
                            });
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "title",
                            });
                            const __VLS_40 = __VLS_asFunctionalSlot(__VLS_slots.event);
                            __VLS_40({
                                ...(scheduler.value.slotProps(entry, 'agenda')),
                            });
                            (entry.event.title);
                            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                'data-part': "time",
                            });
                            (scheduler.value.timeText(entry, day.date));
                            if (scheduler.value.resources.value) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                    'data-part': "resource",
                                });
                                (scheduler.value.shownResource(entry)?.title);
                            }
                            if (entry.overlaps.length > 0) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                    'data-part': "overlaps",
                                });
                                (overlapsText(entry));
                            }
                            if (scheduler.value.statusText(entry.id) !== undefined) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                                    id: (__VLS_unwrap(idFor, {})(entry, 'status')),
                                    'data-part': "event-status",
                                });
                                (scheduler.value.statusText(entry.id));
                            }
                            if (scheduler.value.isEditable(entry.event)) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                                    ...{ onClick: (...[$event]) => {
                                            void $event;
                                            if (!!(currentView.value !== 'agenda'))
                                                throw 0;
                                            if (!(layout.value.validRange))
                                                throw 0;
                                            if (!(day.entries.length + __VLS_unwrap(allDayOn, {})(day).length > 0))
                                                throw 0;
                                            if (!(scheduler.value.isEditable(entry.event)))
                                                throw 0;
                                            return (scheduler.value.openReschedule(entry.id));
                                            // @ts-ignore
                                            [scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, scheduler, flag, flag, flag, flag, flag, flag, flag, idFor,];
                                        } },
                                    type: "button",
                                    ...{ class: "ghost-button" },
                                    'data-part': "reschedule-button",
                                    'data-tone': "neutral",
                                    'data-size': "sm",
                                    'aria-describedby': (scheduler.value.statusText(entry.id) !== undefined
                                        ? __VLS_unwrap(idFor, {})(entry, 'status')
                                        : undefined),
                                });
                                /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                                (text.value.rescheduleButton);
                                const __VLS_41 = GhostVisuallyHidden || GhostVisuallyHidden;
                                // @ts-ignore
                                const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new __VLS_41({
                                // @ts-ignore
                                }));
                                const __VLS_43 = __VLS_42({}, ...__VLS_functionalComponentArgsRest(__VLS_42));
                                var __VLS_44;
                                const { default: __VLS_46 } = __VLS_nonNull(__VLS_44.slots);
                                (' ' + text.value.rescheduleButtonContext(entry.event));
                                // @ts-ignore
                                [text, text, scheduler, idFor,];
                            }
                            if (scheduler.value.selectable.value) {
                                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                                    ...{ onClick: (...[$event]) => {
                                            void $event;
                                            if (!!(currentView.value !== 'agenda'))
                                                throw 0;
                                            if (!(layout.value.validRange))
                                                throw 0;
                                            if (!(day.entries.length + __VLS_unwrap(allDayOn, {})(day).length > 0))
                                                throw 0;
                                            if (!(scheduler.value.selectable.value))
                                                throw 0;
                                            return (onSelectClick(entry.id));
                                            // @ts-ignore
                                            [scheduler,];
                                        } },
                                    type: "button",
                                    ...{ class: "ghost-button" },
                                    'data-part': "select-button",
                                    'data-tone': "neutral",
                                    'data-size': "sm",
                                    'aria-pressed': (scheduler.value.isSelected(entry.id) ? 'true' : 'false'),
                                    'aria-label': (text.value.selectButton(entry.event)),
                                });
                                /** @type {__VLS_StyleScopedClasses['ghost-button']} */ ;
                                (text.value.selectButtonLabel);
                            }
                            // @ts-ignore
                            [text, text, scheduler,];
                        }
                    }
                    else {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                            'data-part': "empty-day",
                        });
                        const __VLS_48 = __VLS_asFunctionalSlot(__VLS_slots.emptyDay);
                        __VLS_48({
                            date: (day.date),
                        });
                        (text.value.emptyDay);
                    }
                    // @ts-ignore
                    [text,];
                }
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "empty",
                });
                const __VLS_50 = __VLS_asFunctionalSlot(__VLS_slots.empty);
                __VLS_50({});
            }
        }
        const __VLS_51 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_52 = __VLS_asFunctionalComponent1(__VLS_51, new __VLS_51({
            // @ts-ignore
            role: "status", 'aria-live': "polite", dataPart: "status",
        }));
        const __VLS_53 = __VLS_52({
            role: "status",
            'aria-live': "polite",
            dataPart: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_52));
        var __VLS_54;
        const { default: __VLS_56 } = __VLS_nonNull(__VLS_54.slots);
        (scheduler.value.rootStatus.value);
        // @ts-ignore
        [scheduler,];
        const __VLS_57 = GhostDialog || GhostDialog;
        // @ts-ignore
        const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (editorOpen.value),
        }));
        const __VLS_59 = __VLS_58({
            ...{ 'onUpdate:open': {} },
            open: (editorOpen.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_58));
        let __VLS_62;
        const __VLS_63 = {
            /** @type {typeof __VLS_62.'update:open'} */
            'onUpdate:open': (onEditorOpenChange),
        };
        void __VLS_63;
        var __VLS_60;
        var __VLS_61;
        const { default: __VLS_64 } = __VLS_nonNull(__VLS_60.slots);
        if (editorOpen.value) {
            const __VLS_65 = GhostDialogOverlay;
            // @ts-ignore
            const __VLS_66 = __VLS_asFunctionalComponent1(__VLS_65, new __VLS_65({
                // @ts-ignore
                portalTo: (__VLS_ctx.portalTo),
            }));
            const __VLS_67 = __VLS_66({
                portalTo: (__VLS_ctx.portalTo),
            }, ...__VLS_functionalComponentArgsRest(__VLS_66));
        }
        if (scheduler.value.editor.value && scheduler.value.editorRecord.value) {
            const __VLS_70 = GhostDialogContent || GhostDialogContent;
            // @ts-ignore
            const __VLS_71 = __VLS_asFunctionalComponent1(__VLS_70, new __VLS_70({
                // @ts-ignore
                portalTo: (__VLS_ctx.portalTo), dataSchedulerEditor: (__VLS_unwrap(editorKey, {})), dataSchedulerPart: "editor", 'aria-describedby': (`${__VLS_unwrap(editorCurrentId, {})} ${__VLS_unwrap(editorZoneId, {})}`), initialFocus: (initialFocus), returnFocus: (scheduler.value.editorReturnElement),
            }));
            const __VLS_72 = __VLS_71({
                portalTo: (__VLS_ctx.portalTo),
                dataSchedulerEditor: (__VLS_unwrap(editorKey, {})),
                dataSchedulerPart: "editor",
                'aria-describedby': (`${__VLS_unwrap(editorCurrentId, {})} ${__VLS_unwrap(editorZoneId, {})}`),
                initialFocus: (initialFocus),
                returnFocus: (scheduler.value.editorReturnElement),
            }, ...__VLS_functionalComponentArgsRest(__VLS_71));
            var __VLS_73;
            const { default: __VLS_75 } = __VLS_nonNull(__VLS_73.slots);
            const __VLS_76 = GhostDialogTitle || GhostDialogTitle;
            // @ts-ignore
            const __VLS_77 = __VLS_asFunctionalComponent1(__VLS_76, new __VLS_76({
            // @ts-ignore
            }));
            const __VLS_78 = __VLS_77({}, ...__VLS_functionalComponentArgsRest(__VLS_77));
            var __VLS_79;
            const { default: __VLS_81 } = __VLS_nonNull(__VLS_79.slots);
            (text.value.editorTitle(scheduler.value.editorRecord.value));
            // @ts-ignore
            [text, scheduler, scheduler, scheduler, scheduler, editorOpen, editorOpen, portalTo, portalTo, editorKey, editorCurrentId, editorZoneId,];
            const __VLS_82 = GhostDialogDescription || GhostDialogDescription;
            // @ts-ignore
            const __VLS_83 = __VLS_asFunctionalComponent1(__VLS_82, new __VLS_82({
            // @ts-ignore
            }));
            const __VLS_84 = __VLS_83({}, ...__VLS_functionalComponentArgsRest(__VLS_83));
            var __VLS_85;
            const { default: __VLS_87 } = __VLS_nonNull(__VLS_85.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (__VLS_unwrap(editorCurrentId, {})),
            });
            (text.value.editorCurrent(scheduler.value.editorRecord.value, format.value));
            (' ');
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (__VLS_unwrap(editorZoneId, {})),
            });
            (__VLS_unwrap(zoneLabel, {}));
            // @ts-ignore
            [zoneLabel, text, format, scheduler, editorCurrentId, editorZoneId,];
            __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
                ...{ onSubmit: (onEditorSubmit) },
                novalidate: true,
            });
            const __VLS_88 = GhostField || GhostField;
            // @ts-ignore
            const __VLS_89 = __VLS_asFunctionalComponent1(__VLS_88, new __VLS_88({
                // @ts-ignore
                invalid: (scheduler.value.editor.value.errors.date !== undefined ? true : undefined), disabled: (pendingOpen.value), dataSchedulerPart: "date-field",
            }));
            const __VLS_90 = __VLS_89({
                invalid: (scheduler.value.editor.value.errors.date !== undefined
                    ? true
                    : undefined),
                disabled: (pendingOpen.value),
                dataSchedulerPart: "date-field",
            }, ...__VLS_functionalComponentArgsRest(__VLS_89));
            var __VLS_91;
            const { default: __VLS_93 } = __VLS_nonNull(__VLS_91.slots);
            const __VLS_94 = GhostFieldLabel || GhostFieldLabel;
            // @ts-ignore
            const __VLS_95 = __VLS_asFunctionalComponent1(__VLS_94, new __VLS_94({
            // @ts-ignore
            }));
            const __VLS_96 = __VLS_95({}, ...__VLS_functionalComponentArgsRest(__VLS_95));
            var __VLS_97;
            const { default: __VLS_99 } = __VLS_nonNull(__VLS_97.slots);
            (text.value.fieldDate);
            // @ts-ignore
            [text, scheduler, pendingOpen,];
            const __VLS_100 = GhostDatePicker || GhostDatePicker;
            // @ts-ignore
            const __VLS_101 = __VLS_asFunctionalComponent1(__VLS_100, new __VLS_100({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, key: (__VLS_unwrap(pickerKey, {})), modelValue: (scheduler.value.editor.value.date), locale: (__VLS_unwrap(resolvedLocale, {})), formatHint: (text.value.dateFormatHint), validationMessage: (pickerMessage), disabled: (pendingOpen.value),
            }));
            const __VLS_102 = __VLS_101({
                ...{ 'onUpdate:modelValue': {} },
                key: (__VLS_unwrap(pickerKey, {})),
                modelValue: (scheduler.value.editor.value.date),
                locale: (__VLS_unwrap(resolvedLocale, {})),
                formatHint: (text.value.dateFormatHint),
                validationMessage: (pickerMessage),
                disabled: (pendingOpen.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_101));
            let __VLS_105;
            const __VLS_106 = {
                /** @type {typeof __VLS_105.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                        throw 0;
                    return (scheduler.value.setDraftDate($event));
                    // @ts-ignore
                    [text, scheduler, scheduler, pendingOpen, pickerKey, resolvedLocale,];
                },
            };
            void __VLS_106;
            var __VLS_103;
            var __VLS_104;
            const { default: __VLS_107 } = __VLS_nonNull(__VLS_103.slots);
            {
                const { default: __VLS_108 } = __VLS_nonNull(__VLS_103.slots);
                const [picker] = __VLS_vSlot(__VLS_nonNull(__VLS_108));
                const __VLS_109 = GhostFieldControl || GhostFieldControl;
                // @ts-ignore
                const __VLS_110 = __VLS_asFunctionalComponent1(__VLS_109, new __VLS_109({
                // @ts-ignore
                }));
                const __VLS_111 = __VLS_110({}, ...__VLS_functionalComponentArgsRest(__VLS_110));
                var __VLS_112;
                {
                    const { default: __VLS_114 } = __VLS_nonNull(__VLS_112.slots);
                    const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_114));
                    const __VLS_115 = GhostDatePickerInput;
                    // @ts-ignore
                    const __VLS_116 = __VLS_asFunctionalComponent1(__VLS_115, new __VLS_115({
                        // @ts-ignore
                        ...{ 'onKeydown': {} }, ...(field), dataSchedulerDateState: (dateState(picker)), dataSchedulerDateOpen: (picker.open ? '' : undefined),
                    }));
                    const __VLS_117 = __VLS_116({
                        ...{ 'onKeydown': {} },
                        ...(field),
                        dataSchedulerDateState: (dateState(picker)),
                        dataSchedulerDateOpen: (picker.open ? '' : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_116));
                    let __VLS_120;
                    const __VLS_121 = {
                        /** @type {typeof __VLS_120.keydown} */
                        onKeydown: (...[$event]) => {
                            void $event;
                            if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                                throw 0;
                            return (onDateKeydown($event, picker));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_121;
                    var __VLS_118;
                    var __VLS_119;
                    // @ts-ignore
                    [];
                }
                const __VLS_122 = GhostDatePickerTrigger;
                // @ts-ignore
                const __VLS_123 = __VLS_asFunctionalComponent1(__VLS_122, new __VLS_122({
                    // @ts-ignore
                    'aria-label': (text.value.datePickerTrigger),
                }));
                const __VLS_124 = __VLS_123({
                    'aria-label': (text.value.datePickerTrigger),
                }, ...__VLS_functionalComponentArgsRest(__VLS_123));
                const __VLS_127 = GhostDatePickerContent || GhostDatePickerContent;
                // @ts-ignore
                const __VLS_128 = __VLS_asFunctionalComponent1(__VLS_127, new __VLS_127({
                    // @ts-ignore
                    'aria-label': (text.value.datePickerDialog), closeLabel: (text.value.datePickerClose), portalTo: (__VLS_ctx.portalTo),
                }));
                const __VLS_129 = __VLS_128({
                    'aria-label': (text.value.datePickerDialog),
                    closeLabel: (text.value.datePickerClose),
                    portalTo: (__VLS_ctx.portalTo),
                }, ...__VLS_functionalComponentArgsRest(__VLS_128));
                var __VLS_130;
                const { default: __VLS_132 } = __VLS_nonNull(__VLS_130.slots);
                const __VLS_133 = GhostDatePickerCalendar || GhostDatePickerCalendar;
                // @ts-ignore
                const __VLS_134 = __VLS_asFunctionalComponent1(__VLS_133, new __VLS_133({
                // @ts-ignore
                }));
                const __VLS_135 = __VLS_134({}, ...__VLS_functionalComponentArgsRest(__VLS_134));
                var __VLS_136;
                const { default: __VLS_138 } = __VLS_nonNull(__VLS_136.slots);
                const __VLS_139 = GhostCalendarHeader || GhostCalendarHeader;
                // @ts-ignore
                const __VLS_140 = __VLS_asFunctionalComponent1(__VLS_139, new __VLS_139({
                    // @ts-ignore
                    'aria-label': (text.value.calendarNavigation),
                }));
                const __VLS_141 = __VLS_140({
                    'aria-label': (text.value.calendarNavigation),
                }, ...__VLS_functionalComponentArgsRest(__VLS_140));
                var __VLS_142;
                const { default: __VLS_144 } = __VLS_nonNull(__VLS_142.slots);
                const __VLS_145 = GhostCalendarPrevButton || GhostCalendarPrevButton;
                // @ts-ignore
                const __VLS_146 = __VLS_asFunctionalComponent1(__VLS_145, new __VLS_145({
                    // @ts-ignore
                    'aria-label': (text.value.calendarPrevious),
                }));
                const __VLS_147 = __VLS_146({
                    'aria-label': (text.value.calendarPrevious),
                }, ...__VLS_functionalComponentArgsRest(__VLS_146));
                var __VLS_148;
                const { default: __VLS_150 } = __VLS_nonNull(__VLS_148.slots);
                (text.value.calendarPrevious);
                // @ts-ignore
                [text, text, text, text, text, text, portalTo,];
                const __VLS_151 = GhostCalendarHeading;
                // @ts-ignore
                const __VLS_152 = __VLS_asFunctionalComponent1(__VLS_151, new __VLS_151({
                // @ts-ignore
                }));
                const __VLS_153 = __VLS_152({}, ...__VLS_functionalComponentArgsRest(__VLS_152));
                const __VLS_156 = GhostCalendarNextButton || GhostCalendarNextButton;
                // @ts-ignore
                const __VLS_157 = __VLS_asFunctionalComponent1(__VLS_156, new __VLS_156({
                    // @ts-ignore
                    'aria-label': (text.value.calendarNext),
                }));
                const __VLS_158 = __VLS_157({
                    'aria-label': (text.value.calendarNext),
                }, ...__VLS_functionalComponentArgsRest(__VLS_157));
                var __VLS_159;
                const { default: __VLS_161 } = __VLS_nonNull(__VLS_159.slots);
                (text.value.calendarNext);
                // @ts-ignore
                [text, text,];
                // @ts-ignore
                [];
                const __VLS_162 = GhostCalendarGrid;
                // @ts-ignore
                const __VLS_163 = __VLS_asFunctionalComponent1(__VLS_162, new __VLS_162({
                // @ts-ignore
                }));
                const __VLS_164 = __VLS_163({}, ...__VLS_functionalComponentArgsRest(__VLS_163));
                // @ts-ignore
                [];
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            const __VLS_167 = GhostFieldError || GhostFieldError;
            // @ts-ignore
            const __VLS_168 = __VLS_asFunctionalComponent1(__VLS_167, new __VLS_167({
            // @ts-ignore
            }));
            const __VLS_169 = __VLS_168({}, ...__VLS_functionalComponentArgsRest(__VLS_168));
            var __VLS_170;
            {
                const { default: __VLS_172 } = __VLS_nonNull(__VLS_170.slots);
                const [{ message }] = __VLS_vSlot(__VLS_nonNull(__VLS_172));
                (scheduler.value.editor.value.errors.date ?? message);
                // @ts-ignore
                [scheduler,];
            }
            // @ts-ignore
            [];
            const __VLS_173 = GhostField || GhostField;
            // @ts-ignore
            const __VLS_174 = __VLS_asFunctionalComponent1(__VLS_173, new __VLS_173({
                // @ts-ignore
                invalid: (scheduler.value.editor.value.errors.time !== undefined ? true : undefined), disabled: (pendingOpen.value), dataSchedulerPart: "time-field",
            }));
            const __VLS_175 = __VLS_174({
                invalid: (scheduler.value.editor.value.errors.time !== undefined
                    ? true
                    : undefined),
                disabled: (pendingOpen.value),
                dataSchedulerPart: "time-field",
            }, ...__VLS_functionalComponentArgsRest(__VLS_174));
            var __VLS_176;
            const { default: __VLS_178 } = __VLS_nonNull(__VLS_176.slots);
            const __VLS_179 = GhostFieldLabel || GhostFieldLabel;
            // @ts-ignore
            const __VLS_180 = __VLS_asFunctionalComponent1(__VLS_179, new __VLS_179({
            // @ts-ignore
            }));
            const __VLS_181 = __VLS_180({}, ...__VLS_functionalComponentArgsRest(__VLS_180));
            var __VLS_182;
            const { default: __VLS_184 } = __VLS_nonNull(__VLS_182.slots);
            (text.value.fieldTime);
            // @ts-ignore
            [text, scheduler, pendingOpen,];
            const __VLS_185 = GhostFieldDescription || GhostFieldDescription;
            // @ts-ignore
            const __VLS_186 = __VLS_asFunctionalComponent1(__VLS_185, new __VLS_185({
            // @ts-ignore
            }));
            const __VLS_187 = __VLS_186({}, ...__VLS_functionalComponentArgsRest(__VLS_186));
            var __VLS_188;
            const { default: __VLS_190 } = __VLS_nonNull(__VLS_188.slots);
            (text.value.timeHint);
            // @ts-ignore
            [text,];
            const __VLS_191 = GhostFieldControl || GhostFieldControl;
            // @ts-ignore
            const __VLS_192 = __VLS_asFunctionalComponent1(__VLS_191, new __VLS_191({
            // @ts-ignore
            }));
            const __VLS_193 = __VLS_192({}, ...__VLS_functionalComponentArgsRest(__VLS_192));
            var __VLS_194;
            {
                const { default: __VLS_196 } = __VLS_nonNull(__VLS_194.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_196));
                const __VLS_197 = GhostInput;
                // @ts-ignore
                const __VLS_198 = __VLS_asFunctionalComponent1(__VLS_197, new __VLS_197({
                    // @ts-ignore
                    ...{ 'onUpdate:modelValue': {} }, ...{ 'onBlur': {} }, ...(field), type: "text", inputmode: "text", autocomplete: "off", modelValue: (scheduler.value.editor.value.timeText),
                }));
                const __VLS_199 = __VLS_198({
                    ...{ 'onUpdate:modelValue': {} },
                    ...{ 'onBlur': {} },
                    ...(field),
                    type: "text",
                    inputmode: "text",
                    autocomplete: "off",
                    modelValue: (scheduler.value.editor.value.timeText),
                }, ...__VLS_functionalComponentArgsRest(__VLS_198));
                let __VLS_202;
                const __VLS_203 = {
                    /** @type {typeof __VLS_202.'update:modelValue'} */
                    'onUpdate:modelValue': (...[$event]) => {
                        void $event;
                        if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                            throw 0;
                        return (scheduler.value.setDraftTimeText(String($event ?? '')));
                        // @ts-ignore
                        [scheduler, scheduler,];
                    },
                };
                void __VLS_203;
                const __VLS_204 = {
                    /** @type {typeof __VLS_202.blur} */
                    onBlur: (...[$event]) => {
                        void $event;
                        if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                            throw 0;
                        return (scheduler.value.onTimeBlur());
                        // @ts-ignore
                        [scheduler,];
                    },
                };
                void __VLS_204;
                var __VLS_200;
                var __VLS_201;
                // @ts-ignore
                [];
            }
            const __VLS_205 = GhostFieldError || GhostFieldError;
            // @ts-ignore
            const __VLS_206 = __VLS_asFunctionalComponent1(__VLS_205, new __VLS_205({
            // @ts-ignore
            }));
            const __VLS_207 = __VLS_206({}, ...__VLS_functionalComponentArgsRest(__VLS_206));
            var __VLS_208;
            const { default: __VLS_210 } = __VLS_nonNull(__VLS_208.slots);
            (scheduler.value.editor.value.errors.time);
            // @ts-ignore
            [scheduler,];
            // @ts-ignore
            [];
            if (occurrenceOptions.value.length > 0) {
                const __VLS_211 = GhostField || GhostField;
                // @ts-ignore
                const __VLS_212 = __VLS_asFunctionalComponent1(__VLS_211, new __VLS_211({
                    // @ts-ignore
                    invalid: (scheduler.value.editor.value.errors.occurrence !== undefined ? true : undefined), disabled: (pendingOpen.value), dataSchedulerPart: "occurrence-field",
                }));
                const __VLS_213 = __VLS_212({
                    invalid: (scheduler.value.editor.value.errors.occurrence !== undefined
                        ? true
                        : undefined),
                    disabled: (pendingOpen.value),
                    dataSchedulerPart: "occurrence-field",
                }, ...__VLS_functionalComponentArgsRest(__VLS_212));
                var __VLS_214;
                const { default: __VLS_216 } = __VLS_nonNull(__VLS_214.slots);
                const __VLS_217 = GhostFieldLabel || GhostFieldLabel;
                // @ts-ignore
                const __VLS_218 = __VLS_asFunctionalComponent1(__VLS_217, new __VLS_217({
                    // @ts-ignore
                    id: (__VLS_unwrap(occurrenceLabelId, {})),
                }));
                const __VLS_219 = __VLS_218({
                    id: (__VLS_unwrap(occurrenceLabelId, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_218));
                var __VLS_220;
                const { default: __VLS_222 } = __VLS_nonNull(__VLS_220.slots);
                (__VLS_unwrap(occurrenceLabel, {}));
                // @ts-ignore
                [scheduler, pendingOpen, occurrenceOptions, occurrenceLabelId, occurrenceLabel,];
                const __VLS_223 = GhostFieldControl || GhostFieldControl;
                // @ts-ignore
                const __VLS_224 = __VLS_asFunctionalComponent1(__VLS_223, new __VLS_223({
                // @ts-ignore
                }));
                const __VLS_225 = __VLS_224({}, ...__VLS_functionalComponentArgsRest(__VLS_224));
                var __VLS_226;
                {
                    const { default: __VLS_228 } = __VLS_nonNull(__VLS_226.slots);
                    const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_228));
                    const __VLS_229 = GhostRadioGroup || GhostRadioGroup;
                    // @ts-ignore
                    const __VLS_230 = __VLS_asFunctionalComponent1(__VLS_229, new __VLS_229({
                        // @ts-ignore
                        ...{ 'onUpdate:modelValue': {} }, ...{ 'onKeydown': {} }, ...(field), 'aria-labelledby': (__VLS_unwrap(occurrenceLabelId, {})), modelValue: (scheduler.value.editor.value.occurrence ?? ''),
                    }));
                    const __VLS_231 = __VLS_230({
                        ...{ 'onUpdate:modelValue': {} },
                        ...{ 'onKeydown': {} },
                        ...(field),
                        'aria-labelledby': (__VLS_unwrap(occurrenceLabelId, {})),
                        modelValue: (scheduler.value.editor.value.occurrence ?? ''),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_230));
                    let __VLS_234;
                    const __VLS_235 = {
                        /** @type {typeof __VLS_234.'update:modelValue'} */
                        'onUpdate:modelValue': (...[$event]) => {
                            void $event;
                            if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                                throw 0;
                            if (!(occurrenceOptions.value.length > 0))
                                throw 0;
                            return (scheduler.value.setOccurrence($event));
                            // @ts-ignore
                            [scheduler, scheduler, occurrenceLabelId,];
                        },
                    };
                    void __VLS_235;
                    const __VLS_236 = {
                        /** @type {typeof __VLS_234.keydown} */
                        onKeydown: (onOccurrenceKeydown),
                    };
                    void __VLS_236;
                    var __VLS_232;
                    var __VLS_233;
                    const { default: __VLS_237 } = __VLS_nonNull(__VLS_232.slots);
                    const __VLS_238 = __VLS_tryAsConstant((occurrenceOptions.value));
                    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_238))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                            key: (option.value),
                            'data-part': "occurrence-option",
                        });
                        const __VLS_239 = GhostRadioGroupItem;
                        // @ts-ignore
                        const __VLS_240 = __VLS_asFunctionalComponent1(__VLS_239, new __VLS_239({
                            // @ts-ignore
                            value: (option.value),
                        }));
                        const __VLS_241 = __VLS_240({
                            value: (option.value),
                        }, ...__VLS_functionalComponentArgsRest(__VLS_240));
                        (option.label);
                        // @ts-ignore
                        [occurrenceOptions,];
                    }
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
                const __VLS_244 = GhostFieldError || GhostFieldError;
                // @ts-ignore
                const __VLS_245 = __VLS_asFunctionalComponent1(__VLS_244, new __VLS_244({
                // @ts-ignore
                }));
                const __VLS_246 = __VLS_245({}, ...__VLS_functionalComponentArgsRest(__VLS_245));
                var __VLS_247;
                const { default: __VLS_249 } = __VLS_nonNull(__VLS_247.slots);
                (scheduler.value.editor.value.errors.occurrence);
                // @ts-ignore
                [scheduler,];
                // @ts-ignore
                [];
            }
            if (scheduler.value.editorResizable.value) {
                const __VLS_250 = GhostField || GhostField;
                // @ts-ignore
                const __VLS_251 = __VLS_asFunctionalComponent1(__VLS_250, new __VLS_250({
                    // @ts-ignore
                    invalid: (scheduler.value.editor.value.errors.duration !== undefined ? true : undefined), disabled: (pendingOpen.value), dataSchedulerPart: "duration-field",
                }));
                const __VLS_252 = __VLS_251({
                    invalid: (scheduler.value.editor.value.errors.duration !== undefined
                        ? true
                        : undefined),
                    disabled: (pendingOpen.value),
                    dataSchedulerPart: "duration-field",
                }, ...__VLS_functionalComponentArgsRest(__VLS_251));
                var __VLS_253;
                const { default: __VLS_255 } = __VLS_nonNull(__VLS_253.slots);
                const __VLS_256 = GhostFieldLabel || GhostFieldLabel;
                // @ts-ignore
                const __VLS_257 = __VLS_asFunctionalComponent1(__VLS_256, new __VLS_256({
                // @ts-ignore
                }));
                const __VLS_258 = __VLS_257({}, ...__VLS_functionalComponentArgsRest(__VLS_257));
                var __VLS_259;
                const { default: __VLS_261 } = __VLS_nonNull(__VLS_259.slots);
                (text.value.fieldDuration);
                // @ts-ignore
                [text, scheduler, scheduler, pendingOpen,];
                const __VLS_262 = GhostFieldControl || GhostFieldControl;
                // @ts-ignore
                const __VLS_263 = __VLS_asFunctionalComponent1(__VLS_262, new __VLS_262({
                // @ts-ignore
                }));
                const __VLS_264 = __VLS_263({}, ...__VLS_functionalComponentArgsRest(__VLS_263));
                var __VLS_265;
                {
                    const { default: __VLS_267 } = __VLS_nonNull(__VLS_265.slots);
                    const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_267));
                    const __VLS_268 = GhostInput;
                    // @ts-ignore
                    const __VLS_269 = __VLS_asFunctionalComponent1(__VLS_268, new __VLS_268({
                        // @ts-ignore
                        ...{ 'onUpdate:modelValue': {} }, ...{ 'onBlur': {} }, ...(field), type: "text", inputmode: "numeric", autocomplete: "off", modelValue: (scheduler.value.editor.value.durationText),
                    }));
                    const __VLS_270 = __VLS_269({
                        ...{ 'onUpdate:modelValue': {} },
                        ...{ 'onBlur': {} },
                        ...(field),
                        type: "text",
                        inputmode: "numeric",
                        autocomplete: "off",
                        modelValue: (scheduler.value.editor.value.durationText),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_269));
                    let __VLS_273;
                    const __VLS_274 = {
                        /** @type {typeof __VLS_273.'update:modelValue'} */
                        'onUpdate:modelValue': (...[$event]) => {
                            void $event;
                            if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                                throw 0;
                            if (!(scheduler.value.editorResizable.value))
                                throw 0;
                            return (scheduler.value.setDraftDurationText(String($event ?? '')));
                            // @ts-ignore
                            [scheduler, scheduler,];
                        },
                    };
                    void __VLS_274;
                    const __VLS_275 = {
                        /** @type {typeof __VLS_273.blur} */
                        onBlur: (...[$event]) => {
                            void $event;
                            if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                                throw 0;
                            if (!(scheduler.value.editorResizable.value))
                                throw 0;
                            return (scheduler.value.onDurationBlur());
                            // @ts-ignore
                            [scheduler,];
                        },
                    };
                    void __VLS_275;
                    var __VLS_271;
                    var __VLS_272;
                    // @ts-ignore
                    [];
                }
                const __VLS_276 = GhostFieldError || GhostFieldError;
                // @ts-ignore
                const __VLS_277 = __VLS_asFunctionalComponent1(__VLS_276, new __VLS_276({
                // @ts-ignore
                }));
                const __VLS_278 = __VLS_277({}, ...__VLS_functionalComponentArgsRest(__VLS_277));
                var __VLS_279;
                const { default: __VLS_281 } = __VLS_nonNull(__VLS_279.slots);
                (scheduler.value.editor.value.errors.duration);
                // @ts-ignore
                [scheduler,];
                // @ts-ignore
                [];
            }
            if (scheduler.value.editorReassignable.value) {
                const __VLS_282 = GhostField || GhostField;
                // @ts-ignore
                const __VLS_283 = __VLS_asFunctionalComponent1(__VLS_282, new __VLS_282({
                    // @ts-ignore
                    disabled: (pendingOpen.value), dataSchedulerPart: "resource-field",
                }));
                const __VLS_284 = __VLS_283({
                    disabled: (pendingOpen.value),
                    dataSchedulerPart: "resource-field",
                }, ...__VLS_functionalComponentArgsRest(__VLS_283));
                var __VLS_285;
                const { default: __VLS_287 } = __VLS_nonNull(__VLS_285.slots);
                const __VLS_288 = GhostFieldLabel || GhostFieldLabel;
                // @ts-ignore
                const __VLS_289 = __VLS_asFunctionalComponent1(__VLS_288, new __VLS_288({
                // @ts-ignore
                }));
                const __VLS_290 = __VLS_289({}, ...__VLS_functionalComponentArgsRest(__VLS_289));
                var __VLS_291;
                const { default: __VLS_293 } = __VLS_nonNull(__VLS_291.slots);
                (text.value.columnResource);
                // @ts-ignore
                [text, scheduler, pendingOpen,];
                const __VLS_294 = GhostFieldControl || GhostFieldControl;
                // @ts-ignore
                const __VLS_295 = __VLS_asFunctionalComponent1(__VLS_294, new __VLS_294({
                // @ts-ignore
                }));
                const __VLS_296 = __VLS_295({}, ...__VLS_functionalComponentArgsRest(__VLS_295));
                var __VLS_297;
                {
                    const { default: __VLS_299 } = __VLS_nonNull(__VLS_297.slots);
                    const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_299));
                    __VLS_asFunctionalElement1(__VLS_intrinsics.select, __VLS_intrinsics.select)({
                        ...{ onChange: (onResourceChange) },
                        id: (field.id),
                        ...{ class: "ghost-input" },
                        disabled: (field.disabled),
                    });
                    /** @type {__VLS_StyleScopedClasses['ghost-input']} */ ;
                    const __VLS_300 = __VLS_tryAsConstant((scheduler.value.resources.value));
                    for (const [option] of __VLS_vFor(__VLS_nonNull(__VLS_300))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.option, __VLS_intrinsics.option)({
                            key: (option.id),
                            value: (option.id),
                            selected: (option.id === scheduler.value.editor.value.resourceId),
                        });
                        (option.title);
                        // @ts-ignore
                        [scheduler, scheduler,];
                    }
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
            }
            if (endsAtText.value !== undefined) {
                const __VLS_301 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_302 = __VLS_asFunctionalComponent1(__VLS_301, new __VLS_301({
                    // @ts-ignore
                    id: (__VLS_unwrap(endsAtId, {})), announce: "off", dataSchedulerPart: "ends-at",
                }));
                const __VLS_303 = __VLS_302({
                    id: (__VLS_unwrap(endsAtId, {})),
                    announce: "off",
                    dataSchedulerPart: "ends-at",
                }, ...__VLS_functionalComponentArgsRest(__VLS_302));
                var __VLS_304;
                const { default: __VLS_306 } = __VLS_nonNull(__VLS_304.slots);
                {
                    const { message: __VLS_307 } = __VLS_nonNull(__VLS_304.slots);
                    (endsAtText.value);
                    // @ts-ignore
                    [endsAtText, endsAtText, endsAtId,];
                }
                // @ts-ignore
                [];
            }
            if (draftOverlapsText.value !== undefined) {
                const __VLS_308 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_309 = __VLS_asFunctionalComponent1(__VLS_308, new __VLS_308({
                    // @ts-ignore
                    id: (__VLS_unwrap(draftOverlapsId, {})), announce: "off", dataSchedulerPart: "draft-overlaps",
                }));
                const __VLS_310 = __VLS_309({
                    id: (__VLS_unwrap(draftOverlapsId, {})),
                    announce: "off",
                    dataSchedulerPart: "draft-overlaps",
                }, ...__VLS_functionalComponentArgsRest(__VLS_309));
                var __VLS_311;
                const { default: __VLS_313 } = __VLS_nonNull(__VLS_311.slots);
                {
                    const { message: __VLS_314 } = __VLS_nonNull(__VLS_311.slots);
                    (draftOverlapsText.value);
                    // @ts-ignore
                    [draftOverlapsText, draftOverlapsText, draftOverlapsId,];
                }
                // @ts-ignore
                [];
            }
            if (scheduler.value.draftNote.value !== undefined) {
                const __VLS_315 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_316 = __VLS_asFunctionalComponent1(__VLS_315, new __VLS_315({
                    // @ts-ignore
                    id: (__VLS_unwrap(draftOutsideRangeId, {})), announce: "off", dataTone: "warning", dataSchedulerPart: "draft-outside-range",
                }));
                const __VLS_317 = __VLS_316({
                    id: (__VLS_unwrap(draftOutsideRangeId, {})),
                    announce: "off",
                    dataTone: "warning",
                    dataSchedulerPart: "draft-outside-range",
                }, ...__VLS_functionalComponentArgsRest(__VLS_316));
                var __VLS_318;
                const { default: __VLS_320 } = __VLS_nonNull(__VLS_318.slots);
                {
                    const { message: __VLS_321 } = __VLS_nonNull(__VLS_318.slots);
                    (scheduler.value.draftNote.value);
                    // @ts-ignore
                    [scheduler, scheduler, draftOutsideRangeId,];
                }
                // @ts-ignore
                [];
            }
            if (scheduler.value.editor.value.error !== undefined) {
                const __VLS_322 = GhostInlineAlert || GhostInlineAlert;
                // @ts-ignore
                const __VLS_323 = __VLS_asFunctionalComponent1(__VLS_322, new __VLS_322({
                    // @ts-ignore
                    id: (__VLS_unwrap(rejectionId, {})), announce: "off", dataTone: "danger", dataSchedulerPart: "reschedule-error",
                }));
                const __VLS_324 = __VLS_323({
                    id: (__VLS_unwrap(rejectionId, {})),
                    announce: "off",
                    dataTone: "danger",
                    dataSchedulerPart: "reschedule-error",
                }, ...__VLS_functionalComponentArgsRest(__VLS_323));
                var __VLS_325;
                const { default: __VLS_327 } = __VLS_nonNull(__VLS_325.slots);
                {
                    const { message: __VLS_328 } = __VLS_nonNull(__VLS_325.slots);
                    (scheduler.value.editor.value.error);
                    // @ts-ignore
                    [scheduler, scheduler, rejectionId,];
                }
                // @ts-ignore
                [];
            }
            const __VLS_329 = GhostButton || GhostButton;
            // @ts-ignore
            const __VLS_330 = __VLS_asFunctionalComponent1(__VLS_329, new __VLS_329({
                // @ts-ignore
                ...{ 'onMousedown': {} }, ...{ 'onClick': {} }, type: "submit", loading: (pendingOpen.value), 'aria-describedby': (__VLS_unwrap(saveDescribedBy, {})), dataSchedulerPart: "save",
            }));
            const __VLS_331 = __VLS_330({
                ...{ 'onMousedown': {} },
                ...{ 'onClick': {} },
                type: "submit",
                loading: (pendingOpen.value),
                'aria-describedby': (__VLS_unwrap(saveDescribedBy, {})),
                dataSchedulerPart: "save",
            }, ...__VLS_functionalComponentArgsRest(__VLS_330));
            let __VLS_334;
            const __VLS_335 = {
                /** @type {typeof __VLS_334.mousedown} */
                onMousedown: (onActionMousedown),
            };
            void __VLS_335;
            const __VLS_336 = {
                /** @type {typeof __VLS_334.click} */
                onClick: (onSaveClick),
            };
            void __VLS_336;
            var __VLS_332;
            var __VLS_333;
            const { default: __VLS_337 } = __VLS_nonNull(__VLS_332.slots);
            (pendingOpen.value ? text.value.pending : text.value.save);
            // @ts-ignore
            [text, text, pendingOpen, pendingOpen, saveDescribedBy,];
            const __VLS_338 = GhostButton || GhostButton;
            // @ts-ignore
            const __VLS_339 = __VLS_asFunctionalComponent1(__VLS_338, new __VLS_338({
                // @ts-ignore
                ...{ 'onMousedown': {} }, ...{ 'onClick': {} }, type: "button", dataSchedulerPart: "cancel", dataTone: "neutral",
            }));
            const __VLS_340 = __VLS_339({
                ...{ 'onMousedown': {} },
                ...{ 'onClick': {} },
                type: "button",
                dataSchedulerPart: "cancel",
                dataTone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_339));
            let __VLS_343;
            const __VLS_344 = {
                /** @type {typeof __VLS_343.mousedown} */
                onMousedown: (onActionMousedown),
            };
            void __VLS_344;
            const __VLS_345 = {
                /** @type {typeof __VLS_343.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(scheduler.value.editor.value && scheduler.value.editorRecord.value))
                        throw 0;
                    return (scheduler.value.dismissEditor());
                    // @ts-ignore
                    [scheduler,];
                },
            };
            void __VLS_345;
            var __VLS_341;
            var __VLS_342;
            const { default: __VLS_346 } = __VLS_nonNull(__VLS_341.slots);
            (pendingOpen.value ? text.value.close : text.value.cancel);
            // @ts-ignore
            [text, text, pendingOpen,];
            const __VLS_347 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_348 = __VLS_asFunctionalComponent1(__VLS_347, new __VLS_347({
                // @ts-ignore
                role: "status", 'aria-live': "polite", dataPart: "status",
            }));
            const __VLS_349 = __VLS_348({
                role: "status",
                'aria-live': "polite",
                dataPart: "status",
            }, ...__VLS_functionalComponentArgsRest(__VLS_348));
            var __VLS_350;
            const { default: __VLS_352 } = __VLS_nonNull(__VLS_350.slots);
            (scheduler.value.editorStatus.value);
            // @ts-ignore
            [scheduler,];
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
    return {};
})()) => ({}));
export default {};
