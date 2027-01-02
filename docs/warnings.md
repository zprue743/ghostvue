<!-- Generated from packages/vue/src/dev-codes.ts. Do not edit by hand. -->

# Development diagnostic codes

GhostVue reports API misuse in development with stable `GHOSTnnn` codes.
Each code is assigned once and is never reused, including after a warning
is removed. Production builds should not contain these strings: the library
ships `process.env.NODE_ENV !== 'production'` so the consumer bundler can
dead-code-eliminate the diagnostic.

Console format:

```text
[ghostvue GHOST001] <message> See <docs url>
```

To fail a test on a warning, or to show warnings in a tool of your own, see
[Act on development warnings](./tooling/diagnostics.md).

This page is generated from `packages/vue/src/dev-codes.ts`.
Update the catalog, then rewrite this file from `renderGhostCodeDocs()`.

## GHOST001

**Warning:** Controlled and uncontrolled state mixed

A component switched from {from} to {to}. Pass the value prop for the lifetime of the instance, or omit it and use default*.

Related: [./architecture/component-state.md](./architecture/component-state.md)

## GHOST002

**Warning:** Dialog content missing accessible name

GhostDialogContent, GhostDrawerContent, and GhostCommandPaletteContent require an accessible name. Render GhostDialogTitle, GhostDrawerTitle, or GhostCommandPaletteTitle inside the content, or pass aria-label or aria-labelledby.

Related: [./components/dialog.md](./components/dialog.md)

## GHOST003

**Warning:** Alert dialog missing description

GhostDialogContent or GhostDrawerContent with role="alertdialog" should provide a description. Render GhostDialogDescription or GhostDrawerDescription inside the content, or pass aria-describedby.

Related: [./components/dialog.md](./components/dialog.md)

## GHOST004

**Warning:** DatePicker format callback threw

The GhostDatePicker format callback threw for {date}. The input shows the ISO YYYY-MM-DD text instead. Make format synchronous, pure, and total for valid CalendarDate values.

Related: [./components/date-picker.md](./components/date-picker.md)

## GHOST005

**Warning:** Deprecated API used

{api} is deprecated since {since} and will be removed in {removal}. {migration}

Related: [./standards/component-stability.md](./standards/component-stability.md)

## GHOST006

**Warning:** Toast created during server rendering

toast() ran during server-side rendering and was ignored. The server never queues toasts; call toast() from client code such as onMounted or an event handler.

Related: [./components/toast.md](./components/toast.md)

## GHOST007

**Warning:** Toast duration ignored

duration is ignored on toast "{id}" because error toasts persist until dismissed. Remove duration, or use another type.

Related: [./components/toast.md](./components/toast.md)

## GHOST008

**Warning:** Invalid toast option

{option} {value} is invalid; expected {expected}. Using {fallback} instead.

Related: [./components/toast.md](./components/toast.md)

## GHOST009

**Warning:** Toast id uses the reserved prefix

Toast id "{id}" starts with the generated-id prefix "{prefix}". It is treated as an update of an existing toast only; omit id for a generated one or choose another explicit id.

Related: [./components/toast.md](./components/toast.md)

## GHOST010

**Warning:** Many toasts waiting

{count} toasts are waiting behind the visible stack. Check for runaway toast() calls, and reuse an id to update a toast in place.

Related: [./components/toast.md](./components/toast.md)

## GHOST011

**Warning:** Toast without a title

toast() and update() need a non-empty title. The {call} call was ignored.

Related: [./components/toast.md](./components/toast.md)

## GHOST012

**Warning:** Duplicate command palette item id

Two GhostCommandPaletteItem components in one palette use the id "{id}". Give every command a unique, stable id; duplicates share one highlight and registry entry.

Related: [./components/command-palette.md](./components/command-palette.md)

## GHOST013

**Warning:** Duplicate scroll spy target

Two GhostScrollSpyLink components in one GhostScrollSpy use the target "{target}". Each section id should appear once. Duplicate registrations resolve to the first enabled link in DOM order.

Related: [./components/scroll-spy.md](./components/scroll-spy.md)

## GHOST014

**Warning:** GhostPresence surface not resolved

GhostPresence closed without a resolved surface element, so it unmounted immediately without an exit animation. When the default slot renders a fragment, several roots, or a GhostPortal/Teleport wrapper, bind :ref="setElement" (plus data-state and inert) on the animated element.

Related: [./components/presence.md](./components/presence.md)

## GHOST015

**Warning:** External form attribute ignored in GhostCheckboxGroup

GhostCheckboxGroup does not support an external form attribute on {target}. Place the group inside its ancestor form instead; the form attribute was omitted so submission and reset stay aligned.

Related: [./components/checkbox-group.md](./components/checkbox-group.md)

## GHOST016

**Warning:** Checkbox member model prop ignored

GhostCheckbox with value "{value}" inside GhostCheckboxGroup ignores {prop}. Bind v-model or defaultValue on GhostCheckboxGroup instead.

Related: [./components/checkbox-group.md](./components/checkbox-group.md)

## GHOST017

**Warning:** Checkbox member name overridden by group

GhostCheckbox with value "{value}" passed name="{itemName}", which differs from GhostCheckboxGroup name="{groupName}". Using the group name.

Related: [./components/checkbox-group.md](./components/checkbox-group.md)

## GHOST018

**Warning:** Duplicate checkbox group option value

Two GhostCheckbox members in one GhostCheckboxGroup share the value "{value}". Give every member a unique value.

Related: [./components/checkbox-group.md](./components/checkbox-group.md)

## GHOST019

**Warning:** GhostSelect multiple mode changed after setup

GhostSelect "multiple" was read at setup as {initial} and changed to {next}. Keep the mode fixed for the lifetime of the instance.

Related: [./components/select.md](./components/select.md)

## GHOST020

**Warning:** GhostDataGrid without an accessible name

GhostDataGrid has neither aria-label nor aria-labelledby. Name the grid so screen readers announce what it contains.

Related: [./components/data-grid.md](./components/data-grid.md)

## GHOST021

**Warning:** Duplicate GhostDataGrid row or column ID

GhostDataGrid has more than one {axis} with the ID "{id}". IDs must be unique; the first occurrence keeps focus and edits, and behavior with duplicates is unsupported.

Related: [./components/data-grid.md](./components/data-grid.md)

## GHOST022

**Warning:** More than one GhostDataGrid row header column

GhostDataGrid columns "{first}" and "{other}" both set rowHeader. Only the first is rendered as the row header.

Related: [./components/data-grid.md](./components/data-grid.md)

## GHOST023

**Warning:** GhostDataGrid editors share one name

GhostDataGrid column "{column}" is editable, but the grid has no rowHeader column and the column has no editorLabel, so editors in different rows share the name "{header}". Add a rowHeader column or an editorLabel.

Related: [./components/data-grid.md](./components/data-grid.md)

## GHOST024

**Warning:** Empty GhostDataGrid without an empty slot

GhostDataGrid has no data cells and no #empty slot. Provide empty-state content so the focusable empty grid explains why it is empty.

Related: [./components/data-grid.md](./components/data-grid.md)

## GHOST025

**Warning:** GhostStepper without steps

GhostStepper has no steps, but its current value is "{value}". Pass the ordered steps array. An uncontrolled stepper with no defaultValue stays silent while its steps load.

Related: [./components/stepper.md](./components/stepper.md)

## GHOST026

**Warning:** Duplicate GhostStepper step value

GhostStepper has more than one step with the value "{value}". Values must be unique; the first step with that value is used for the current step and for moves.

Related: [./components/stepper.md](./components/stepper.md)

## GHOST027

**Warning:** GhostStepper value matches no step

GhostStepper value "{value}" matches no step, so no step is current. Set the value to a step that exists; the stepper does not repair it.

Related: [./components/stepper.md](./components/stepper.md)

## GHOST028

**Warning:** stickToBottom ignored on a horizontal GhostScrollArea

GhostScrollArea has stickToBottom with orientation="horizontal". Stick-to-bottom follows the bottom of a vertical scroller only, so it is ignored. Use orientation="vertical" or "both", or remove stickToBottom.

Related: [./components/scroll-area.md](./components/scroll-area.md)

