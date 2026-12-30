import '@ghostvue/themes/recipes/gantt.css';
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch, watchEffect, } from 'vue';
import { GhostButton, GhostDatePicker, GhostDatePickerContent, GhostDatePickerInput, GhostDatePickerTrigger, GhostField, GhostFieldControl, GhostFieldLabel, GhostRadioGroup, GhostRadioGroupItem, } from '@ghostvue/themes';
import { GhostGantt, } from '@ghostvue/vue';
/*
 * Page arithmetic of the print preview recipe
 * (docs/components/gantt-spec.md#gantt-print-preview). Plain functions with no
 * Vue API, exported so tests/integration/gantt-print-preview-example.test.ts
 * can check them directly; the component below uses the same ones.
 */
// Shared with <script setup> below, which creates and compares the dates.
import { CalendarDate } from '@ghostvue/themes';
/** Landscape page content box in CSS pixels (96 per inch), after 0.5in margins. */
export const PAPERS = {
    letter: {
        label: 'Letter',
        width: 960,
        height: 720,
        size: 'letter landscape',
    },
    a4: { label: 'A4', width: 1026, height: 697, size: 'A4 landscape' },
};
/** The smallest printed day column. Two 31-day months still fit on Letter. */
export const MIN_DAY_WIDTH = 6;
/** Days from `start` to `finish`, both included. */
function daysBetween(start, finish) {
    return finish.compare(start) + 1;
}
/**
 * Splits `start`–`finish` into sheets of at most ⌊timelineWidth / minDay⌋
 * days. Whole months are added to a sheet while it fits (the first and last
 * month count only their days in range). A month longer than a sheet on its
 * own is split into runs of whole weeks, and its last run closes its sheet.
 */
export function planSheets(start, finish, timelineWidth, minDayWidth = MIN_DAY_WIDTH) {
    if (finish.compare(start) < 0)
        return [];
    const capacity = Math.max(1, Math.floor(timelineWidth / minDayWidth));
    const weekRun = Math.max(1, Math.floor(capacity / 7)) * 7;
    const sheets = [];
    let open;
    const close = () => {
        if (open)
            sheets.push(open);
        open = undefined;
    };
    let monthStart = start;
    while (monthStart.compare(finish) <= 0) {
        const monthEnd = monthStart
            .set({ day: 1 })
            .add({ months: 1 })
            .subtract({ days: 1 });
        const monthFinish = monthEnd.compare(finish) < 0 ? monthEnd : finish;
        const days = daysBetween(monthStart, monthFinish);
        if (days > capacity) {
            close();
            for (let runStart = monthStart; runStart.compare(monthFinish) <= 0;) {
                const runEnd = runStart.add({ days: weekRun - 1 });
                const runFinish = runEnd.compare(monthFinish) < 0 ? runEnd : monthFinish;
                sheets.push({
                    start: runStart,
                    finish: runFinish,
                    days: daysBetween(runStart, runFinish),
                });
                runStart = runFinish.add({ days: 1 });
            }
        }
        else if (open && open.days + days <= capacity) {
            open = { start: open.start, finish: monthFinish, days: open.days + days };
        }
        else {
            close();
            open = { start: monthStart, finish: monthFinish, days };
        }
        monthStart = monthFinish.add({ days: 1 });
    }
    close();
    return sheets;
}
/**
 * One day width for every sheet, so bars compare across sheets: the timeline
 * width over the longest sheet, rounded down to 0.01px and capped.
 */