## GHOST029

**Warning:** submitOnEnter without a form

GhostTextarea has submitOnEnter but no form owner, so Enter inserts a newline instead of submitting. Place the textarea inside a form element or GhostForm, or remove submitOnEnter.

Related: [./components/textarea.md](./components/textarea.md)

## GHOST030

**Warning:** GhostListbox without an accessible name

GhostListbox has neither aria-label nor aria-labelledby. Name the listbox so screen readers announce what its options are.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST031

**Warning:** Duplicate GhostListbox option value

More than one GhostListboxOption in one GhostListbox has the value "{value}". Values must be unique; the first option in rendered order owns the value and the others cannot be selected.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST032

**Warning:** GhostListboxGroup without a label

GhostListboxGroup has no GhostListboxLabel and no aria-label or aria-labelledby. Render a GhostListboxLabel inside the group, or pass aria-label.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST033

**Warning:** GhostListboxGroup inside a list element

GhostListboxGroup is inside a GhostListbox rendered as a {tag} element, which would put a div directly inside a list. Use the default div root for grouped listboxes.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST034

**Warning:** GhostListbox multiple mode changed after setup

GhostListbox "multiple" was read at setup as {initial} and changed to {next}. The change is ignored; keep the mode fixed for the lifetime of the instance.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST035

**Warning:** GhostCodeBlock slot contains a pre element

GhostCodeBlock found a pre element inside its code part. The default slot is phrasing content inside the component's own pre and code elements, so render highlighter output without its wrapper (for example Shiki with structure: 'inline').

Related: [./components/code-block.md](./components/code-block.md)

## GHOST036

**Warning:** Invalid GhostCodeBlock foldLines

GhostCodeBlock foldLines is {value}, which is not a positive integer, so the fold is disabled. Pass a whole number of lines greater than 0, or omit foldLines.

Related: [./components/code-block.md](./components/code-block.md)

## GHOST037

**Warning:** GhostListbox selectionFollowsFocus with multiple

GhostListbox selectionFollowsFocus applies to single selection only and is ignored with multiple. Remove it, or use Shift with the arrow keys to extend a multiple selection.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST038

**Warning:** GhostListbox inside a self-focused context menu trigger

GhostListbox is inside a GhostContextMenuTrigger with focusTarget="self", which takes focus away from the option the user opened the menu on. Set focus-target="descendant" on the trigger.

Related: [./components/listbox.md](./components/listbox.md)

## GHOST039

**Warning:** Query builder field set up incorrectly

Query builder field {field}: {problem}. {consequence}