export function sheetDayWidth(sheets, timelineWidth, maxDayWidth) {
    const longest = Math.max(1, ...sheets.map((sheet) => sheet.days));
    return Math.min(maxDayWidth, Math.floor((timelineWidth / longest) * 100) / 100);
}
/** Rows that fit under the caption and header; the 2 is the treegrid's borders. */
export function rowsPerPage(pageHeight, caption, header, row) {
    return Math.max(1, Math.floor((pageHeight - caption - header - 2) / row));
}
/** Row windows of one sheet's pages. An empty chart prints one page, no window. */
export function pageWindows(displayRows, perPage) {
    if (displayRows === 0)
        return [null];
    const pages = Math.max(1, Math.ceil(displayRows / perPage));
    return Array.from({ length: pages }, (_, page) => ({
        start: page * perPage,
        rows: Math.min(perPage, displayRows - page * perPage),
    }));
}
export default {};
const __VLS_export = await (async () => {
    const title = 'Release plan';
    const locale = 'en-US';
    const today = new CalendarDate(2027, 5, 12);
    // The week on screen; the preview starts from it.
    const range = {
        start: new CalendarDate(2027, 3, 8),
        finish: new CalendarDate(2027, 3, 14),
    };
    const date = (month, day) => new CalendarDate(2027, month, day);
    const span = (id, title, start, finish, parentId) => ({
        id,
        title,
        ...(parentId === undefined ? {} : { parentId }),
        schedule: { kind: 'span', start, finish },
        editable: true,
    });
    const languages = [
        'French',
        'German',
        'Japanese',
        'Spanish',
        'Italian',
        'Korean',
        'Portuguese',
        'Dutch',
        'Polish',
        'Turkish',
    ];
    // The app's filtered list: 40 tasks, 30 display rows while Localization is
    // collapsed.
    const tasks = shallowRef([
        span('kickoff', 'Kickoff', date(3, 8), date(3, 10)),
        span('research', 'Research', date(3, 9), date(4, 16)),
        span('design', 'Design', date(4, 5), date(4, 23)),
        span('brand', 'Brand refresh', date(4, 12), date(4, 30)),
        span('audit', 'Content audit', date(4, 6), date(4, 15)),
        span('pricing-model', 'Pricing model', date(4, 19), date(5, 7)),
        span('legal', 'Legal sign-off', date(5, 3), date(5, 7)),
        span('vendors', 'Vendor contracts', date(4, 26), date(5, 14)),
        span('migration', 'Data migration plan', date(4, 20), date(5, 5)),
        span('security', 'Security review', date(5, 10), date(5, 21)),
        span('a11y', 'Accessibility audit', date(5, 3), date(5, 14)),
        span('delivery', 'Delivery', date(5, 3), date(6, 18)),
        span('build', 'Build', date(5, 24), date(6, 11), 'delivery'),
        span('prototype', 'Prototype', date(5, 3), date(5, 14), 'delivery'),
        span('usability', 'Usability tests', date(5, 10), date(5, 13), 'delivery'),
        span('pilot', 'Pilot', date(5, 17), date(5, 21), 'delivery'),
        span('analytics', 'Analytics setup', date(5, 10), date(5, 19), 'delivery'),
        span('training', 'Support training', date(5, 17), date(5, 28), 'delivery'),
        span('site', 'Marketing site', date(5, 24), date(6, 4), 'delivery'),
        span('beta', 'Beta invite list', date(5, 12), date(5, 18), 'delivery'),
        span('pricing-page', 'Pricing page', date(6, 1), date(6, 9), 'delivery'),
        span('partners', 'Partner briefings', date(6, 7), date(6, 11), 'delivery'),
        span('notes', 'Release notes', date(6, 8), date(6, 17), 'delivery'),
        span('load', 'Load testing', date(6, 1), date(6, 8), 'delivery'),
        span('review', 'Review', date(6, 14), date(6, 18), 'delivery'),
        {
            id: 'launch',
            title: 'Launch',
            schedule: { kind: 'milestone', date: date(6, 21) },
            editable: true,
        },
        span('localization', 'Localization', date(6, 1), date(6, 25)),
        ...languages.map((language, index) => span(`l10n-${language.toLowerCase()}`, `${language} strings`, date(6, 1 + index), date(6, 12 + index), 'localization')),
        span('retro', 'Retrospective', date(6, 28), date(6, 30)),
        span('handover', 'Handover', date(6, 22), date(6, 25)),
        span('archive', 'Archive', date(7, 1), date(7, 2)),
    ]);
    const link = (from, to) => ({
        id: `${from}-${to}`,
        type: 'finish-to-start',
        predecessorId: from,
        successorId: to,
    });
    const dependencies = [
        // Design starts before Research finishes: drawn as supplied.
        link('research', 'design'),
        link('design', 'build'),
        link('prototype', 'pilot'),
        link('build', 'review'),
        link('review', 'launch'),
    ];
    // Controlled, so the preview prints the same collapsed groups.
    const expanded = ref(['delivery']);
    function onEditRequest(request) {
        tasks.value = tasks.value.map((task) => task.id === request.taskId ? { ...task, schedule: request.proposed } : task);
    }
    // ---- Preview -----------------------------------------------------------------
    const host = useTemplateRef('host');
    const opener = useTemplateRef('opener');
    const heading = useTemplateRef('heading');
    const previewOpen = ref(false);
    const startDate = shallowRef(range.start);
    const finishDate = shallowRef(range.finish);
    const paper = ref('letter');
    /*
     * Paper shows the schedule, not the current edit: read-only copies offer no
     * gestures or Edit dates buttons, and no selection or errors are passed.
     */
    const printTasks = computed(() => tasks.value.map((task) => ({ ...task, editable: false })));
    // Measured from the first sheet's chart on screen; print does not change them.
    const remPx = ref(16);
    const headerHeight = ref(0);
    const displayRows = ref(0);
    // Measured from the first printed page, which carries the printed row height.
    const printedRowHeight = ref(0);
    const hostAttributes = ref({});
    const hostClass = ref();
    const previewRange = computed(() => {
        const start = startDate.value;
        const finish = finishDate.value;
        return start instanceof CalendarDate &&
            finish instanceof CalendarDate &&
            finish.compare(start) >= 0
            ? { start, finish }
            : undefined;
    });
    const page = computed(() => PAPERS[paper.value]);
    /*
     * The printed Task column, set on each printed chart so a wider column the app
     * picks for the screen never cuts the timeline off the paper.
     */
    const taskWidth = '10rem';
    // The Task, Dates and Dependencies columns (37rem) and two hairline borders.
    const timelineWidth = computed(() => page.value.width - 37 * remPx.value - 2);
    const sheets = computed(() => {
        const value = previewRange.value;
        return value ? planSheets(value.start, value.finish, timelineWidth.value) : [];
    });
    const dayWidth = computed(() => sheetDayWidth(sheets.value, timelineWidth.value, 2.5 * remPx.value));
    /*
     * The printed row height: 3.25rem on paper whatever the density, or the
     * app's own --ghost-gantt-row-height where a rule sets it on the chart, so
     * the windows and the printed rows use the same value.
     */
    const rowHeight = computed(() => printedRowHeight.value || 3.25 * remPx.value);
    const windows = computed(() => pageWindows(displayRows.value, rowsPerPage(page.value.height, 2 * remPx.value, headerHeight.value, rowHeight.value)));
    const dateText = new Intl.DateTimeFormat(locale, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });
    const rangeText = (sheet) => `${dateText.format(sheet.start.toDate('UTC'))} to ${dateText.format(sheet.finish.toDate('UTC'))}`;
    const pages = computed(() => sheets.value.flatMap((sheet, sheetIndex) => windows.value.map((window, pageIndex) => {
        const position = `sheet ${String(sheetIndex + 1)} of ${String(sheets.value.length)}, page ${String(pageIndex + 1)} of ${String(windows.value.length)}`;
        return {
            key: `${sheet.start.toString()}-${String(pageIndex)}`,
            sheet,
            label: `${title}, ${position}`,
            caption: `${title} · ${rangeText(sheet)} · ${position}`,
            style: {
                blockSize: `${String(page.value.height)}px`,
                '--ghost-gantt-day-width': `${String(dayWidth.value)}px`,
                '--ghost-gantt-row-height': '3.25rem',
                ...(window
                    ? {
                        '--ghost-gantt-window-start': String(window.start),
                        '--ghost-gantt-window-rows': String(window.rows),
                    }
                    : {}),
            },
        };
    })));
    function measure() {
        const root = host.value;
        if (!root)
            return;
        remPx.value =
            Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        const chart = root.querySelector('.gantt-print-preview__sheet [data-ghost-gantt]');
        if (!chart)
            return;
        headerHeight.value =
            chart.querySelector('[data-part="header"]')?.getBoundingClientRect()
                .height ?? 0;
        // Every display row is mounted; the empty-state row does not count.
        displayRows.value = [...chart.querySelectorAll('[data-part="row"]')].filter((row) => !row.querySelector('[data-part="empty"]')).length;
        /*
         * The print container is not rendered on screen, so this reads the row's
         * computed block size (an absolute length), not its box.
         */
        const printedRow = document.querySelector('.gantt-print-pages [data-ghost-gantt] [data-part="row"]');
        printedRowHeight.value = printedRow
            ? Number.parseFloat(getComputedStyle(printedRow).blockSize) || 0
            : 0;
    }
    watch([previewOpen, sheets, expanded, tasks], measure, { flush: 'post' });
    /*
     * The printed pages are teleported to <body>, so their container repeats the
     * chart's nearest theme host: its `ghost-theme` class (the default theme) or
     * its `data-ghost-theme`, then the density and mode where they are set.
     */
    function readHostAttributes() {
        const attributes = {};
        const themeHost = host.value?.closest('.ghost-theme, [data-ghost-theme]');
        const theme = themeHost?.getAttribute('data-ghost-theme');
        if (theme)
            attributes['data-ghost-theme'] = theme;
        for (const name of ['data-ghost-density', 'data-ghost-mode']) {
            const value = host.value?.closest(`[${name}]`)?.getAttribute(name);
            if (value)
                attributes[name] = value;
        }
        hostAttributes.value = attributes;
        hostClass.value = themeHost?.classList.contains('ghost-theme')
            ? 'ghost-theme'
            : undefined;
    }
    async function openPreview() {
        readHostAttributes();
        previewOpen.value = true;
        await nextTick();
        heading.value?.focus();
    }
    async function closePreview() {
        previewOpen.value = false;
        await nextTick();
        const button = opener.value?.$el;
        if (button instanceof HTMLElement)
            button.focus();
    }
    function selectPaper(value) {
        if (value === 'letter' || value === 'a4')
            paper.value = value;
    }
    async function print() {
        if (sheets.value.length === 0)
            return;
        measure();
        await nextTick();
        window.print();
    }
    /*
     * Mounted only while the preview is open: the paper size (custom properties
     * do not work in @page), and in print everything on <body> except the pages,
     * so closing the preview prints the live chart again. Page margins come from
     * @page alone: a body margin would push the first page-sized wrapper onto a
     * second sheet and leave the first one blank.
     */
    watchEffect((onCleanup) => {
        if (!previewOpen.value)
            return;
        const style = document.createElement('style');
        const hideDays = dayWidth.value < remPx.value
            ? '.gantt-print-preview [data-gantt-day], .gantt-print-pages [data-gantt-day] { display: none; }'
            : '';
        style.textContent = `@page { size: ${page.value.size}; margin: 0.5in; }
@media print {
  html, body { margin: 0; padding: 0; }
  body > :not(.gantt-print-pages) { display: none; }
}
${hideDays}`;
        document.head.append(style);
        onCleanup(() => {
            style.remove();
        });
    });
    const __VLS_ctx = {};
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(previewOpen, {});
        __VLS_withDotValue(host, {});
        __VLS_withDotValue(sheets, {});
        __VLS_withDotValue(page, {});
        __VLS_withDotValue(windows, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "host",
            ...{ class: "ghost-themed-scope" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "gantt-print-demo" },
        });
        /** @type {__VLS_StyleScopedClasses['gantt-print-demo']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "gantt-print-demo__toolbar" },
        });
        /** @type {__VLS_StyleScopedClasses['gantt-print-demo__toolbar']} */ ;
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ref: "opener", variant: "outline", 'aria-expanded': (previewOpen.value),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ref: "opener",
            variant: "outline",
            'aria-expanded': (previewOpen.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (...[$event]) => {
                void $event;
                return (previewOpen.value ? closePreview() : openPreview());
                // @ts-ignore
                [previewOpen, previewOpen,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [];
        let __VLS_8;
        /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
        GhostGantt;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onEditRequest': {} }, expanded: (__VLS_unwrap(expanded, {})), ...{ class: "gantt-print-demo__chart" }, 'aria-label': (__VLS_unwrap(title, {})), locale: (__VLS_unwrap(locale, {})), tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), today: (__VLS_unwrap(today, {})), portalTo: (host.value ?? 'body'),
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onEditRequest': {} },
            expanded: (__VLS_unwrap(expanded, {})),
            ...{ class: "gantt-print-demo__chart" },
            'aria-label': (__VLS_unwrap(title, {})),
            locale: (__VLS_unwrap(locale, {})),
            tasks: (__VLS_unwrap(tasks, {})),
            dependencies: (__VLS_unwrap(dependencies, {})),
            range: (__VLS_unwrap(range, {})),
            today: (__VLS_unwrap(today, {})),
            portalTo: (host.value ?? 'body'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.editRequest} */
            onEditRequest: (onEditRequest),
        };
        void __VLS_14;
        /** @type {__VLS_StyleScopedClasses['gantt-print-demo__chart']} */ ;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        {
            const { bar: __VLS_16 } = __VLS_nonNull(__VLS_11.slots);
            const [{ task }] = __VLS_vSlot(__VLS_nonNull(__VLS_16));
            (task.title);
            // @ts-ignore
            [expanded, title, locale, tasks, dependencies, range, today, host,];
        }
        {
            const { empty: __VLS_17 } = __VLS_nonNull(__VLS_11.slots);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        if (previewOpen.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ...{ class: "gantt-print-preview" },
                'aria-labelledby': "gantt-print-preview-heading",
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
                id: "gantt-print-preview-heading",
                ref: "heading",
                ...{ class: "gantt-print-preview__heading" },
                tabindex: "-1",
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__heading']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "gantt-print-preview__controls" },
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__controls']} */ ;
            let __VLS_18;
            /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
            GhostDatePicker;
            // @ts-ignore
            const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                // @ts-ignore
                modelValue: (__VLS_unwrap(startDate, {})), today: (__VLS_unwrap(today, {})),
            }));
            const __VLS_20 = __VLS_19({
                modelValue: (__VLS_unwrap(startDate, {})),
                today: (__VLS_unwrap(today, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_19));
            var __VLS_21;
            const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "gantt-print-preview__date" },
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__date']} */ ;
            let __VLS_24;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            }));
            const __VLS_26 = __VLS_25({}, ...__VLS_functionalComponentArgsRest(__VLS_25));
            var __VLS_27;
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
            let __VLS_30;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
            // @ts-ignore
            }));
            const __VLS_32 = __VLS_31({}, ...__VLS_functionalComponentArgsRest(__VLS_31));
            var __VLS_33;
            const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
            // @ts-ignore
            [previewOpen, today, startDate,];
            let __VLS_36;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            }));
            const __VLS_38 = __VLS_37({}, ...__VLS_functionalComponentArgsRest(__VLS_37));
            var __VLS_39;
            {
                const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_41));
                let __VLS_42;
                /** @ts-ignore @type { | typeof GhostDatePickerInput} */
                GhostDatePickerInput;
                // @ts-ignore
                const __VLS_43 = __VLS_asFunctionalComponent1(__VLS_42, new __VLS_42({
                    // @ts-ignore
                    ...(field),
                }));
                const __VLS_44 = __VLS_43({
                    ...(field),
                }, ...__VLS_functionalComponentArgsRest(__VLS_43));
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            let __VLS_47;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_48 = __VLS_asFunctionalComponent1(__VLS_47, new __VLS_47({
                // @ts-ignore
                'aria-label': "Choose start date",
            }));
            const __VLS_49 = __VLS_48({
                'aria-label': "Choose start date",
            }, ...__VLS_functionalComponentArgsRest(__VLS_48));
            let __VLS_52;
            /** @ts-ignore @type { | typeof GhostDatePickerContent} */
            GhostDatePickerContent;
            // @ts-ignore
            const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new __VLS_52({
            // @ts-ignore
            }));
            const __VLS_54 = __VLS_53({}, ...__VLS_functionalComponentArgsRest(__VLS_53));
            // @ts-ignore
            [];
            let __VLS_57;
            /** @ts-ignore @type { | typeof GhostDatePicker | typeof GhostDatePicker} */
            GhostDatePicker;
            // @ts-ignore
            const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new __VLS_57({
                // @ts-ignore
                modelValue: (__VLS_unwrap(finishDate, {})), today: (__VLS_unwrap(today, {})),
            }));
            const __VLS_59 = __VLS_58({
                modelValue: (__VLS_unwrap(finishDate, {})),
                today: (__VLS_unwrap(today, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_58));
            var __VLS_60;
            const { default: __VLS_62 } = __VLS_nonNull(__VLS_60.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "gantt-print-preview__date" },
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__date']} */ ;
            let __VLS_63;
            /** @ts-ignore @type { | typeof GhostField | typeof GhostField} */
            GhostField;
            // @ts-ignore
            const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            }));
            const __VLS_65 = __VLS_64({}, ...__VLS_functionalComponentArgsRest(__VLS_64));
            var __VLS_66;
            const { default: __VLS_68 } = __VLS_nonNull(__VLS_66.slots);
            let __VLS_69;
            /** @ts-ignore @type { | typeof GhostFieldLabel | typeof GhostFieldLabel} */
            GhostFieldLabel;
            // @ts-ignore
            const __VLS_70 = __VLS_asFunctionalComponent1(__VLS_69, new __VLS_69({
            // @ts-ignore
            }));
            const __VLS_71 = __VLS_70({}, ...__VLS_functionalComponentArgsRest(__VLS_70));
            var __VLS_72;
            const { default: __VLS_74 } = __VLS_nonNull(__VLS_72.slots);
            // @ts-ignore
            [today, finishDate,];
            let __VLS_75;
            /** @ts-ignore @type { | typeof GhostFieldControl | typeof GhostFieldControl} */
            GhostFieldControl;
            // @ts-ignore
            const __VLS_76 = __VLS_asFunctionalComponent1(__VLS_75, new __VLS_75({
            // @ts-ignore
            }));
            const __VLS_77 = __VLS_76({}, ...__VLS_functionalComponentArgsRest(__VLS_76));
            var __VLS_78;
            {
                const { default: __VLS_80 } = __VLS_nonNull(__VLS_78.slots);
                const [field] = __VLS_vSlot(__VLS_nonNull(__VLS_80));
                let __VLS_81;
                /** @ts-ignore @type { | typeof GhostDatePickerInput} */
                GhostDatePickerInput;
                // @ts-ignore
                const __VLS_82 = __VLS_asFunctionalComponent1(__VLS_81, new __VLS_81({
                    // @ts-ignore
                    ...(field),
                }));
                const __VLS_83 = __VLS_82({
                    ...(field),
                }, ...__VLS_functionalComponentArgsRest(__VLS_82));
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            let __VLS_86;
            /** @ts-ignore @type { | typeof GhostDatePickerTrigger} */
            GhostDatePickerTrigger;
            // @ts-ignore
            const __VLS_87 = __VLS_asFunctionalComponent1(__VLS_86, new __VLS_86({
                // @ts-ignore
                'aria-label': "Choose finish date",
            }));
            const __VLS_88 = __VLS_87({
                'aria-label': "Choose finish date",
            }, ...__VLS_functionalComponentArgsRest(__VLS_87));
            let __VLS_91;
            /** @ts-ignore @type { | typeof GhostDatePickerContent} */
            GhostDatePickerContent;
            // @ts-ignore
            const __VLS_92 = __VLS_asFunctionalComponent1(__VLS_91, new __VLS_91({
            // @ts-ignore
            }));
            const __VLS_93 = __VLS_92({}, ...__VLS_functionalComponentArgsRest(__VLS_92));
            // @ts-ignore
            [];
            let __VLS_96;
            /** @ts-ignore @type { | typeof GhostRadioGroup | typeof GhostRadioGroup} */
            GhostRadioGroup;
            // @ts-ignore
            const __VLS_97 = __VLS_asFunctionalComponent1(__VLS_96, new __VLS_96({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, modelValue: (__VLS_unwrap(paper, {})), as: "fieldset", name: "gantt-print-paper", ...{ class: "gantt-print-preview__paper" },
            }));
            const __VLS_98 = __VLS_97({
                ...{ 'onUpdate:modelValue': {} },
                modelValue: (__VLS_unwrap(paper, {})),
                as: "fieldset",
                name: "gantt-print-paper",
                ...{ class: "gantt-print-preview__paper" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_97));
            let __VLS_101;
            const __VLS_102 = {
                /** @type {typeof __VLS_101.'update:modelValue'} */
                'onUpdate:modelValue': (selectPaper),
            };
            void __VLS_102;
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__paper']} */ ;
            var __VLS_99;
            var __VLS_100;
            const { default: __VLS_103 } = __VLS_nonNull(__VLS_99.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
            const __VLS_104 = __VLS_tryAsConstant((__VLS_unwrap(PAPERS, {})));
            for (const [option, key] of __VLS_vFor(__VLS_nonNull(__VLS_104))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                    key: (key),
                });
                let __VLS_105;
                /** @ts-ignore @type { | typeof GhostRadioGroupItem} */
                GhostRadioGroupItem;
                // @ts-ignore
                const __VLS_106 = __VLS_asFunctionalComponent1(__VLS_105, new __VLS_105({
                    // @ts-ignore
                    value: (key),
                }));
                const __VLS_107 = __VLS_106({
                    value: (key),
                }, ...__VLS_functionalComponentArgsRest(__VLS_106));
                (option.label);
                // @ts-ignore
                [paper, PAPERS,];
            }
            // @ts-ignore
            [];
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "gantt-print-preview__actions" },
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__actions']} */ ;
            let __VLS_110;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_111 = __VLS_asFunctionalComponent1(__VLS_110, new __VLS_110({
                // @ts-ignore
                ...{ 'onClick': {} }, 'aria-disabled': (sheets.value.length === 0 ? 'true' : undefined),
            }));
            const __VLS_112 = __VLS_111({
                ...{ 'onClick': {} },
                'aria-disabled': (sheets.value.length === 0 ? 'true' : undefined),
            }, ...__VLS_functionalComponentArgsRest(__VLS_111));
            let __VLS_115;
            const __VLS_116 = {
                /** @type {typeof __VLS_115.click} */
                onClick: (print),
            };
            void __VLS_116;
            var __VLS_113;
            var __VLS_114;
            const { default: __VLS_117 } = __VLS_nonNull(__VLS_113.slots);
            // @ts-ignore
            [sheets,];
            let __VLS_118;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_119 = __VLS_asFunctionalComponent1(__VLS_118, new __VLS_118({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "outline", tone: "neutral",
            }));
            const __VLS_120 = __VLS_119({
                ...{ 'onClick': {} },
                variant: "outline",
                tone: "neutral",
            }, ...__VLS_functionalComponentArgsRest(__VLS_119));
            let __VLS_123;
            const __VLS_124 = {
                /** @type {typeof __VLS_123.click} */
                onClick: (closePreview),
            };
            void __VLS_124;
            var __VLS_121;
            var __VLS_122;
            const { default: __VLS_125 } = __VLS_nonNull(__VLS_121.slots);
            // @ts-ignore
            [];
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "gantt-print-preview__note" },
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-preview__note']} */ ;
            (page.value.label);
            if (sheets.value.length === 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    role: "alert",
                });
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "gantt-print-preview__sheets" },
                    role: "region",
                    'aria-label': "Printed sheets",
                    tabindex: "0",
                });
                /** @type {__VLS_StyleScopedClasses['gantt-print-preview__sheets']} */ ;
                const __VLS_126 = __VLS_tryAsConstant((sheets.value));
                for (const [sheet, index] of __VLS_vFor(__VLS_nonNull(__VLS_126))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        key: (sheet.start.toString()),
                        ...{ class: "gantt-print-preview__sheet" },
                    });
                    /** @type {__VLS_StyleScopedClasses['gantt-print-preview__sheet']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "gantt-print-preview__caption" },
                    });
                    /** @type {__VLS_StyleScopedClasses['gantt-print-preview__caption']} */ ;
                    (index + 1);
                    (sheets.value.length);
                    (__VLS_unwrap(rangeText, {})(sheet));
                    (windows.value.length);
                    (windows.value.length === 1 ? 'page' : 'pages');
                    let __VLS_127;
                    /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
                    GhostGantt;
                    // @ts-ignore
                    const __VLS_128 = __VLS_asFunctionalComponent1(__VLS_127, new __VLS_127({
                        // @ts-ignore
                        'aria-label': (`${__VLS_unwrap(title, {})}, sheet ${index + 1} of ${sheets.value.length}`), ...{ style: ({ '--ghost-gantt-day-width': `${__VLS_unwrap(dayWidth, {})}px`, '--ghost-gantt-task-width': __VLS_unwrap(taskWidth, {}), }) }, locale: (__VLS_unwrap(locale, {})), tasks: (__VLS_unwrap(printTasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), expanded: (__VLS_unwrap(expanded, {})), range: (sheet), today: (__VLS_unwrap(today, {})),
                    }));
                    const __VLS_129 = __VLS_128({
                        'aria-label': (`${__VLS_unwrap(title, {})}, sheet ${index + 1} of ${sheets.value.length}`),
                        ...{ style: ({
                                '--ghost-gantt-day-width': `${__VLS_unwrap(dayWidth, {})}px`,
                                '--ghost-gantt-task-width': __VLS_unwrap(taskWidth, {}),
                            }) },
                        locale: (__VLS_unwrap(locale, {})),
                        tasks: (__VLS_unwrap(printTasks, {})),
                        dependencies: (__VLS_unwrap(dependencies, {})),
                        expanded: (__VLS_unwrap(expanded, {})),
                        range: (sheet),
                        today: (__VLS_unwrap(today, {})),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_128));
                    var __VLS_130;
                    const { default: __VLS_132 } = __VLS_nonNull(__VLS_130.slots);
                    {
                        const { bar: __VLS_133 } = __VLS_nonNull(__VLS_130.slots);
                        const [{ task }] = __VLS_vSlot(__VLS_nonNull(__VLS_133));
                        (task.title);
                        // @ts-ignore
                        [expanded, title, locale, dependencies, today, sheets, sheets, sheets, sheets, page, rangeText, windows, windows, dayWidth, taskWidth, printTasks,];
                    }
                    {
                        const { empty: __VLS_134 } = __VLS_nonNull(__VLS_130.slots);
                        // @ts-ignore
                        [];
                    }
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
            }
            let __VLS_135;
            /** @ts-ignore @type { | typeof __VLS_components.Teleport | typeof __VLS_components.Teleport} */
            Teleport;
            // @ts-ignore
            const __VLS_136 = __VLS_asFunctionalComponent1(__VLS_135, new __VLS_135({
                // @ts-ignore
                to: "body",
            }));
            const __VLS_137 = __VLS_136({
                to: "body",
            }, ...__VLS_functionalComponentArgsRest(__VLS_136));
            var __VLS_138;
            const { default: __VLS_140 } = __VLS_nonNull(__VLS_138.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "gantt-print-pages ghost-themed-scope" },
                ...{ class: (__VLS_unwrap(hostClass, {})) },
                ...(__VLS_unwrap(hostAttributes, {})),
            });
            /** @type {__VLS_StyleScopedClasses['gantt-print-pages']} */ ;
            /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
            const __VLS_141 = __VLS_tryAsConstant((__VLS_unwrap(pages, {})));
            for (const [printed] of __VLS_vFor(__VLS_nonNull(__VLS_141))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                    key: (printed.key),
                    ...{ class: "gantt-print-page" },
                    ...{ style: (printed.style) },
                });
                /** @type {__VLS_StyleScopedClasses['gantt-print-page']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "gantt-print-page__caption" },
                });
                /** @type {__VLS_StyleScopedClasses['gantt-print-page__caption']} */ ;
                (printed.caption);
                let __VLS_142;
                /** @ts-ignore @type { | typeof GhostGantt | typeof GhostGantt} */
                GhostGantt;
                // @ts-ignore
                const __VLS_143 = __VLS_asFunctionalComponent1(__VLS_142, new __VLS_142({
                    // @ts-ignore
                    'aria-label': (printed.label), ...{ style: ({ '--ghost-gantt-task-width': __VLS_unwrap(taskWidth, {}) }) }, locale: (__VLS_unwrap(locale, {})), tasks: (__VLS_unwrap(printTasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), expanded: (__VLS_unwrap(expanded, {})), range: (printed.sheet), today: (__VLS_unwrap(today, {})),
                }));
                const __VLS_144 = __VLS_143({
                    'aria-label': (printed.label),
                    ...{ style: ({ '--ghost-gantt-task-width': __VLS_unwrap(taskWidth, {}) }) },
                    locale: (__VLS_unwrap(locale, {})),
                    tasks: (__VLS_unwrap(printTasks, {})),
                    dependencies: (__VLS_unwrap(dependencies, {})),
                    expanded: (__VLS_unwrap(expanded, {})),
                    range: (printed.sheet),
                    today: (__VLS_unwrap(today, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_143));
                var __VLS_145;
                const { default: __VLS_147 } = __VLS_nonNull(__VLS_145.slots);
                {
                    const { bar: __VLS_148 } = __VLS_nonNull(__VLS_145.slots);
                    const [{ task }] = __VLS_vSlot(__VLS_nonNull(__VLS_148));
                    (task.title);
                    // @ts-ignore
                    [expanded, locale, dependencies, today, taskWidth, printTasks, hostClass, hostAttributes, pages,];
                }
                {
                    const { empty: __VLS_149 } = __VLS_nonNull(__VLS_145.slots);
                    // @ts-ignore
                    [];
                }
                // @ts-ignore
                [];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return (await import('vue')).defineComponent({});
})();