Related: [./components/query-builder.md#issue-report](./components/query-builder.md#issue-report)

## GHOST040

**Warning:** Query builder edit ignored

useGhostQueryBuilder {method}("{id}") did nothing: {reason}.

Related: [./components/query-builder.md#use-ghost-query-builder](./components/query-builder.md#use-ghost-query-builder)

## GHOST041

**Error:** Query builder createId returned an unusable id

createId("{kind}") returned {id}, which is empty, "root", or already used in the draft. The builder used "{replacement}" instead. Return a unique, non-empty string for every call.

Related: [./components/query-builder.md#api](./components/query-builder.md#api)

## GHOST042

**Warning:** Query builder default expression malformed

defaultExpression could not be read ({reason}). The builder starts with an empty filter. Check the saved filter with validateQueryExpression before passing it.

Related: [./components/query-builder.md#restore](./components/query-builder.md#restore)

## GHOST043

**Warning:** GhostQueryBuilder without an accessible name

GhostQueryBuilder has neither aria-label nor aria-labelledby. Name the builder, for example with the id of the visible heading "Issue filter".

Related: [./components/query-builder.md](./components/query-builder.md)

## GHOST044

**Warning:** DataTable query selection unavailable

GhostDataTable query selection: {problem}. {consequence}

Related: [./components/data-table.md](./components/data-table.md)

## GHOST045

**Warning:** GhostGantt without an accessible name

GhostGantt has neither aria-label nor aria-labelledby. Name the chart; the element named by aria-labelledby is also where focus goes when the last row is removed.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST046

**Warning:** Duplicate GhostGantt ID

GhostGantt has more than one {kind} with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are ignored.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST047

**Warning:** GhostGantt parentId cannot be used

GhostGantt task "{id}" has parentId "{parentId}", which {problem}. The row renders at the root. Fix the parentId or set it to null.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST048

**Warning:** GhostGantt span finishes before it starts

GhostGantt task "{id}" has a span whose finish is before its start, so it renders as not scheduled. finish is inclusive and must be on or after start.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST049

**Warning:** GhostGantt range finishes before it starts

GhostGantt range runs from {start} to {finish}, which is backwards, so no timeline is rendered. range.finish is inclusive and must be on or after range.start.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST050

**Warning:** Empty GhostGantt without an empty slot

GhostGantt has no tasks and no empty slot, so the focused chart has nothing to describe it. Provide an empty slot that says why the schedule is empty.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST051

**Warning:** GhostBoard without an accessible name

GhostBoard has neither aria-label nor aria-labelledby. Name the board; the name goes to its scroll region, which is focusable so keyboard users can scroll it.

Related: [./components/board.md](./components/board.md)

## GHOST052

**Warning:** Duplicate GhostBoard ID

GhostBoard has more than one {kind} with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are not rendered.

Related: [./components/board.md](./components/board.md)

## GHOST053

**Warning:** GhostBoard card in an unknown column

GhostBoard card "{id}" has columnId "{columnId}", which names no column in columns, so the card is not rendered.

Related: [./components/board.md](./components/board.md)

## GHOST054

**Warning:** Movable GhostBoard card without requestMove

GhostBoard card "{id}" sets movable: true, but requestMove is not bound, so no card offers Move to…. Bind requestMove to make the board movable.

Related: [./components/board.md](./components/board.md)

## GHOST055

**Warning:** Accepted GhostBoard move did not change the records

GhostBoard accepted a move of card "{id}", but after the next update the card is still where it was. Apply the move to cards before or in the same tick as resolving { status: 'accepted' }.

Related: [./components/board.md](./components/board.md)

## GHOST056

**Warning:** GhostBoard requestMove failed

GhostBoard requestMove for card "{id}" {problem}. The move is treated as rejected with messages.moveFailed. Return { status: 'accepted' } or { status: 'rejected', message }.

Related: [./components/board.md](./components/board.md)

<!-- Reserved range GHOST057–GHOST076: GhostDataTable -->

## GHOST057

**Warning:** GhostDataTableViewport without an accessible name

GhostDataTableViewport has no label or labelledby, and its GhostDataTable has neither ariaLabel nor ariaLabelledby. Name the table or the viewport; the name goes to the focusable scroll region.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST058

**Warning:** Invalid GhostDataTableViewport rowHeight

GhostDataTableViewport rowHeight {value} is not a finite number of at least 1, so 1 is used. Pass the data-row block size in CSS pixels.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST059

**Warning:** GhostDataTableViewport has no bounded block size

GhostDataTableViewport grew to fit its content, so it mounts every row ({count}). Give it a block-size, a max-block-size, or a bounded flex or grid track.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST060

**Warning:** Row height differs from rowHeight

A mounted row of GhostDataTableViewport measures {measured}px, but rowHeight is {expected}px in fixed mode. Make rows exactly rowHeight tall (block-size, no wrapping, table-layout: fixed), or use rowHeightMode="measured".

Related: [./components/data-table.md](./components/data-table.md)

## GHOST061

**Warning:** Virtualized table has spacing between rows

The table inside GhostDataTableViewport uses border-collapse: separate with a block border-spacing of {spacing}, so spacer sizes drift from row positions. Use border-collapse: collapse, or a border-spacing with a block component of 0.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST062

**Warning:** Positive tabindex inside GhostDataTableViewport

{element} inside GhostDataTableViewport has tabindex {tabIndex}. Positive tabindex is unsupported there: the element is reached only while its row is mounted. Use tabindex="0" or a native control, and order controls in the DOM.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST063

**Warning:** rowHasTabbable answered false for a row with a control

Row "{rowId}" mounted with a tabbable control, but rowHasTabbable answered false for it, so Tab skips its controls while it is unmounted. Make rowHasTabbable answer true for every row that renders a control.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST064

**Warning:** Row gained a control after it was probed empty

Row "{rowId}" mounted with a tabbable control after a Tab search recorded it as empty, so Tab skipped it while it was unmounted. Pass rowHasTabbable reading the same state, or call invalidateTabbableCache when that state changes.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST065

**Warning:** Tab search stopped before finding the next control

A Tab search in GhostDataTableViewport {reason} without finding a control, so focus stayed where it was. {fix}

Related: [./components/data-table.md](./components/data-table.md)

## GHOST066

**Warning:** More rows mounted than the virtual window

GhostDataTableViewport has {mounted} data rows mounted but its window holds {expected}. Render virtualItems from the viewport's slot instead of rows.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST067

**Warning:** footerRowCount does not match the rendered footer

GhostDataTableViewport footerRowCount is {expected}, but the table renders {actual} footer rows, so aria-rowcount and footer aria-rowindex are wrong. Pass the number of tfoot rows.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST068

**Warning:** GhostDataTableViewport in a vertical writing mode

GhostDataTableViewport has writing-mode: {writingMode}. Row virtualization measures and scrolls the vertical axis only, so rows mount in the wrong places. Use writing-mode: horizontal-tb on the viewport, or leave the table unvirtualized.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST069

**Warning:** GhostTable containHorizontal inside GhostDataTableViewport

The table inside GhostDataTableViewport is wrapped in its own GhostTable scroll container (containHorizontal), which adds a second scroll region and Tab stop. Remove containHorizontal: the viewport already scrolls both axes.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST070

**Warning:** GhostDataTablePreset scroll member called without virtualization

GhostDataTablePreset {member}() was called, but the preset has no virtualization prop, so it has no scroll container: the call does nothing (getScrollOffset returns 0, scrollToRow returns false). Set virtualization, or scroll the page or the ancestor that scrolls the table.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST071

**Warning:** Focus catcher missing from a standalone virtualized table

useGhostDataTableVirtualizer needs <span v-bind="focusCatcherProps" /> as the last child of the element bound with viewportProps, after the table. Without it, Shift+Tab from the control after the table lands on a mounted row in the middle of the table instead of the last row.

Related: [./components/data-table.md](./components/data-table.md)

## GHOST072

**Warning:** GhostDataTableColumnResizer outside a column header

The GhostDataTableColumnResizer for column "{columnId}" is not inside an element with data-column-id, so it cannot read the width of any column. Put it in the headerControl slot of GhostDataTableTable or GhostDataTablePreset, or set data-column-id on each header cell of your own table.

Related: [./components/data-table.md#column-widths-and-pins](./components/data-table.md#column-widths-and-pins)

## GHOST073

**Warning:** More than one GhostDataTable row header column

GhostDataTable columns "{first}" and "{other}" both set rowHeader. Only the first is rendered as the row header.

Related: [./components/data-table.md#row-headers](./components/data-table.md#row-headers)

<!-- Reserved range GHOST077–GHOST086: GhostGantt -->

## GHOST077

**Warning:** GhostGantt taskAttrs name dropped

GhostGantt taskAttrs returned "{name}", which it does not accept. Return class and your own data-* names, such as data-status; the chart keeps its own data-* names, and style, ARIA attributes and listeners are never taken.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST078

**Warning:** GhostGantt taskAttrs threw

GhostGantt taskAttrs threw for task "{id}" ({error}). The row renders without those attributes. Later errors are not logged.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST079

**Warning:** GhostGantt dependency type unknown

GhostGantt dependency "{id}" has the type "{type}", so it is not shown. Use "finish-to-start", "start-to-start", "finish-to-finish" or "start-to-finish".

Related: [./components/gantt.md](./components/gantt.md)

## GHOST080

**Warning:** GhostGantt dependency lag invalid

GhostGantt dependency "{id}" has lagDays {lagDays}, which counts as 0. Use a whole number of days: positive for lag, negative for lead.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST081

**Warning:** GhostGantt isNonWorkingDay threw

GhostGantt isNonWorkingDay threw ({error}). That date counts as worked. Later errors are not logged.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST082

**Warning:** GhostGantt progress invalid

GhostGantt task "{id}" has the progress {progress}, which is not shown. Use a finite number from 0 to 100, or omit it.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST083

**Warning:** GhostGantt baseline invalid

GhostGantt task "{id}" has a baseline that is not shown. Use a milestone, or a span whose finish is not before its start.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST084

**Warning:** GhostGantt column left out

GhostGantt leaves out a column with the ID "{id}". Give each column an ID of its own, and use the text 'dependencies' only for the built-in column.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST085

**Warning:** GhostGantt row window without a limited height

GhostGantt mounted {count} rows although it has a rowWindow, because nothing limits its height. Give the chart a max-block-size. Without the recipe, give it to its [data-part="view"], with overflow: auto.

Related: [./components/gantt.md#long-charts](./components/gantt.md#long-charts)

## GHOST086

**Warning:** GhostGantt row window added later

GhostGantt got its rowWindow after the first render, so it still mounts every row. Pass rowWindow from the start, or change the key of the chart with it.

Related: [./components/gantt.md#long-charts](./components/gantt.md#long-charts)

<!-- Reserved range GHOST087–GHOST096: GhostBoard -->

## GHOST087

**Warning:** GhostBoard lanes without cardLane

GhostBoard has lanes but no cardLane, so it cannot tell which lane a card is in and shows no lanes. Pass card-lane, a function that returns the lane ID of a card.

Related: [./components/board.md](./components/board.md)

## GHOST088

**Warning:** GhostBoard card without a known lane

GhostBoard cardLane returned {lane} for card "{id}", which names no lane in lanes, so the card and others like it are not rendered. Add a lane for such cards, for example "No team".

Related: [./components/board.md](./components/board.md)

<!-- Reserved range GHOST097–GHOST111: GhostScheduler -->

## GHOST097

**Warning:** GhostScheduler without an accessible name

GhostScheduler has neither aria-label nor aria-labelledby. Name the scheduler; the name goes to the timeline grid or the agenda region, and the element named by aria-labelledby is the heading focus returns to when the timeline is empty.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST098

**Warning:** Duplicate GhostScheduler event ID

GhostScheduler has more than one event with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are not rendered.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST099

**Warning:** GhostScheduler event ends before it starts

GhostScheduler event "{id}" has an end that is not after its start, so it is not rendered. end is exclusive and must be after start.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST100

**Warning:** GhostScheduler range ends before it starts

GhostScheduler range ends at {end}, which is not after its start {start}. No timeline or agenda days are rendered; the empty slot shows instead.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST101

**Warning:** Unknown GhostScheduler time zone

GhostScheduler timeZone "{timeZone}" is not a zone Intl accepts, so times are shown in UTC and the zone label says so. Pass an IANA zone ID such as America/Chicago.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST102

**Warning:** Editable GhostScheduler event without requestReschedule

GhostScheduler event "{id}" sets editable: true, but requestReschedule is not bound, so no event offers Reschedule. Bind requestReschedule to make events reschedulable.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST103

**Warning:** GhostScheduler time parser and formatter not paired

GhostScheduler received {supplied} without {missing}. Supply parseTime and formatTime together so the Start time the editor writes can always be read back.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST104

**Warning:** GhostScheduler Start time stays English

GhostScheduler locale "{locale}" is not English, but parseTime and formatTime are not supplied, so the editor's Start time field reads and writes English times such as 9:30 AM. Supply both for this locale.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST105

**Warning:** Accepted GhostScheduler move did not change the records

GhostScheduler accepted a reschedule of event "{id}", but after the next update its start and end are unchanged. Apply the move to events before or in the same tick as resolving { status: 'accepted' }.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST106

**Warning:** GhostScheduler requestReschedule failed

GhostScheduler requestReschedule for event "{id}" {problem}. The move is treated as rejected with messages.requestFailed. Return { status: 'accepted' }, { status: 'rejected', message } or { status: 'canceled' }.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST107

**Warning:** GhostScheduler countsAsOverlap threw

GhostScheduler countsAsOverlap threw ({error}). A pair it throws for counts as overlapping. Later errors in the same layout are not logged.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST108

**Warning:** GhostScheduler countsAsOverlap did not return a boolean

GhostScheduler countsAsOverlap returned {answer}. Only false removes an overlap, so the pair counts as overlapping. Return true or false, and do not make the function async.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST109

**Warning:** GhostScheduler eventAttrs name dropped

GhostScheduler eventAttrs returned "{name}", which it does not accept. Return class and your own data-* names, such as data-resource; the scheduler keeps its own data-* names, and style, ARIA attributes and listeners are never taken.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST110

**Warning:** GhostScheduler eventAttrs threw

GhostScheduler eventAttrs threw for event "{id}" ({error}). The event renders without those attributes. Later errors are not logged.

Related: [./components/scheduler.md](./components/scheduler.md)

## GHOST111

**Warning:** GhostScheduler shaded interval ends too early

GhostScheduler left out the shaded interval "{label}" ({start} to {end}), because its end is not after its start. Supply an end instant after the start.

Related: [./components/scheduler.md](./components/scheduler.md)

<!-- Reserved range GHOST112–GHOST121: GhostLineChart -->

## GHOST112

**Warning:** Duplicate GhostLineChart key

GhostLineChart has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST113

**Warning:** Duplicate GhostLineChart value

GhostLineChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST114

**Warning:** GhostLineChart value dropped

GhostLineChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and the observation shows as missing ("No data").

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST115

**Warning:** GhostLineChart value outside yDomain

GhostLineChart series "{series}" has the value {value} at point "{point}", outside yDomain [{low}, {high}]. It is drawn clipped at the plot edge with data-clipped; its cell name and table text still state the value. Only the first such value is reported.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST116

**Warning:** GhostLineChart yDomain cannot be used

GhostLineChart yDomain [{low}, {high}] is not two finite numbers with the first below the second, so the automatic domain is used.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST117

**Warning:** GhostLineChart reference line dropped

GhostLineChart referenceLines[{position}] has {problem}, so it is dropped: the line is not drawn and is not in the summary or the table caption.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST118

**Warning:** GhostLineChart reference line outside yDomain

GhostLineChart reference line "{label}" at {value} is outside yDomain [{low}, {high}], so it is not drawn; the summary and the table caption still state it. Only the first such line is reported.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST119

**Warning:** GhostLineChart point positions unusable

GhostLineChart pointPosition returned a value for point "{key}" that is not a finite number greater than the one before it, so all points are evenly spaced. Sort the points by position, and give each one a position of its own. Only the first such point is reported.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST120

**Warning:** GhostLineChart area without zero

GhostLineChart yDomain [{low}, {high}] leaves zero out, so area draws no fill: a fill shows how far a value is above or below zero. Include zero in yDomain, or remove area.

Related: [./components/line-chart.md](./components/line-chart.md)

## GHOST121

**Warning:** GhostLineChart reference band or marked point dropped

GhostLineChart {prop}[{position}] has {problem}, so it is dropped: it is not drawn and is not in the summary or the table caption.

Related: [./components/line-chart.md](./components/line-chart.md)

<!-- Reserved range GHOST122–GHOST122: GhostTabs -->

## GHOST122

**Warning:** Attributes passed to GhostTabs are dropped

GhostTabs renders no element, so the attributes passed to it ({attributes}) are dropped. Put class, style, and other attributes on GhostTabsList, or on a wrapper element around GhostTabs.

Related: [./components/tabs.md](./components/tabs.md)

<!-- Reserved range GHOST123–GHOST123: GhostPortal -->

## GHOST123

**Warning:** GhostPortal target not found

GhostPortal found no element for the selector "{target}", so its content renders inline. A selector target must be in the document when the portal renders: render it earlier, set defer for a target later in the same tree, or pass the element instead.

Related: [./components/portal.md](./components/portal.md)

<!-- Reserved range GHOST124–GHOST124: Renderless compound roots -->

## GHOST124

**Warning:** Attributes passed to a root that renders no element are dropped

{component} renders no element, so the attributes passed to it ({attributes}) are dropped. Put class, style, and other attributes on {parts}, or on a wrapper element around {component}.

Related: [./themes/default.md#scoped-styles-and-wrapper-roots](./themes/default.md#scoped-styles-and-wrapper-roots)

<!-- Reserved range GHOST125–GHOST127: GhostField -->

## GHOST126

**Warning:** GhostField shows a part twice

GhostField already renders a {part} because of its {prop} prop, so the {part} inside it repeats the text. Remove one of the two.

Related: [./components/field.md#label-the-control](./components/field.md#label-the-control)

## GHOST127

**Warning:** GhostField label names no control

GhostField with label "{label}" contains no element with its control ID, so the label names nothing. Take control from the slot props and put v-bind="control" on the control.

Related: [./components/field.md#label-the-control](./components/field.md#label-the-control)

<!-- Reserved range GHOST136–GHOST137: GhostDiff -->

## GHOST136

**Warning:** Invalid GhostDiff contextLines

GhostDiff contextLines is {value}, so 3 is used. Pass a whole number of 0 or more, or Infinity to show every line.

Related: [./components/diff.md](./components/diff.md)

## GHOST137

**Warning:** Invalid GhostDiff beforeStart or afterStart

GhostDiff {name} is {value}, which is not a whole number of 1 or more, so that side counts from 1.

Related: [./components/diff.md#excerpts](./components/diff.md#excerpts)

<!-- Reserved range GHOST140–GHOST140: GhostNavigationShell -->

## GHOST140

**Warning:** GhostNavigationShell breakpoint is not valid

GhostNavigationShell cannot use "{breakpoint}" as a breakpoint, so it switches at md (48rem). Pass md, lg, or a length in px, rem or em such as 900px.

Related: [./components/navigation-shell.md#choose-a-breakpoint](./components/navigation-shell.md#choose-a-breakpoint)

<!-- Reserved range GHOST150–GHOST159: GhostBarChart -->

## GHOST150

**Warning:** Duplicate GhostBarChart key

GhostBarChart has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST151

**Warning:** Duplicate GhostBarChart value

GhostBarChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST152

**Warning:** GhostBarChart value dropped

GhostBarChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST153

**Warning:** GhostBarChart bar outside valueDomain

GhostBarChart draws series "{series}" cut off at point "{point}": its value {value} stacks past valueDomain [{low}, {high}]. Its cell name and table text still state the value. Only the first cut-off bar is reported.

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST154

**Warning:** GhostBarChart valueDomain cannot be used

GhostBarChart valueDomain [{low}, {high}] is not two finite numbers in ascending order that include 0, so the automatic domain is used. Bars start at zero, so a range without it would misstate their length.

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST155

**Warning:** GhostBarChart fill patterns repeat

GhostBarChart has {count} fill patterns, and series "{series}" repeats one. Use at most {count} series, or set pattern on the series, so that each can be matched to the legend without color.

Related: [./components/bar-chart.md](./components/bar-chart.md)

## GHOST156

**Warning:** GhostBarChart valueDomain ignored

GhostBarChart ignores valueDomain in the percent layout, whose axis always runs from 0% to 100%. Bind valueDomain only for the other layouts.

Related: [./components/bar-chart.md#layouts](./components/bar-chart.md#layouts)

## GHOST157

**Warning:** GhostBarChart cannot draw shares

GhostBarChart draws no bar for point "{point}" in the percent layout: series "{series}" is negative there ({value}), and a part of a whole cannot be. Use the stacked or grouped layout. Only the first such point is reported.

Related: [./components/bar-chart.md#layouts](./components/bar-chart.md#layouts)

## GHOST158

**Warning:** GhostBarChart reference line or band dropped

GhostBarChart {prop}[{position}] has {problem}, so it is dropped: it is not drawn and is not in the summary or the table caption.

Related: [./components/bar-chart.md#reference-lines](./components/bar-chart.md#reference-lines)

## GHOST159

**Warning:** GhostBarChart reference line outside the range

GhostBarChart reference line "{label}" at {value} is outside the fixed range [{low}, {high}], so it is not drawn; the summary and the table caption still state it. In the percent layout, values are shares from 0 to 1. Only the first such line is reported.

Related: [./components/bar-chart.md#reference-lines](./components/bar-chart.md#reference-lines)

<!-- Reserved range GHOST160–GHOST160: Shared hover triggers -->

## GHOST160

**Warning:** Several triggers in one root without triggerValue

{component} has more than one trigger, and at least one has no triggerValue, so the content cannot tell which trigger it is about. Give every trigger in the root a triggerValue, or give each trigger its own {component}.

Related: [./components/hover-card.md#shared](./components/hover-card.md#shared)

<!-- Reserved range GHOST161–GHOST161: GhostButton -->

## GHOST161

**Warning:** GhostButton without an accessible name

GhostButton has no accessible name, so screen readers announce it only as a button: {markup} Put text in the default slot. For an icon-only button, pass aria-label or add GhostVisuallyHidden text next to the icon; content with aria-hidden="true" does not count.

Related: [./components/button.md#icon-only-actions](./components/button.md#icon-only-actions)

<!-- Reserved range GHOST162–GHOST166: GhostDataGrid -->

## GHOST162

**Warning:** GhostDataGrid column with both controls and editable

GhostDataGrid column "{column}" sets controls and editable. A cell with controls has no text editor, so editable is ignored. Remove one of them.

Related: [./components/data-grid.md#cell-controls](./components/data-grid.md#cell-controls)

## GHOST163

**Warning:** GhostDataGrid control without controlTabindex

GhostDataGrid column "{column}" renders a control that Tab reaches while its cell or header is not entered, so the grid is more than one Tab stop. Bind context.controlTabindex as tabindex on every control in it.

Related: [./components/data-grid.md#cell-controls](./components/data-grid.md#cell-controls)

## GHOST164

**Warning:** GhostDataGrid row window without a height

GhostDataGrid mounted {count} rows although it has a rowWindow, because nothing limits the height of the element that scrolls. Give it a block-size or max-block-size through viewportAttrs.

Related: [./components/data-grid.md#long-grids](./components/data-grid.md#long-grids)

## GHOST165

**Warning:** GhostDataGrid row height differs from rowHeight

A row of GhostDataGrid is {measured}px tall, but the rowHeight of its rowWindow is {expected}. Make every row exactly that tall in CSS, without wrapping, or set rowHeightMode to "measured".

Related: [./components/data-grid.md#long-grids](./components/data-grid.md#long-grids)

## GHOST166

**Warning:** GhostDataGrid row window changed later

GhostDataGrid got another rowWindow after its first render and ignores it. Pass the same one from the start, or change the key of the grid with it.

Related: [./components/data-grid.md#long-grids](./components/data-grid.md#long-grids)

<!-- Reserved range GHOST170–GHOST179: Form and date components -->

## GHOST170

**Warning:** GhostInputGroup without its control

GhostInputGroup has no element with the control ID "{id}", so its text does not describe the input and pressing the group does not focus it. Add v-slot="control" to the group and v-bind="control" to the input inside it.

Related: [./components/input-group.md#basic-use](./components/input-group.md#basic-use)

## GHOST171

**Warning:** GhostPinInput length out of range

GhostPinInput got length {length} and uses {used}. Pass an integer from 1 to 12. Use GhostInput for a longer code.

Related: [./components/pin-input.md#api](./components/pin-input.md#api)

## GHOST172

**Warning:** GhostFieldset without a name

GhostFieldset "{id}" has no legend, so screen readers do not say what its fields belong to. Fill the legend slot, or pass aria-label or aria-labelledby.

Related: [./components/fieldset.md#name-the-group](./components/fieldset.md#name-the-group)

## GHOST173

**Warning:** GhostFormErrorSummary in a form context made by hand

GhostFormErrorSummary renders nothing here, because the form context it found does not come from GhostForm or useGhostForm. Put it inside one of those.

Related: [./components/form-error-summary.md#basic-use](./components/form-error-summary.md#basic-use)

## GHOST174

**Warning:** GhostFormErrorSummary entry without a control to focus

GhostFormErrorSummary found no enabled, visible control for "{path}" after its entry was pressed. Show the field in a select handler. If that takes longer than one update, call preventDefault() in it and focusItem("{path}") once the field is there.

Related: [./components/form-error-summary.md#fields-that-are-not-shown](./components/form-error-summary.md#fields-that-are-not-shown)

## GHOST175

**Warning:** GhostTimePicker misconfigured

GhostTimePicker accepts no time and does not open its list: {problem}. Make a value with new Time(9, 30) or parseTime("09:30"), both exported from @ghostvue/vue.

Related: [./components/time-picker.md#api](./components/time-picker.md#api)

## GHOST176

**Warning:** Repeated time without a choice

{time} occurs twice on this date, because clocks go back, and GhostDateTimePicker has no GhostDateTimePickerOccurrence to ask which one is meant. The time cannot be committed. Add the part after the time field. If your own control uses the occurrences and chooseOccurrence slot props, ignore this warning.

Related: [./components/date-time-picker.md#clock-changes](./components/date-time-picker.md#clock-changes)

## GHOST177

**Warning:** GhostDateTimePicker misconfigured

GhostDateTimePicker accepts no value and opens no popup: {problem}. Make a value with parseDateTime() or parseZonedDateTime(), both exported from @ghostvue/vue.

Related: [./components/date-time-picker.md#api](./components/date-time-picker.md#api)

<!-- Reserved range GHOST180–GHOST189: AI chat components -->

## GHOST180

**Warning:** GhostCitation address is not linked

GhostCitation {index} has an href that is not a web address, so it renders as text: {href} Pass an http: or https: address, a relative address, or a fragment such as #source-1.

Related: [./components/citation.md#addresses](./components/citation.md#addresses)

## GHOST181

**Warning:** GhostToolCall value cannot be shown

GhostToolCall "{name}" got an {prop} that cannot be written as text, so it shows messages.unreadable. Pass plain data: a string, or a value that JSON.stringify can write.

Related: [./components/tool-call.md#input-and-result](./components/tool-call.md#input-and-result)

## GHOST182

**Warning:** GhostPromptComposerInput without an accessible name

GhostPromptComposerInput has no accessible name. Pass aria-label or aria-labelledby, or give it an id and a label element. A placeholder does not count.

Related: [./components/prompt-composer.md#name-the-input](./components/prompt-composer.md#name-the-input)

<!-- Reserved range GHOST190–GHOST209: Choice and editing components -->

## GHOST190

**Warning:** GhostTagGroup without an accessible name

GhostTagGroup has no accessible name, so screen readers announce an unnamed list. Pass aria-label, or aria-labelledby with the id of a visible heading or label.

Related: [./components/tag.md#keyboard-and-screen-readers](./components/tag.md#keyboard-and-screen-readers)

## GHOST191

**Warning:** GhostColorSwatch color was not applied

GhostColorSwatch did not apply the color {color}. It accepts one CSS color or var(--name): ASCII letters, digits, spaces and # % . , / ( ) + - * _, with balanced parentheses and without url(), image() or image-set(). Check that the value is not empty and holds only the color.

Related: [./components/color-swatch.md#accepted-colors](./components/color-swatch.md#accepted-colors)

## GHOST192

**Warning:** GhostRating max is not usable

GhostRating received max="{max}" and uses 5. Pass a whole number from 1 to 10.

Related: [./components/rating.md#number-of-steps](./components/rating.md#number-of-steps)

## GHOST193

**Warning:** GhostRating value has no step

GhostRating shows no score for the value {value}, because a person can only choose whole steps from 1 to {max}. To show an average such as 3.5, set readonly, and use a second GhostRating to collect a new score. Pass null when there is no score yet.

Related: [./components/rating.md#show-an-average](./components/rating.md#show-an-average)

## GHOST194

**Warning:** Repeated GhostTransfer item value

GhostTransfer received more than one item with the value "{value}" and shows only the first. Give every item its own value.

Related: [./components/transfer.md#items](./components/transfer.md#items)

## GHOST195

**Warning:** GhostMentionInput received its own value

GhostMentionInput ignores {props}. The text belongs to GhostMention: put v-model or defaultValue there.

Related: [./components/mention.md#text](./components/mention.md#text)

## GHOST196

**Warning:** Repeated GhostTreeSelect item value

GhostTreeSelect found more than one item with the value "{value}" and shows only the first. Values must be unique in the whole tree, so use a path when an item appears under several parents.

Related: [./components/tree-select.md#items](./components/tree-select.md#items)

## GHOST197

**Warning:** GhostColorPicker value is not a hex color

GhostColorPicker shows no color for the value {value}. It takes hex colors with 3, 4, 6 or 8 digits, such as "#1d4ed8", or null.

Related: [./components/color-picker.md#values](./components/color-picker.md#values)

## GHOST198

**Warning:** GhostColorPicker swatch is not a hex color

GhostColorPicker left out the swatch "{label}", because {value} is not a hex color such as "#1d4ed8".

Related: [./components/color-picker.md#swatches](./components/color-picker.md#swatches)

<!-- Reserved range GHOST210–GHOST229: Layout and feedback components -->

## GHOST210

**Warning:** GhostMeter without an accessible name

GhostMeter has no accessible name, so a value such as "94%" is announced without what it measures. Pass aria-labelledby with the id of visible text, or aria-label.

Related: [./components/meter.md#name](./components/meter.md#name)

## GHOST211

**Warning:** GhostMeter numbers cannot be used

GhostMeter cannot use its input: {problems}. Without a usable value, min and max it renders an empty track that assistive technology skips; a threshold is ignored. When a measurement can be missing, render your own text instead of the meter.

Related: [./components/meter.md#missing-values](./components/meter.md#missing-values)

## GHOST212

**Warning:** GhostAvatarGroup without an accessible name

GhostAvatarGroup has no accessible name, so its list of people is announced without what they belong to. Pass aria-labelledby with the id of a visible heading, or aria-label.

Related: [./components/avatar-group.md#accessibility](./components/avatar-group.md#accessibility)

## GHOST213

**Warning:** GhostAvatarGroup max cannot be used

GhostAvatarGroup max is {max}, which is not a count, so every avatar is shown. Pass 0 or a positive number, or omit max to show everyone.

Related: [./components/avatar-group.md#project-members](./components/avatar-group.md#project-members)

## GHOST214

**Warning:** Duplicate GhostAvatarGroup item id

GhostAvatarGroup has more than one item with the id "{id}". Give every person a unique, stable id; with duplicates, an avatar can show the wrong person after the list changes.

Related: [./components/avatar-group.md#project-members](./components/avatar-group.md#project-members)

## GHOST215

**Warning:** GhostAlertDialog action failed

The action of GhostAlertDialog threw or rejected, so the dialog shows messages.failed and stays open. This is reported in development only; to report it in production, catch it in the action and throw it again. The error: {error}

Related: [./components/alert-dialog.md#failure](./components/alert-dialog.md#failure)

## GHOST216

**Warning:** GhostSplitter size is not a percent

GhostSplitter received the size {size}. Use a finite number from 0 to 100. A value outside that range is clamped, and one that is not a number falls back to defaultSize and then to 50. Check sizes that come from storage.

Related: [./components/splitter.md#saving](./components/splitter.md#saving)

## GHOST217

**Warning:** GhostSplitter part missing

GhostSplitter needs a start panel, a handle and an end panel. Missing: {parts}.

Related: [./components/splitter.md#basic-use](./components/splitter.md#basic-use)

## GHOST218

**Warning:** GhostSplitterHandle has no name

GhostSplitterHandle has no accessible name. Pass aria-label or aria-labelledby that says what it resizes, such as "File tree width".

Related: [./components/splitter.md#accessibility](./components/splitter.md#accessibility)

## GHOST219

**Warning:** GhostCarousel slide value repeated

GhostCarousel received two slides with the value {value}. Give every slide a value of its own. Only the first one is shown.

Related: [./components/carousel.md#basic-use](./components/carousel.md#basic-use)

## GHOST220

**Warning:** GhostCarousel autoplay too fast

GhostCarousel received autoplay={autoplay}. Use at least 5000 milliseconds per slide, because few slides can be read in less, or false. A value that is not above 0 turns autoplay off.

Related: [./components/carousel.md#autoplay](./components/carousel.md#autoplay)

## GHOST221

**Warning:** GhostCarousel has no name

GhostCarousel has no accessible name. Pass aria-label or aria-labelledby that says what it shows, such as "Photos of the apartment".

Related: [./components/carousel.md#accessibility](./components/carousel.md#accessibility)

## GHOST222

**Warning:** GhostNavigationMenu has no name

This page has more than one navigation landmark, and GhostNavigationMenu has no accessible name to tell them apart. Pass aria-label or aria-labelledby, such as "Main".

Related: [./components/navigation-menu.md#accessibility](./components/navigation-menu.md#accessibility)

## GHOST223

**Warning:** GhostNavigationMenuTrigger without content

The GhostNavigationMenuItem with the value {value} has a trigger but no GhostNavigationMenuContent, so the button opens nothing. Add the content after the trigger, or use a link instead of the trigger.

Related: [./components/navigation-menu.md#basic-use](./components/navigation-menu.md#basic-use)

## GHOST224

**Warning:** GhostNavigationMenuItem value missing or repeated

A GhostNavigationMenuItem with a trigger has the value {value}, which is missing or used twice. Give each of these items a value of its own. Without one its panel does not open, and of two with the same value only the first does.

Related: [./components/navigation-menu.md#basic-use](./components/navigation-menu.md#basic-use)

## GHOST225

**Warning:** GhostTour without steps

GhostTour is open but steps is empty, so nothing is shown. Open the tour once its steps are loaded.

Related: [./components/tour.md#basic-use](./components/tour.md#basic-use)

## GHOST226

**Warning:** GhostTour step value repeated

GhostTour has more than one step with the value {value}, and shows only the first of them. Give each step a value of its own.

Related: [./components/tour.md#basic-use](./components/tour.md#basic-use)

## GHOST227

**Warning:** GhostTour target is not a valid selector

The GhostTour target {selector} is not a valid selector, so its step is shown in the middle of the screen. Correct the selector, or pass a function that returns the element.

Related: [./components/tour.md#targets](./components/tour.md#targets)

<!-- Reserved range GHOST230–GHOST231: useGhostHotkeys -->

## GHOST230

**Warning:** Hotkey that can never answer

useGhostHotkeys cannot read the keys {keys}. {hint}

Related: [./hotkeys.md#keys](./hotkeys.md#keys)

## GHOST231

**Warning:** Two hotkeys with the same claim to a key press

Several active useGhostHotkeys shortcuts use the keys {keys} and nothing but their order decides which one answers. Give one of them a within element, disable one, or change its keys.

Related: [./hotkeys.md#one-handler](./hotkeys.md#one-handler)

<!-- Reserved range GHOST232–GHOST259: Small and single-purpose charts -->

## GHOST232

**Warning:** GhostBulletChart ignores part of its data

GhostBulletChart ignores {issue}.

Related: [./components/bullet-chart.md#data](./components/bullet-chart.md#data)

## GHOST233

**Warning:** GhostBulletChart amount beyond max

The {amount} of GhostBulletChart is above max ({max}), which is the end of its scale, so the bar cannot show it. The table still states it. Raise max, or leave it out so that the scale fits the data. To compare with a limit, pass the limit as target.

Related: [./components/bullet-chart.md#scale](./components/bullet-chart.md#scale)

## GHOST234

**Warning:** GhostBulletChart cannot draw a negative segment

GhostBulletChart draws no bar, because segment "{key}" is negative and lengths would no longer add up to the total. Only the first such segment is reported.

Related: [./components/bullet-chart.md#data](./components/bullet-chart.md#data)

## GHOST235

**Warning:** GhostPieChart ignores part of its data

GhostPieChart ignores {issue}.

Related: [./components/pie-chart.md#data](./components/pie-chart.md#data)

## GHOST236

**Warning:** GhostPieChart cannot draw a negative slice

GhostPieChart draws no slices and states no shares, because slice "{key}" is negative and cannot be a part of a whole. Only the first such slice is reported. For amounts below 0, use GhostBarChart.

Related: [./components/pie-chart.md#data](./components/pie-chart.md#data)

## GHOST237

**Warning:** GhostPieChart repeats its patterns

GhostPieChart has {count} slices and six fill patterns, so some slices look alike without color. Group the smallest parts, or use GhostBarChart with one row for each part.

Related: [./components/pie-chart.md#pie-or-bars](./components/pie-chart.md#pie-or-bars)

## GHOST238

**Warning:** GhostScatterChart ignores a duplicate key

GhostScatterChart ignores the second {kind} with the key "{key}". Keys must be unique: series in the chart, and points in their series.

Related: [./components/scatter-chart.md#data](./components/scatter-chart.md#data)

## GHOST239

**Warning:** GhostScatterChart leaves out a point

GhostScatterChart leaves out point "{point}" of series "{series}", because its x or y is not a finite number ({value}). Leave such records out yourself, and say next to the chart how many there are.

Related: [./components/scatter-chart.md#data](./components/scatter-chart.md#data)

## GHOST240

**Warning:** GhostScatterChart cannot use a size

GhostScatterChart shows no size for point "{point}" of series "{series}", because it is not a finite number of 0 or more ({value}).

Related: [./components/scatter-chart.md#data](./components/scatter-chart.md#data)

## GHOST241

**Warning:** GhostScatterChart has too much data

GhostScatterChart has {points} points in {series} series. It is made for up to 500 points in up to 8 series. Show fewer, or count them in GhostHeatmap.

Related: [./components/scatter-chart.md#how-many-points](./components/scatter-chart.md#how-many-points)

## GHOST242

**Warning:** GhostScatterChart cannot use a fixed domain

GhostScatterChart ignores {prop} [{low}, {high}] and fits the range to the points. A domain is two finite numbers, the lower one first.

Related: [./components/scatter-chart.md#fixed-ranges](./components/scatter-chart.md#fixed-ranges)

## GHOST243

**Warning:** Duplicate GhostComboChart key

GhostComboChart has more than one {kind} with the key "{key}". Keys must be unique, also across bars and lines; the first occurrence is used and later ones are dropped.

Related: [./components/combo-chart.md#data](./components/combo-chart.md#data)

## GHOST244

**Warning:** Duplicate GhostComboChart value

GhostComboChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.

Related: [./components/combo-chart.md#data](./components/combo-chart.md#data)

## GHOST245

**Warning:** GhostComboChart value dropped

GhostComboChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").

Related: [./components/combo-chart.md#data](./components/combo-chart.md#data)

## GHOST246

**Warning:** GhostComboChart value outside its axis domain

GhostComboChart draws series "{series}" cut off at point "{point}": its value {value} is past the domain [{low}, {high}] of its axis. Its cell name and table text still state the value. Only the first such value of each axis is reported.

Related: [./components/combo-chart.md#axes](./components/combo-chart.md#axes)

## GHOST247

**Warning:** GhostComboChart domain cannot be used

GhostComboChart axis domain [{low}, {high}] is not two finite numbers in ascending order that include 0, so the automatic domain is used. Bars start at zero, and both axes have it at the same height.

Related: [./components/combo-chart.md#axes](./components/combo-chart.md#axes)

## GHOST248

**Warning:** GhostComboChart extends a fixed domain

GhostComboChart draws the domain of {axis} as [{low}, {high}], because the zeros of both axes stand at the same height. Give both domains the same shares below and above 0 to keep them as they are.

Related: [./components/combo-chart.md#axes](./components/combo-chart.md#axes)

## GHOST249

**Warning:** GhostComboChart axis without a title

GhostComboChart has two value axes, and {axis} has no label. Readers need the title to see which axis a series uses.

Related: [./components/combo-chart.md#axes](./components/combo-chart.md#axes)

## GHOST250

**Warning:** Duplicate GhostHeatmap key

GhostHeatmap has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.

Related: [./components/heatmap.md#data](./components/heatmap.md#data)

## GHOST251

**Warning:** Duplicate GhostHeatmap value

GhostHeatmap series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.

Related: [./components/heatmap.md#data](./components/heatmap.md#data)

## GHOST252

**Warning:** GhostHeatmap value dropped

GhostHeatmap series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").

Related: [./components/heatmap.md#data](./components/heatmap.md#data)

## GHOST253

**Warning:** GhostHeatmap valueDomain cannot be used

GhostHeatmap valueDomain [{low}, {high}] is not two finite numbers in ascending order, so the levels cover the smallest to the largest value.

Related: [./components/heatmap.md#levels](./components/heatmap.md#levels)

## GHOST254

**Warning:** GhostHeatmap thresholds cannot be used

GhostHeatmap thresholds {thresholds} are not one to four finite numbers in ascending order, so even steps are used.

Related: [./components/heatmap.md#levels](./components/heatmap.md#levels)

## GHOST255

**Warning:** GhostHeatmap has too many cells

GhostHeatmap renders {count} cells. It is made for up to {limit}: group the points or the series, or show fewer of them.

Related: [./components/heatmap.md#data](./components/heatmap.md#data)

## GHOST256

**Warning:** Chart has too many values

{component} draws {count} values. It is made for up to {limit}: pass weekly or monthly values instead of daily ones, or fewer series.

Related: [./components/line-chart.md#performance](./components/line-chart.md#performance)

## GHOST257

**Warning:** GhostSparkline value is not a finite number

GhostSparkline values[{position}] is {value}, which is not a finite number, so it is treated as missing. Pass null for a missing value. Only the first such value is reported.

Related: [./components/sparkline.md#missing-values](./components/sparkline.md#missing-values)

## GHOST258

**Warning:** GhostSparkline valueDomain ignored

GhostSparkline ignores valueDomain [{domain}]: both ends must be finite numbers, and the first must be below the second.

Related: [./components/sparkline.md#compare](./components/sparkline.md#compare)

<!-- Reserved range GHOST260–GHOST260: GhostTree -->

## GHOST260

**Warning:** checkable on a GhostTree for one item

GhostTree ignores checkable without selectionMode="multiple", because checkboxes choose any number of items. Set selection-mode="multiple", or remove checkable.

Related: [./components/tree.md#checkbox-rows](./components/tree.md#checkbox-rows)

<!-- Reserved range GHOST265–GHOST269: GhostCodeBlock parts and GhostDiff -->

## GHOST265

**Warning:** GhostCodeLines outside a GhostCodeBlock

GhostCodeLines shows the lines of the GhostCodeBlock around it, and there is none, so it renders nothing. Put it in the default slot of a GhostCodeBlock.

Related: [./components/code-block.md#line-numbers](./components/code-block.md#line-numbers)

## GHOST266

**Warning:** Invalid GhostCodeLines startLine

GhostCodeLines startLine is {value}, which is not a whole number of 0 or more, so the lines count from 1.

Related: [./components/code-block.md#line-numbers](./components/code-block.md#line-numbers)

## GHOST267

**Warning:** GhostDiff with both texts and hunks

GhostDiff got hunks together with before or after, so it shows the hunks. Pass either the two texts or hunks.

Related: [./components/diff.md#hunks](./components/diff.md#hunks)

## GHOST268

**Warning:** Invalid GhostDiff hunks

GhostDiff hunks[{index}] does not fit the hunks before it: it is out of order, overlaps, starts below 1, or skips a different number of lines on each side. Its lines are shown without a marker before them. Check beforeStart and afterStart.

Related: [./components/diff.md#hunks](./components/diff.md#hunks)

## GHOST269

**Warning:** GhostDiff without an input

GhostDiff needs before and after, or hunks. A missing text counts as empty, so this looks like a new, deleted or unchanged file. Render a placeholder until the data has loaded.

Related: [./components/diff.md#themed-use](./components/diff.md#themed-use)

<!-- Reserved range GHOST270–GHOST270: GhostInteractiveSurface -->

## GHOST270

**Warning:** Multiple GhostInteractiveSurface showcases

GhostInteractiveSurface uses the first showcase. Choose only one of holographic, x-ray and deep-space. Accents still apply.

Related: [./components/interactive-surface.md#combining-effects](./components/interactive-surface.md#combining-effects)

<!-- Reserved range GHOST275–GHOST279: GhostCombobox -->

## GHOST275

**Warning:** GhostComboboxVirtualOptions without a scrolling list

GhostComboboxVirtualOptions mounted all {count} options, because no element around it scrolls. Give GhostComboboxContent a limited height and overflow: auto.

Related: [./components/combobox.md#very-long-lists](./components/combobox.md#very-long-lists)

## GHOST276

**Warning:** Duplicate value in a long GhostCombobox list

GhostCombobox has more than one option with the value "{value}". Highlight, position and label belong to one of them. Give every option in the combobox its own value.

Related: [./components/combobox.md#very-long-lists](./components/combobox.md#very-long-lists)

<!-- Reserved range GHOST280–GHOST284: GhostTree -->

## GHOST280

**Warning:** GhostTreeVirtualItems without a scrolling tree

GhostTreeVirtualItems mounted all {count} rows, because no element around it scrolls. Give GhostTree, or an element around it, a limited height and overflow: auto.

Related: [./components/tree.md#very-long-trees](./components/tree.md#very-long-trees)

## GHOST281

**Warning:** Duplicate value in GhostTreeVirtualItems

GhostTreeVirtualItems has more than one item with the value "{value}". Only the first one is shown. Give every item in the tree its own value.

Related: [./components/tree.md#very-long-trees](./components/tree.md#very-long-trees)

## GHOST282

**Warning:** Other items beside GhostTreeVirtualItems

GhostTreeVirtualItems is not the only content of its GhostTree. The keys and the Tab stop cannot follow items from two places. Put every item in items, and remove the GhostTreeItem or second GhostTreeVirtualItems beside it.

Related: [./components/tree.md#very-long-trees](./components/tree.md#very-long-trees)

<!-- Reserved range GHOST285–GHOST289: GhostScheduler -->

## GHOST285

**Warning:** GhostScheduler event without a known resource

GhostScheduler does not show the event "{id}", because `eventResource` gives it a resource that is not in `resources`. Add the resource, or one named "Unassigned" that `eventResource` returns for such events.

Related: [./components/scheduler.md#resources](./components/scheduler.md#resources)

## GHOST286

**Warning:** GhostScheduler resources without eventResource

GhostScheduler ignores `resources`, because `eventResource` is not set. Supply a function that returns the resource ID of an event.

Related: [./components/scheduler.md#resources](./components/scheduler.md#resources)

## GHOST287

**Warning:** GhostScheduler all-day event ends before it starts

GhostScheduler leaves out the all-day event "{id}", because its end is before its start. Both dates are included, so an event of one day has the same start and end.

Related: [./components/scheduler.md#all-day](./components/scheduler.md#all-day)

<!-- Reserved range GHOST290–GHOST294: GhostInlineAlert -->

## GHOST290

**Warning:** GhostInlineAlert content outside its named slots

GhostInlineAlert does not show content outside its named slots. Put the text in <template #message>, a heading in <template #title> and buttons in <template #actions>.

Related: [./components/inline-alert.md#named-slots](./components/inline-alert.md#named-slots)

## GHOST291

**Warning:** GhostInlineAlert without a title or a message

GhostInlineAlert has neither a #title nor a #message slot, so it says nothing. Put the text in <template #message>. A title attribute is not shown as a heading: use <template #title>.

Related: [./components/inline-alert.md#named-slots](./components/inline-alert.md#named-slots)

<!-- Reserved range GHOST295–GHOST299: GhostButton -->

## GHOST295

**Warning:** Link attributes on GhostButton

GhostButton received {attributes}, but it always renders a native button, so it is not a link and nothing navigates. For a link that looks like a button, use GhostLink with appearance="button" and pass as, href or to there.

Related: [./components/button.md#links](./components/button.md#links)

<!-- Reserved range GHOST300–GHOST304: GhostSelect -->

## GHOST300

**Warning:** Raw value shown for a lazy GhostSelect list

GhostSelectValue shows the value "{value}", because its lazy list has no options before it first opens. Pass getLabel to GhostSelect and return a label for this value, or give GhostSelectValue a default slot with the label.

Related: [./components/select.md#lazy](./components/select.md#lazy)

<!-- Reserved range GHOST305–GHOST309: Features of GhostGantt and GhostScheduler -->

## GHOST305

**Warning:** Second feature of a kind left out

{component} leaves out the second {feature} in its features, because it uses one of each kind.

Related: [./components/gantt.md](./components/gantt.md)

## GHOST306

**Warning:** Feature is in use by another chart

{component} leaves out the feature that {feature} returned, because another chart uses it. Call {feature} once for each chart.

Related: [./components/gantt.md](./components/gantt.md)

<!-- Reserved range GHOST310–GHOST319: GhostGantt -->

## GHOST310

**Warning:** GhostGanttRoot without a GhostGanttTable

GhostGanttRoot has no GhostGanttTable inside, so its tasks have no text and no keys for people who use a keyboard or a screen reader. Put one in the GhostGanttView. To show only the chart, keep it and set split to 0.

Related: [./components/gantt.md#parts](./components/gantt.md#parts)

## GHOST311

**Warning:** Feature needs requestChange

{feature} does nothing, because GhostGantt has no requestChange to send its changes to. Pass requestChange, or leave the feature out.

Related: [./components/gantt.md#changes](./components/gantt.md#changes)

## GHOST312

**Warning:** Link handles without another way to add a link

GhostGantt has link-handles, but no column to write links in, so people who cannot drag cannot add one. Add ganttPredecessorsColumn to the table, or a form of your own that adds links.

Related: [./components/gantt.md#draw-links](./components/gantt.md#draw-links)

## GHOST313

**Warning:** request without requestChange

GhostGantt got a request, but has no requestChange to send it to, so nothing happened. Pass requestChange.

Related: [./components/gantt.md#changes](./components/gantt.md#changes)

## GHOST314

**Error:** requestChange gave no outcome

requestChange of GhostGantt {problem} for "{action}", so the chart treats the change as rejected. Return { status: "accepted" }, { status: "rejected", message } or { status: "canceled" }.

Related: [./components/gantt.md#changes](./components/gantt.md#changes)

## GHOST315

**Warning:** Accepted change is not in the data

requestChange of GhostGantt accepted "{action}", but the tasks have the same values as before, so the chart went back to them. Update the data before you return the outcome.

Related: [./components/gantt.md#changes](./components/gantt.md#changes)

<!-- Reserved range GHOST320–GHOST329: Parts of GhostScheduler -->

## GHOST320

**Warning:** Two views in one GhostSchedulerRoot

GhostSchedulerRoot shows its first view, "{first}", and leaves out "{second}", because the focus, the keys and the messages belong to one view at a time. Render one of them, or give each its own root.

Related: [./components/scheduler.md#parts](./components/scheduler.md#parts)

## GHOST321

**Warning:** Nothing edits an event of GhostSchedulerRoot

Reschedule did nothing, because GhostSchedulerRoot has no GhostSchedulerEditor and nothing read `editing`. Add the editor, or show your own form while `editing` of `useGhostScheduler()` has an ID.

Related: [./components/scheduler.md#own-editor](./components/scheduler.md#own-editor)

## GHOST322

**Warning:** The rows of GhostScheduler need a feature and resources

{component} {effect}, because the view `rows` needs `useGhostSchedulerRows()` in `features` from the first render on, and `resources` with `eventResource`.

Related: [./components/scheduler.md#rows](./components/scheduler.md#rows)

## GHOST323

**Warning:** A GhostScheduler resource has an unusable parentId

The resource "{id}" is shown without a group, because its `parentId` is not the ID of another resource, or leads back to itself. Correct it or leave it out.

Related: [./components/scheduler.md#groups](./components/scheduler.md#groups)

## GHOST324

**Warning:** checkReschedule returned an empty text

`checkReschedule` of GhostScheduler returned an empty text, which allows the change. Return a sentence to refuse it, or `undefined` to allow it.

Related: [./components/scheduler.md#check-a-change](./components/scheduler.md#check-a-change)

## Retired codes

These numbers remain reserved and must not be reassigned.

### GHOST125

Versions before 0.9.0 log it for a label attribute on GhostField, which had no label prop. Put the text in a GhostFieldLabel there, or update.

