import { deliverGhostDiagnostic } from './ghost-diagnostic'
import { recordXrayDiagnostic } from './xray-bridge'

export type GhostCodeLevel = 'warn' | 'error'

export interface GhostCodeEntry {
  readonly level: GhostCodeLevel
  readonly title: string
  /**
   * Runtime message. `{name}` placeholders are replaced by `logGhostCode`
   * replacements; unknown placeholders are left unchanged.
   */
  readonly message: string
  /** Page that explains the cause, relative to `docs/warnings.md`. */
  readonly relatedDocs: string
}

export interface RetiredGhostCodeEntry {
  readonly reason: string
}

/** Public page of the diagnostic catalog, with one heading for each code. */
export const GHOST_CODE_DOCS_URL = 'https://ghostvue.dev/warnings'

/**
 * Assigned development diagnostic codes. Keys are stable public identifiers and
 * must never be reused. Retire a code in `retiredGhostCodes` instead of deleting
 * it.
 *
 * Codes above `LAST_UNRESERVED_GHOST_CODE` sit in one block per reserved range,
 * each opened by a `// Reserved range GHOSTaaa–GHOSTbbb: Owner` line in range
 * order. The PR that reserves a range adds its empty block, so a branch adds
 * codes inside its own block and never next to another range's additions. That
 * keeps parallel branches from conflicting when they merge master.
 */
export const ghostCodes = {
  GHOST001: {
    level: 'warn',
    title: 'Controlled and uncontrolled state mixed',
    message:
      'A component switched from {from} to {to}. Pass the value prop for the lifetime of the instance, or omit it and use default*.',
    relatedDocs: './architecture/component-state.md',
  },
  GHOST002: {
    level: 'warn',
    title: 'Dialog content missing accessible name',
    message:
      'GhostDialogContent, GhostDrawerContent, and GhostCommandPaletteContent require an accessible name. Render GhostDialogTitle, GhostDrawerTitle, or GhostCommandPaletteTitle inside the content, or pass aria-label or aria-labelledby.',
    relatedDocs: './components/dialog.md',
  },
  GHOST003: {
    level: 'warn',
    title: 'Alert dialog missing description',
    message:
      'GhostDialogContent or GhostDrawerContent with role="alertdialog" should provide a description. Render GhostDialogDescription or GhostDrawerDescription inside the content, or pass aria-describedby.',
    relatedDocs: './components/dialog.md',
  },
  GHOST004: {
    level: 'warn',
    title: 'DatePicker format callback threw',
    message:
      'The GhostDatePicker format callback threw for {date}. The input shows the ISO YYYY-MM-DD text instead. Make format synchronous, pure, and total for valid CalendarDate values.',
    relatedDocs: './components/date-picker.md',
  },
  GHOST005: {
    level: 'warn',
    title: 'Deprecated API used',
    message:
      '{api} is deprecated since {since} and will be removed in {removal}. {migration}',
    relatedDocs: './standards/component-stability.md',
  },
  GHOST006: {
    level: 'warn',
    title: 'Toast created during server rendering',
    message:
      'toast() ran during server-side rendering and was ignored. The server never queues toasts; call toast() from client code such as onMounted or an event handler.',
    relatedDocs: './components/toast.md',
  },
  GHOST007: {
    level: 'warn',
    title: 'Toast duration ignored',
    message:
      'duration is ignored on toast "{id}" because error toasts persist until dismissed. Remove duration, or use another type.',
    relatedDocs: './components/toast.md',
  },
  GHOST008: {
    level: 'warn',
    title: 'Invalid toast option',
    message:
      '{option} {value} is invalid; expected {expected}. Using {fallback} instead.',
    relatedDocs: './components/toast.md',
  },
  GHOST009: {
    level: 'warn',
    title: 'Toast id uses the reserved prefix',
    message:
      'Toast id "{id}" starts with the generated-id prefix "{prefix}". It is treated as an update of an existing toast only; omit id for a generated one or choose another explicit id.',
    relatedDocs: './components/toast.md',
  },
  GHOST010: {
    level: 'warn',
    title: 'Many toasts waiting',
    message:
      '{count} toasts are waiting behind the visible stack. Check for runaway toast() calls, and reuse an id to update a toast in place.',
    relatedDocs: './components/toast.md',
  },
  GHOST011: {
    level: 'warn',
    title: 'Toast without a title',
    message:
      'toast() and update() need a non-empty title. The {call} call was ignored.',
    relatedDocs: './components/toast.md',
  },
  GHOST012: {
    level: 'warn',
    title: 'Duplicate command palette item id',
    message:
      'Two GhostCommandPaletteItem components in one palette use the id "{id}". Give every command a unique, stable id; duplicates share one highlight and registry entry.',
    relatedDocs: './components/command-palette.md',
  },
  GHOST013: {
    level: 'warn',
    title: 'Duplicate scroll spy target',
    message:
      'Two GhostScrollSpyLink components in one GhostScrollSpy use the target "{target}". Each section id should appear once. Duplicate registrations resolve to the first enabled link in DOM order.',
    relatedDocs: './components/scroll-spy.md',
  },
  GHOST014: {
    level: 'warn',
    title: 'GhostPresence surface not resolved',
    message:
      'GhostPresence closed without a resolved surface element, so it unmounted immediately without an exit animation. When the default slot renders a fragment, several roots, or a GhostPortal/Teleport wrapper, bind :ref="setElement" (plus data-state and inert) on the animated element.',
    relatedDocs: './components/presence.md',
  },
  GHOST015: {
    level: 'warn',
    title: 'External form attribute ignored in GhostCheckboxGroup',
    message:
      'GhostCheckboxGroup does not support an external form attribute on {target}. Place the group inside its ancestor form instead; the form attribute was omitted so submission and reset stay aligned.',
    relatedDocs: './components/checkbox-group.md',
  },
  GHOST016: {
    level: 'warn',
    title: 'Checkbox member model prop ignored',
    message:
      'GhostCheckbox with value "{value}" inside GhostCheckboxGroup ignores {prop}. Bind v-model or defaultValue on GhostCheckboxGroup instead.',
    relatedDocs: './components/checkbox-group.md',
  },
  GHOST017: {
    level: 'warn',
    title: 'Checkbox member name overridden by group',
    message:
      'GhostCheckbox with value "{value}" passed name="{itemName}", which differs from GhostCheckboxGroup name="{groupName}". Using the group name.',
    relatedDocs: './components/checkbox-group.md',
  },
  GHOST018: {
    level: 'warn',
    title: 'Duplicate checkbox group option value',
    message:
      'Two GhostCheckbox members in one GhostCheckboxGroup share the value "{value}". Give every member a unique value.',
    relatedDocs: './components/checkbox-group.md',
  },
  GHOST019: {
    level: 'warn',
    title: 'GhostSelect multiple mode changed after setup',
    message:
      'GhostSelect "multiple" was read at setup as {initial} and changed to {next}. Keep the mode fixed for the lifetime of the instance.',
    relatedDocs: './components/select.md',
  },
  GHOST020: {
    level: 'warn',
    title: 'GhostDataGrid without an accessible name',
    message:
      'GhostDataGrid has neither aria-label nor aria-labelledby. Name the grid so screen readers announce what it contains.',
    relatedDocs: './components/data-grid.md',
  },
  GHOST021: {
    level: 'warn',
    title: 'Duplicate GhostDataGrid row or column ID',
    message:
      'GhostDataGrid has more than one {axis} with the ID "{id}". IDs must be unique; the first occurrence keeps focus and edits, and behavior with duplicates is unsupported.',
    relatedDocs: './components/data-grid.md',
  },
  GHOST022: {
    level: 'warn',
    title: 'More than one GhostDataGrid row header column',
    message:
      'GhostDataGrid columns "{first}" and "{other}" both set rowHeader. Only the first is rendered as the row header.',
    relatedDocs: './components/data-grid.md',
  },
  GHOST023: {
    level: 'warn',
    title: 'GhostDataGrid editors share one name',
    message:
      'GhostDataGrid column "{column}" is editable, but the grid has no rowHeader column and the column has no editorLabel, so editors in different rows share the name "{header}". Add a rowHeader column or an editorLabel.',
    relatedDocs: './components/data-grid.md',
  },
  GHOST024: {
    level: 'warn',
    title: 'Empty GhostDataGrid without an empty slot',
    message:
      'GhostDataGrid has no data cells and no #empty slot. Provide empty-state content so the focusable empty grid explains why it is empty.',
    relatedDocs: './components/data-grid.md',
  },
  GHOST025: {
    level: 'warn',
    title: 'GhostStepper without steps',
    message:
      'GhostStepper has no steps, but its current value is "{value}". Pass the ordered steps array. An uncontrolled stepper with no defaultValue stays silent while its steps load.',
    relatedDocs: './components/stepper.md',
  },
  GHOST026: {
    level: 'warn',
    title: 'Duplicate GhostStepper step value',
    message:
      'GhostStepper has more than one step with the value "{value}". Values must be unique; the first step with that value is used for the current step and for moves.',
    relatedDocs: './components/stepper.md',
  },
  GHOST027: {
    level: 'warn',
    title: 'GhostStepper value matches no step',
    message:
      'GhostStepper value "{value}" matches no step, so no step is current. Set the value to a step that exists; the stepper does not repair it.',
    relatedDocs: './components/stepper.md',
  },
  GHOST028: {
    level: 'warn',
    title: 'stickToBottom ignored on a horizontal GhostScrollArea',
    message:
      'GhostScrollArea has stickToBottom with orientation="horizontal". Stick-to-bottom follows the bottom of a vertical scroller only, so it is ignored. Use orientation="vertical" or "both", or remove stickToBottom.',
    relatedDocs: './components/scroll-area.md',
  },
  GHOST029: {
    level: 'warn',
    title: 'submitOnEnter without a form',
    message:
      'GhostTextarea has submitOnEnter but no form owner, so Enter inserts a newline instead of submitting. Place the textarea inside a form element or GhostForm, or remove submitOnEnter.',
    relatedDocs: './components/textarea.md',
  },
  GHOST030: {
    level: 'warn',
    title: 'GhostListbox without an accessible name',
    message:
      'GhostListbox has neither aria-label nor aria-labelledby. Name the listbox so screen readers announce what its options are.',
    relatedDocs: './components/listbox.md',
  },
  GHOST031: {
    level: 'warn',
    title: 'Duplicate GhostListbox option value',
    message:
      'More than one GhostListboxOption in one GhostListbox has the value "{value}". Values must be unique; the first option in rendered order owns the value and the others cannot be selected.',
    relatedDocs: './components/listbox.md',
  },
  GHOST032: {
    level: 'warn',
    title: 'GhostListboxGroup without a label',
    message:
      'GhostListboxGroup has no GhostListboxLabel and no aria-label or aria-labelledby. Render a GhostListboxLabel inside the group, or pass aria-label.',
    relatedDocs: './components/listbox.md',
  },
  GHOST033: {
    level: 'warn',
    title: 'GhostListboxGroup inside a list element',
    message:
      'GhostListboxGroup is inside a GhostListbox rendered as a {tag} element, which would put a div directly inside a list. Use the default div root for grouped listboxes.',
    relatedDocs: './components/listbox.md',
  },
  GHOST034: {
    level: 'warn',
    title: 'GhostListbox multiple mode changed after setup',
    message:
      'GhostListbox "multiple" was read at setup as {initial} and changed to {next}. The change is ignored; keep the mode fixed for the lifetime of the instance.',
    relatedDocs: './components/listbox.md',
  },
  GHOST035: {
    level: 'warn',
    title: 'GhostCodeBlock slot contains a pre element',
    message:
      "GhostCodeBlock found a pre element inside its code part. The default slot is phrasing content inside the component's own pre and code elements, so render highlighter output without its wrapper (for example Shiki with structure: 'inline').",
    relatedDocs: './components/code-block.md',
  },
  GHOST036: {
    level: 'warn',
    title: 'Invalid GhostCodeBlock foldLines',
    message:
      'GhostCodeBlock foldLines is {value}, which is not a positive integer, so the fold is disabled. Pass a whole number of lines greater than 0, or omit foldLines.',
    relatedDocs: './components/code-block.md',
  },
  GHOST037: {
    level: 'warn',
    title: 'GhostListbox selectionFollowsFocus with multiple',
    message:
      'GhostListbox selectionFollowsFocus applies to single selection only and is ignored with multiple. Remove it, or use Shift with the arrow keys to extend a multiple selection.',
    relatedDocs: './components/listbox.md',
  },
  GHOST038: {
    level: 'warn',
    title: 'GhostListbox inside a self-focused context menu trigger',
    message:
      'GhostListbox is inside a GhostContextMenuTrigger with focusTarget="self", which takes focus away from the option the user opened the menu on. Set focus-target="descendant" on the trigger.',
    relatedDocs: './components/listbox.md',
  },
  GHOST039: {
    level: 'warn',
    title: 'Query builder field set up incorrectly',
    message: 'Query builder field {field}: {problem}. {consequence}',
    relatedDocs: './components/query-builder.md#issue-report',
  },
  GHOST040: {
    level: 'warn',
    title: 'Query builder edit ignored',
    message: 'useGhostQueryBuilder {method}("{id}") did nothing: {reason}.',
    relatedDocs: './components/query-builder.md#use-ghost-query-builder',
  },
  GHOST041: {
    level: 'error',
    title: 'Query builder createId returned an unusable id',
    message:
      'createId("{kind}") returned {id}, which is empty, "root", or already used in the draft. The builder used "{replacement}" instead. Return a unique, non-empty string for every call.',
    relatedDocs: './components/query-builder.md#api',
  },
  GHOST042: {
    level: 'warn',
    title: 'Query builder default expression malformed',
    message:
      'defaultExpression could not be read ({reason}). The builder starts with an empty filter. Check the saved filter with validateQueryExpression before passing it.',
    relatedDocs: './components/query-builder.md#restore',
  },
  GHOST043: {
    level: 'warn',
    title: 'GhostQueryBuilder without an accessible name',
    message:
      'GhostQueryBuilder has neither aria-label nor aria-labelledby. Name the builder, for example with the id of the visible heading "Issue filter".',
    relatedDocs: './components/query-builder.md',
  },
  GHOST044: {
    level: 'warn',
    title: 'DataTable query selection unavailable',
    message: 'GhostDataTable query selection: {problem}. {consequence}',
    relatedDocs: './components/data-table.md',
  },
  GHOST045: {
    level: 'warn',
    title: 'GhostGantt without an accessible name',
    message:
      'GhostGantt has neither aria-label nor aria-labelledby. Name the chart; the element named by aria-labelledby is also where focus goes when the last row is removed.',
    relatedDocs: './components/gantt.md',
  },
  GHOST046: {
    level: 'warn',
    title: 'Duplicate GhostGantt ID',
    message:
      'GhostGantt has more than one {kind} with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are ignored.',
    relatedDocs: './components/gantt.md',
  },
  GHOST047: {
    level: 'warn',
    title: 'GhostGantt parentId cannot be used',
    message:
      'GhostGantt task "{id}" has parentId "{parentId}", which {problem}. The row renders at the root. Fix the parentId or set it to null.',
    relatedDocs: './components/gantt.md',
  },
  GHOST048: {
    level: 'warn',
    title: 'GhostGantt span finishes before it starts',
    message:
      'GhostGantt task "{id}" has a span whose finish is before its start, so it renders as not scheduled. finish is inclusive and must be on or after start.',
    relatedDocs: './components/gantt.md',
  },
  GHOST049: {
    level: 'warn',
    title: 'GhostGantt range finishes before it starts',
    message:
      'GhostGantt range runs from {start} to {finish}, which is backwards, so no timeline is rendered. range.finish is inclusive and must be on or after range.start.',
    relatedDocs: './components/gantt.md',
  },
  GHOST050: {
    level: 'warn',
    title: 'Empty GhostGantt without an empty slot',
    message:
      'GhostGantt has no tasks and no empty slot, so the focused chart has nothing to describe it. Provide an empty slot that says why the schedule is empty.',
    relatedDocs: './components/gantt.md',
  },
  GHOST051: {
    level: 'warn',
    title: 'GhostBoard without an accessible name',
    message:
      'GhostBoard has neither aria-label nor aria-labelledby. Name the board; the name goes to its scroll region, which is focusable so keyboard users can scroll it.',
    relatedDocs: './components/board.md',
  },
  GHOST052: {
    level: 'warn',
    title: 'Duplicate GhostBoard ID',
    message:
      'GhostBoard has more than one {kind} with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are not rendered.',
    relatedDocs: './components/board.md',
  },
  GHOST053: {
    level: 'warn',
    title: 'GhostBoard card in an unknown column',
    message:
      'GhostBoard card "{id}" has columnId "{columnId}", which names no column in columns, so the card is not rendered.',
    relatedDocs: './components/board.md',
  },
  GHOST054: {
    level: 'warn',
    title: 'Movable GhostBoard card without requestMove',
    message:
      'GhostBoard card "{id}" sets movable: true, but requestMove is not bound, so no card offers Move to…. Bind requestMove to make the board movable.',
    relatedDocs: './components/board.md',
  },
  GHOST055: {
    level: 'warn',
    title: 'Accepted GhostBoard move did not change the records',
    message:
      'GhostBoard accepted a move of card "{id}", but after the next update the card is still where it was. Apply the move to cards before or in the same tick as resolving { status: \'accepted\' }.',
    relatedDocs: './components/board.md',
  },
  GHOST056: {
    level: 'warn',
    title: 'GhostBoard requestMove failed',
    message:
      "GhostBoard requestMove for card \"{id}\" {problem}. The move is treated as rejected with messages.moveFailed. Return { status: 'accepted' } or { status: 'rejected', message }.",
    relatedDocs: './components/board.md',
  },
  // Reserved range GHOST057–GHOST076: GhostDataTable
  GHOST057: {
    level: 'warn',
    title: 'GhostDataTableViewport without an accessible name',
    message:
      'GhostDataTableViewport has no label or labelledby, and its GhostDataTable has neither ariaLabel nor ariaLabelledby. Name the table or the viewport; the name goes to the focusable scroll region.',
    relatedDocs: './components/data-table.md',
  },
  GHOST058: {
    level: 'warn',
    title: 'Invalid GhostDataTableViewport rowHeight',
    message:
      'GhostDataTableViewport rowHeight {value} is not a finite number of at least 1, so 1 is used. Pass the data-row block size in CSS pixels.',
    relatedDocs: './components/data-table.md',
  },
  GHOST059: {
    level: 'warn',
    title: 'GhostDataTableViewport has no bounded block size',
    message:
      'GhostDataTableViewport grew to fit its content, so it mounts every row ({count}). Give it a block-size, a max-block-size, or a bounded flex or grid track.',
    relatedDocs: './components/data-table.md',
  },
  GHOST060: {
    level: 'warn',
    title: 'Row height differs from rowHeight',
    message:
      'A mounted row of GhostDataTableViewport measures {measured}px, but rowHeight is {expected}px in fixed mode. Make rows exactly rowHeight tall (block-size, no wrapping, table-layout: fixed), or use rowHeightMode="measured".',
    relatedDocs: './components/data-table.md',
  },
  GHOST061: {
    level: 'warn',
    title: 'Virtualized table has spacing between rows',
    message:
      'The table inside GhostDataTableViewport uses border-collapse: separate with a block border-spacing of {spacing}, so spacer sizes drift from row positions. Use border-collapse: collapse, or a border-spacing with a block component of 0.',
    relatedDocs: './components/data-table.md',
  },
  GHOST062: {
    level: 'warn',
    title: 'Positive tabindex inside GhostDataTableViewport',
    message:
      '{element} inside GhostDataTableViewport has tabindex {tabIndex}. Positive tabindex is unsupported there: the element is reached only while its row is mounted. Use tabindex="0" or a native control, and order controls in the DOM.',
    relatedDocs: './components/data-table.md',
  },
  GHOST063: {
    level: 'warn',
    title: 'rowHasTabbable answered false for a row with a control',
    message:
      'Row "{rowId}" mounted with a tabbable control, but rowHasTabbable answered false for it, so Tab skips its controls while it is unmounted. Make rowHasTabbable answer true for every row that renders a control.',
    relatedDocs: './components/data-table.md',
  },
  GHOST064: {
    level: 'warn',
    title: 'Row gained a control after it was probed empty',
    message:
      'Row "{rowId}" mounted with a tabbable control after a Tab search recorded it as empty, so Tab skipped it while it was unmounted. Pass rowHasTabbable reading the same state, or call invalidateTabbableCache when that state changes.',
    relatedDocs: './components/data-table.md',
  },
  GHOST065: {
    level: 'warn',
    title: 'Tab search stopped before finding the next control',
    message:
      'A Tab search in GhostDataTableViewport {reason} without finding a control, so focus stayed where it was. {fix}',
    relatedDocs: './components/data-table.md',
  },
  GHOST066: {
    level: 'warn',
    title: 'More rows mounted than the virtual window',
    message:
      "GhostDataTableViewport has {mounted} data rows mounted but its window holds {expected}. Render virtualItems from the viewport's slot instead of rows.",
    relatedDocs: './components/data-table.md',
  },
  GHOST067: {
    level: 'warn',
    title: 'footerRowCount does not match the rendered footer',
    message:
      'GhostDataTableViewport footerRowCount is {expected}, but the table renders {actual} footer rows, so aria-rowcount and footer aria-rowindex are wrong. Pass the number of tfoot rows.',
    relatedDocs: './components/data-table.md',
  },
  GHOST068: {
    level: 'warn',
    title: 'GhostDataTableViewport in a vertical writing mode',
    message:
      'GhostDataTableViewport has writing-mode: {writingMode}. Row virtualization measures and scrolls the vertical axis only, so rows mount in the wrong places. Use writing-mode: horizontal-tb on the viewport, or leave the table unvirtualized.',
    relatedDocs: './components/data-table.md',
  },
  GHOST069: {
    level: 'warn',
    title: 'GhostTable containHorizontal inside GhostDataTableViewport',
    message:
      'The table inside GhostDataTableViewport is wrapped in its own GhostTable scroll container (containHorizontal), which adds a second scroll region and Tab stop. Remove containHorizontal: the viewport already scrolls both axes.',
    relatedDocs: './components/data-table.md',
  },
  GHOST070: {
    level: 'warn',
    title: 'GhostDataTablePreset scroll member called without virtualization',
    message:
      'GhostDataTablePreset {member}() was called, but the preset has no virtualization prop, so it has no scroll container: the call does nothing (getScrollOffset returns 0, scrollToRow returns false). Set virtualization, or scroll the page or the ancestor that scrolls the table.',
    relatedDocs: './components/data-table.md',
  },
  GHOST071: {
    level: 'warn',
    title: 'Focus catcher missing from a standalone virtualized table',
    message:
      'useGhostDataTableVirtualizer needs <span v-bind="focusCatcherProps" /> as the last child of the element bound with viewportProps, after the table. Without it, Shift+Tab from the control after the table lands on a mounted row in the middle of the table instead of the last row.',
    relatedDocs: './components/data-table.md',
  },
  GHOST072: {
    level: 'warn',
    title: 'GhostDataTableColumnResizer outside a column header',
    message:
      'The GhostDataTableColumnResizer for column "{columnId}" is not inside an element with data-column-id, so it cannot read the width of any column. Put it in the headerControl slot of GhostDataTableTable or GhostDataTablePreset, or set data-column-id on each header cell of your own table.',
    relatedDocs: './components/data-table.md#column-widths-and-pins',
  },
  GHOST073: {
    level: 'warn',
    title: 'More than one GhostDataTable row header column',
    message:
      'GhostDataTable columns "{first}" and "{other}" both set rowHeader. Only the first is rendered as the row header.',
    relatedDocs: './components/data-table.md#row-headers',
  },
  // Reserved range GHOST077–GHOST086: GhostGantt
  GHOST077: {
    level: 'warn',
    title: 'GhostGantt taskAttrs name dropped',
    message:
      'GhostGantt taskAttrs returned "{name}", which it does not accept. Return class and your own data-* names, such as data-status; the chart keeps its own data-* names, and style, ARIA attributes and listeners are never taken.',
    relatedDocs: './components/gantt.md',
  },
  GHOST078: {
    level: 'warn',
    title: 'GhostGantt taskAttrs threw',
    message:
      'GhostGantt taskAttrs threw for task "{id}" ({error}). The row renders without those attributes. Later errors are not logged.',
    relatedDocs: './components/gantt.md',
  },
  GHOST079: {
    level: 'warn',
    title: 'GhostGantt dependency type unknown',
    message:
      'GhostGantt dependency "{id}" has the type "{type}", so it is not shown. Use "finish-to-start", "start-to-start", "finish-to-finish" or "start-to-finish".',
    relatedDocs: './components/gantt.md',
  },
  GHOST080: {
    level: 'warn',
    title: 'GhostGantt dependency lag invalid',
    message:
      'GhostGantt dependency "{id}" has lagDays {lagDays}, which counts as 0. Use a whole number of days: positive for lag, negative for lead.',
    relatedDocs: './components/gantt.md',
  },
  GHOST081: {
    level: 'warn',
    title: 'GhostGantt isNonWorkingDay threw',
    message:
      'GhostGantt isNonWorkingDay threw ({error}). That date counts as worked. Later errors are not logged.',
    relatedDocs: './components/gantt.md',
  },
  GHOST082: {
    level: 'warn',
    title: 'GhostGantt progress invalid',
    message:
      'GhostGantt task "{id}" has the progress {progress}, which is not shown. Use a finite number from 0 to 100, or omit it.',
    relatedDocs: './components/gantt.md',
  },
  GHOST083: {
    level: 'warn',
    title: 'GhostGantt baseline invalid',
    message:
      'GhostGantt task "{id}" has a baseline that is not shown. Use a milestone, or a span whose finish is not before its start.',
    relatedDocs: './components/gantt.md',
  },
  GHOST084: {
    level: 'warn',
    title: 'GhostGantt column left out',
    message:
      'GhostGantt leaves out a column with the ID "{id}". Give each column an ID of its own, and use the text \'dependencies\' only for the built-in column.',
    relatedDocs: './components/gantt.md',
  },
  GHOST085: {
    level: 'warn',
    title: 'GhostGantt row window without a limited height',
    message:
      'GhostGantt mounted {count} rows although it has a rowWindow, because nothing limits its height. Give the chart a max-block-size. Without the recipe, give it to its [data-part="view"], with overflow: auto.',
    relatedDocs: './components/gantt.md#long-charts',
  },
  GHOST086: {
    level: 'warn',
    title: 'GhostGantt row window added later',
    message:
      'GhostGantt got its rowWindow after the first render, so it still mounts every row. Pass rowWindow from the start, or change the key of the chart with it.',
    relatedDocs: './components/gantt.md#long-charts',
  },
  // Reserved range GHOST087–GHOST096: GhostBoard
  GHOST087: {
    level: 'warn',
    title: 'GhostBoard lanes without cardLane',
    message:
      'GhostBoard has lanes but no cardLane, so it cannot tell which lane a card is in and shows no lanes. Pass card-lane, a function that returns the lane ID of a card.',
    relatedDocs: './components/board.md',
  },
  GHOST088: {
    level: 'warn',
    title: 'GhostBoard card without a known lane',
    message:
      'GhostBoard cardLane returned {lane} for card "{id}", which names no lane in lanes, so the card and others like it are not rendered. Add a lane for such cards, for example "No team".',
    relatedDocs: './components/board.md',
  },
  // Reserved range GHOST097–GHOST111: GhostScheduler
  GHOST097: {
    level: 'warn',
    title: 'GhostScheduler without an accessible name',
    message:
      'GhostScheduler has neither aria-label nor aria-labelledby. Name the scheduler; the name goes to the timeline grid or the agenda region, and the element named by aria-labelledby is the heading focus returns to when the timeline is empty.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST098: {
    level: 'warn',
    title: 'Duplicate GhostScheduler event ID',
    message:
      'GhostScheduler has more than one event with the ID "{id}". IDs must be unique; the first occurrence is used and later ones are not rendered.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST099: {
    level: 'warn',
    title: 'GhostScheduler event ends before it starts',
    message:
      'GhostScheduler event "{id}" has an end that is not after its start, so it is not rendered. end is exclusive and must be after start.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST100: {
    level: 'warn',
    title: 'GhostScheduler range ends before it starts',
    message:
      'GhostScheduler range ends at {end}, which is not after its start {start}. No timeline or agenda days are rendered; the empty slot shows instead.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST101: {
    level: 'warn',
    title: 'Unknown GhostScheduler time zone',
    message:
      'GhostScheduler timeZone "{timeZone}" is not a zone Intl accepts, so times are shown in UTC and the zone label says so. Pass an IANA zone ID such as America/Chicago.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST102: {
    level: 'warn',
    title: 'Editable GhostScheduler event without requestReschedule',
    message:
      'GhostScheduler event "{id}" sets editable: true, but requestReschedule is not bound, so no event offers Reschedule. Bind requestReschedule to make events reschedulable.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST103: {
    level: 'warn',
    title: 'GhostScheduler time parser and formatter not paired',
    message:
      'GhostScheduler received {supplied} without {missing}. Supply parseTime and formatTime together so the Start time the editor writes can always be read back.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST104: {
    level: 'warn',
    title: 'GhostScheduler Start time stays English',
    message:
      'GhostScheduler locale "{locale}" is not English, but parseTime and formatTime are not supplied, so the editor\'s Start time field reads and writes English times such as 9:30 AM. Supply both for this locale.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST105: {
    level: 'warn',
    title: 'Accepted GhostScheduler move did not change the records',
    message:
      'GhostScheduler accepted a reschedule of event "{id}", but after the next update its start and end are unchanged. Apply the move to events before or in the same tick as resolving { status: \'accepted\' }.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST106: {
    level: 'warn',
    title: 'GhostScheduler requestReschedule failed',
    message:
      "GhostScheduler requestReschedule for event \"{id}\" {problem}. The move is treated as rejected with messages.requestFailed. Return { status: 'accepted' }, { status: 'rejected', message } or { status: 'canceled' }.",
    relatedDocs: './components/scheduler.md',
  },
  GHOST107: {
    level: 'warn',
    title: 'GhostScheduler countsAsOverlap threw',
    message:
      'GhostScheduler countsAsOverlap threw ({error}). A pair it throws for counts as overlapping. Later errors in the same layout are not logged.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST108: {
    level: 'warn',
    title: 'GhostScheduler countsAsOverlap did not return a boolean',
    message:
      'GhostScheduler countsAsOverlap returned {answer}. Only false removes an overlap, so the pair counts as overlapping. Return true or false, and do not make the function async.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST109: {
    level: 'warn',
    title: 'GhostScheduler eventAttrs name dropped',
    message:
      'GhostScheduler eventAttrs returned "{name}", which it does not accept. Return class and your own data-* names, such as data-resource; the scheduler keeps its own data-* names, and style, ARIA attributes and listeners are never taken.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST110: {
    level: 'warn',
    title: 'GhostScheduler eventAttrs threw',
    message:
      'GhostScheduler eventAttrs threw for event "{id}" ({error}). The event renders without those attributes. Later errors are not logged.',
    relatedDocs: './components/scheduler.md',
  },
  GHOST111: {
    level: 'warn',
    title: 'GhostScheduler shaded interval ends too early',
    message:
      'GhostScheduler left out the shaded interval "{label}" ({start} to {end}), because its end is not after its start. Supply an end instant after the start.',
    relatedDocs: './components/scheduler.md',
  },
  // Reserved range GHOST112–GHOST121: GhostLineChart
  GHOST112: {
    level: 'warn',
    title: 'Duplicate GhostLineChart key',
    message:
      'GhostLineChart has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST113: {
    level: 'warn',
    title: 'Duplicate GhostLineChart value',
    message:
      'GhostLineChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST114: {
    level: 'warn',
    title: 'GhostLineChart value dropped',
    message:
      'GhostLineChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and the observation shows as missing ("No data").',
    relatedDocs: './components/line-chart.md',
  },
  GHOST115: {
    level: 'warn',
    title: 'GhostLineChart value outside yDomain',
    message:
      'GhostLineChart series "{series}" has the value {value} at point "{point}", outside yDomain [{low}, {high}]. It is drawn clipped at the plot edge with data-clipped; its cell name and table text still state the value. Only the first such value is reported.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST116: {
    level: 'warn',
    title: 'GhostLineChart yDomain cannot be used',
    message:
      'GhostLineChart yDomain [{low}, {high}] is not two finite numbers with the first below the second, so the automatic domain is used.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST117: {
    level: 'warn',
    title: 'GhostLineChart reference line dropped',
    message:
      'GhostLineChart referenceLines[{position}] has {problem}, so it is dropped: the line is not drawn and is not in the summary or the table caption.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST118: {
    level: 'warn',
    title: 'GhostLineChart reference line outside yDomain',
    message:
      'GhostLineChart reference line "{label}" at {value} is outside yDomain [{low}, {high}], so it is not drawn; the summary and the table caption still state it. Only the first such line is reported.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST119: {
    level: 'warn',
    title: 'GhostLineChart point positions unusable',
    message:
      'GhostLineChart pointPosition returned a value for point "{key}" that is not a finite number greater than the one before it, so all points are evenly spaced. Sort the points by position, and give each one a position of its own. Only the first such point is reported.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST120: {
    level: 'warn',
    title: 'GhostLineChart area without zero',
    message:
      'GhostLineChart yDomain [{low}, {high}] leaves zero out, so area draws no fill: a fill shows how far a value is above or below zero. Include zero in yDomain, or remove area.',
    relatedDocs: './components/line-chart.md',
  },
  GHOST121: {
    level: 'warn',
    title: 'GhostLineChart reference band or marked point dropped',
    message:
      'GhostLineChart {prop}[{position}] has {problem}, so it is dropped: it is not drawn and is not in the summary or the table caption.',
    relatedDocs: './components/line-chart.md',
  },
  // Reserved range GHOST122–GHOST122: GhostTabs
  GHOST122: {
    level: 'warn',
    title: 'Attributes passed to GhostTabs are dropped',
    message:
      'GhostTabs renders no element, so the attributes passed to it ({attributes}) are dropped. Put class, style, and other attributes on GhostTabsList, or on a wrapper element around GhostTabs.',
    relatedDocs: './components/tabs.md',
  },
  // Reserved range GHOST123–GHOST123: GhostPortal
  GHOST123: {
    level: 'warn',
    title: 'GhostPortal target not found',
    message:
      'GhostPortal found no element for the selector "{target}", so its content renders inline. A selector target must be in the document when the portal renders: render it earlier, set defer for a target later in the same tree, or pass the element instead.',
    relatedDocs: './components/portal.md',
  },
  // Reserved range GHOST124–GHOST124: Renderless compound roots
  GHOST124: {
    level: 'warn',
    title: 'Attributes passed to a root that renders no element are dropped',
    message:
      '{component} renders no element, so the attributes passed to it ({attributes}) are dropped. Put class, style, and other attributes on {parts}, or on a wrapper element around {component}.',
    relatedDocs: './themes/default.md#scoped-styles-and-wrapper-roots',
  },
  // Reserved range GHOST125–GHOST127: GhostField
  GHOST126: {
    level: 'warn',
    title: 'GhostField shows a part twice',
    message:
      'GhostField already renders a {part} because of its {prop} prop, so the {part} inside it repeats the text. Remove one of the two.',
    relatedDocs: './components/field.md#label-the-control',
  },
  GHOST127: {
    level: 'warn',
    title: 'GhostField label names no control',
    message:
      'GhostField with label "{label}" contains no element with its control ID, so the label names nothing. Take control from the slot props and put v-bind="control" on the control.',
    relatedDocs: './components/field.md#label-the-control',
  },
  // Reserved range GHOST136–GHOST137: GhostDiff
  GHOST136: {
    level: 'warn',
    title: 'Invalid GhostDiff contextLines',
    message:
      'GhostDiff contextLines is {value}, so 3 is used. Pass a whole number of 0 or more, or Infinity to show every line.',
    relatedDocs: './components/diff.md',
  },
  GHOST137: {
    level: 'warn',
    title: 'Invalid GhostDiff beforeStart or afterStart',
    message:
      'GhostDiff {name} is {value}, which is not a whole number of 1 or more, so that side counts from 1.',
    relatedDocs: './components/diff.md#excerpts',
  },
  // Reserved range GHOST140–GHOST140: GhostNavigationShell
  GHOST140: {
    level: 'warn',
    title: 'GhostNavigationShell breakpoint is not valid',
    message:
      'GhostNavigationShell cannot use "{breakpoint}" as a breakpoint, so it switches at md (48rem). Pass md, lg, or a length in px, rem or em such as 900px.',
    relatedDocs: './components/navigation-shell.md#choose-a-breakpoint',
  },
  // Reserved range GHOST150–GHOST159: GhostBarChart
  GHOST150: {
    level: 'warn',
    title: 'Duplicate GhostBarChart key',
    message:
      'GhostBarChart has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST151: {
    level: 'warn',
    title: 'Duplicate GhostBarChart value',
    message:
      'GhostBarChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST152: {
    level: 'warn',
    title: 'GhostBarChart value dropped',
    message:
      'GhostBarChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST153: {
    level: 'warn',
    title: 'GhostBarChart bar outside valueDomain',
    message:
      'GhostBarChart draws series "{series}" cut off at point "{point}": its value {value} stacks past valueDomain [{low}, {high}]. Its cell name and table text still state the value. Only the first cut-off bar is reported.',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST154: {
    level: 'warn',
    title: 'GhostBarChart valueDomain cannot be used',
    message:
      'GhostBarChart valueDomain [{low}, {high}] is not two finite numbers in ascending order that include 0, so the automatic domain is used. Bars start at zero, so a range without it would misstate their length.',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST155: {
    level: 'warn',
    title: 'GhostBarChart fill patterns repeat',
    message:
      'GhostBarChart has {count} fill patterns, and series "{series}" repeats one. Use at most {count} series, or set pattern on the series, so that each can be matched to the legend without color.',
    relatedDocs: './components/bar-chart.md',
  },
  GHOST156: {
    level: 'warn',
    title: 'GhostBarChart valueDomain ignored',
    message:
      'GhostBarChart ignores valueDomain in the percent layout, whose axis always runs from 0% to 100%. Bind valueDomain only for the other layouts.',
    relatedDocs: './components/bar-chart.md#layouts',
  },
  GHOST157: {
    level: 'warn',
    title: 'GhostBarChart cannot draw shares',
    message:
      'GhostBarChart draws no bar for point "{point}" in the percent layout: series "{series}" is negative there ({value}), and a part of a whole cannot be. Use the stacked or grouped layout. Only the first such point is reported.',
    relatedDocs: './components/bar-chart.md#layouts',
  },
  GHOST158: {
    level: 'warn',
    title: 'GhostBarChart reference line or band dropped',
    message:
      'GhostBarChart {prop}[{position}] has {problem}, so it is dropped: it is not drawn and is not in the summary or the table caption.',
    relatedDocs: './components/bar-chart.md#reference-lines',
  },
  GHOST159: {
    level: 'warn',
    title: 'GhostBarChart reference line outside the range',
    message:
      'GhostBarChart reference line "{label}" at {value} is outside the fixed range [{low}, {high}], so it is not drawn; the summary and the table caption still state it. In the percent layout, values are shares from 0 to 1. Only the first such line is reported.',
    relatedDocs: './components/bar-chart.md#reference-lines',
  },
  // Reserved range GHOST160–GHOST160: Shared hover triggers
  GHOST160: {
    level: 'warn',
    title: 'Several triggers in one root without triggerValue',
    message:
      '{component} has more than one trigger, and at least one has no triggerValue, so the content cannot tell which trigger it is about. Give every trigger in the root a triggerValue, or give each trigger its own {component}.',
    relatedDocs: './components/hover-card.md#shared',
  },
  // Reserved range GHOST161–GHOST161: GhostButton
  GHOST161: {
    level: 'warn',
    title: 'GhostButton without an accessible name',
    message:
      'GhostButton has no accessible name, so screen readers announce it only as a button: {markup} Put text in the default slot. For an icon-only button, pass aria-label or add GhostVisuallyHidden text next to the icon; content with aria-hidden="true" does not count.',
    relatedDocs: './components/button.md#icon-only-actions',
  },
  // Reserved range GHOST162–GHOST166: GhostDataGrid
  GHOST162: {
    level: 'warn',
    title: 'GhostDataGrid column with both controls and editable',
    message:
      'GhostDataGrid column "{column}" sets controls and editable. A cell with controls has no text editor, so editable is ignored. Remove one of them.',
    relatedDocs: './components/data-grid.md#cell-controls',
  },
  GHOST163: {
    level: 'warn',
    title: 'GhostDataGrid control without controlTabindex',
    message:
      'GhostDataGrid column "{column}" renders a control that Tab reaches while its cell or header is not entered, so the grid is more than one Tab stop. Bind context.controlTabindex as tabindex on every control in it.',
    relatedDocs: './components/data-grid.md#cell-controls',
  },
  GHOST164: {
    level: 'warn',
    title: 'GhostDataGrid row window without a height',
    message:
      'GhostDataGrid mounted {count} rows although it has a rowWindow, because nothing limits the height of the element that scrolls. Give it a block-size or max-block-size through viewportAttrs.',
    relatedDocs: './components/data-grid.md#long-grids',
  },
  GHOST165: {
    level: 'warn',
    title: 'GhostDataGrid row height differs from rowHeight',
    message:
      'A row of GhostDataGrid is {measured}px tall, but the rowHeight of its rowWindow is {expected}. Make every row exactly that tall in CSS, without wrapping, or set rowHeightMode to "measured".',
    relatedDocs: './components/data-grid.md#long-grids',
  },
  GHOST166: {
    level: 'warn',
    title: 'GhostDataGrid row window changed later',
    message:
      'GhostDataGrid got another rowWindow after its first render and ignores it. Pass the same one from the start, or change the key of the grid with it.',
    relatedDocs: './components/data-grid.md#long-grids',
  },
  // Reserved range GHOST170–GHOST179: Form and date components
  GHOST170: {
    level: 'warn',
    title: 'GhostInputGroup without its control',
    message:
      'GhostInputGroup has no element with the control ID "{id}", so its text does not describe the input and pressing the group does not focus it. Add v-slot="control" to the group and v-bind="control" to the input inside it.',
    relatedDocs: './components/input-group.md#basic-use',
  },
  GHOST171: {
    level: 'warn',
    title: 'GhostPinInput length out of range',
    message:
      'GhostPinInput got length {length} and uses {used}. Pass an integer from 1 to 12. Use GhostInput for a longer code.',
    relatedDocs: './components/pin-input.md#api',
  },
  GHOST172: {
    level: 'warn',
    title: 'GhostFieldset without a name',
    message:
      'GhostFieldset "{id}" has no legend, so screen readers do not say what its fields belong to. Fill the legend slot, or pass aria-label or aria-labelledby.',
    relatedDocs: './components/fieldset.md#name-the-group',
  },
  GHOST173: {
    level: 'warn',
    title: 'GhostFormErrorSummary in a form context made by hand',
    message:
      'GhostFormErrorSummary renders nothing here, because the form context it found does not come from GhostForm or useGhostForm. Put it inside one of those.',
    relatedDocs: './components/form-error-summary.md#basic-use',
  },
  GHOST174: {
    level: 'warn',
    title: 'GhostFormErrorSummary entry without a control to focus',
    message:
      'GhostFormErrorSummary found no enabled, visible control for "{path}" after its entry was pressed. Show the field in a select handler. If that takes longer than one update, call preventDefault() in it and focusItem("{path}") once the field is there.',
    relatedDocs: './components/form-error-summary.md#fields-that-are-not-shown',
  },
  GHOST175: {
    level: 'warn',
    title: 'GhostTimePicker misconfigured',
    message:
      'GhostTimePicker accepts no time and does not open its list: {problem}. Make a value with new Time(9, 30) or parseTime("09:30"), both exported from @ghostvue/vue.',
    relatedDocs: './components/time-picker.md#api',
  },
  GHOST176: {
    level: 'warn',
    title: 'Repeated time without a choice',
    message:
      '{time} occurs twice on this date, because clocks go back, and GhostDateTimePicker has no GhostDateTimePickerOccurrence to ask which one is meant. The time cannot be committed. Add the part after the time field. If your own control uses the occurrences and chooseOccurrence slot props, ignore this warning.',
    relatedDocs: './components/date-time-picker.md#clock-changes',
  },
  GHOST177: {
    level: 'warn',
    title: 'GhostDateTimePicker misconfigured',
    message:
      'GhostDateTimePicker accepts no value and opens no popup: {problem}. Make a value with parseDateTime() or parseZonedDateTime(), both exported from @ghostvue/vue.',
    relatedDocs: './components/date-time-picker.md#api',
  },
  // Reserved range GHOST180–GHOST189: AI chat components
  GHOST180: {
    level: 'warn',
    title: 'GhostCitation address is not linked',
    message:
      'GhostCitation {index} has an href that is not a web address, so it renders as text: {href} Pass an http: or https: address, a relative address, or a fragment such as #source-1.',
    relatedDocs: './components/citation.md#addresses',
  },
  GHOST181: {
    level: 'warn',
    title: 'GhostToolCall value cannot be shown',
    message:
      'GhostToolCall "{name}" got an {prop} that cannot be written as text, so it shows messages.unreadable. Pass plain data: a string, or a value that JSON.stringify can write.',
    relatedDocs: './components/tool-call.md#input-and-result',
  },
  GHOST182: {
    level: 'warn',
    title: 'GhostPromptComposerInput without an accessible name',
    message:
      'GhostPromptComposerInput has no accessible name. Pass aria-label or aria-labelledby, or give it an id and a label element. A placeholder does not count.',
    relatedDocs: './components/prompt-composer.md#name-the-input',
  },
  // Reserved range GHOST190–GHOST209: Choice and editing components
  GHOST190: {
    level: 'warn',
    title: 'GhostTagGroup without an accessible name',
    message:
      'GhostTagGroup has no accessible name, so screen readers announce an unnamed list. Pass aria-label, or aria-labelledby with the id of a visible heading or label.',
    relatedDocs: './components/tag.md#keyboard-and-screen-readers',
  },
  GHOST191: {
    level: 'warn',
    title: 'GhostColorSwatch color was not applied',
    message:
      'GhostColorSwatch did not apply the color {color}. It accepts one CSS color or var(--name): ASCII letters, digits, spaces and # % . , / ( ) + - * _, with balanced parentheses and without url(), image() or image-set(). Check that the value is not empty and holds only the color.',
    relatedDocs: './components/color-swatch.md#accepted-colors',
  },
  GHOST192: {
    level: 'warn',
    title: 'GhostRating max is not usable',
    message:
      'GhostRating received max="{max}" and uses 5. Pass a whole number from 1 to 10.',
    relatedDocs: './components/rating.md#number-of-steps',
  },
  GHOST193: {
    level: 'warn',
    title: 'GhostRating value has no step',
    message:
      'GhostRating shows no score for the value {value}, because a person can only choose whole steps from 1 to {max}. To show an average such as 3.5, set readonly, and use a second GhostRating to collect a new score. Pass null when there is no score yet.',
    relatedDocs: './components/rating.md#show-an-average',
  },
  GHOST194: {
    level: 'warn',
    title: 'Repeated GhostTransfer item value',
    message:
      'GhostTransfer received more than one item with the value "{value}" and shows only the first. Give every item its own value.',
    relatedDocs: './components/transfer.md#items',
  },
  GHOST195: {
    level: 'warn',
    title: 'GhostMentionInput received its own value',
    message:
      'GhostMentionInput ignores {props}. The text belongs to GhostMention: put v-model or defaultValue there.',
    relatedDocs: './components/mention.md#text',
  },
  GHOST196: {
    level: 'warn',
    title: 'Repeated GhostTreeSelect item value',
    message:
      'GhostTreeSelect found more than one item with the value "{value}" and shows only the first. Values must be unique in the whole tree, so use a path when an item appears under several parents.',
    relatedDocs: './components/tree-select.md#items',
  },
  GHOST197: {
    level: 'warn',
    title: 'GhostColorPicker value is not a hex color',
    message:
      'GhostColorPicker shows no color for the value {value}. It takes hex colors with 3, 4, 6 or 8 digits, such as "#1d4ed8", or null.',
    relatedDocs: './components/color-picker.md#values',
  },
  GHOST198: {
    level: 'warn',
    title: 'GhostColorPicker swatch is not a hex color',
    message:
      'GhostColorPicker left out the swatch "{label}", because {value} is not a hex color such as "#1d4ed8".',
    relatedDocs: './components/color-picker.md#swatches',
  },
  // Reserved range GHOST210–GHOST229: Layout and feedback components
  GHOST210: {
    level: 'warn',
    title: 'GhostMeter without an accessible name',
    message:
      'GhostMeter has no accessible name, so a value such as "94%" is announced without what it measures. Pass aria-labelledby with the id of visible text, or aria-label.',
    relatedDocs: './components/meter.md#name',
  },
  GHOST211: {
    level: 'warn',
    title: 'GhostMeter numbers cannot be used',
    message:
      'GhostMeter cannot use its input: {problems}. Without a usable value, min and max it renders an empty track that assistive technology skips; a threshold is ignored. When a measurement can be missing, render your own text instead of the meter.',
    relatedDocs: './components/meter.md#missing-values',
  },
  GHOST212: {
    level: 'warn',
    title: 'GhostAvatarGroup without an accessible name',
    message:
      'GhostAvatarGroup has no accessible name, so its list of people is announced without what they belong to. Pass aria-labelledby with the id of a visible heading, or aria-label.',
    relatedDocs: './components/avatar-group.md#accessibility',
  },
  GHOST213: {
    level: 'warn',
    title: 'GhostAvatarGroup max cannot be used',
    message:
      'GhostAvatarGroup max is {max}, which is not a count, so every avatar is shown. Pass 0 or a positive number, or omit max to show everyone.',
    relatedDocs: './components/avatar-group.md#project-members',
  },
  GHOST214: {
    level: 'warn',
    title: 'Duplicate GhostAvatarGroup item id',
    message:
      'GhostAvatarGroup has more than one item with the id "{id}". Give every person a unique, stable id; with duplicates, an avatar can show the wrong person after the list changes.',
    relatedDocs: './components/avatar-group.md#project-members',
  },
  GHOST215: {
    level: 'warn',
    title: 'GhostAlertDialog action failed',
    message:
      'The action of GhostAlertDialog threw or rejected, so the dialog shows messages.failed and stays open. This is reported in development only; to report it in production, catch it in the action and throw it again. The error: {error}',
    relatedDocs: './components/alert-dialog.md#failure',
  },
  GHOST216: {
    level: 'warn',
    title: 'GhostSplitter size is not a percent',
    message:
      'GhostSplitter received the size {size}. Use a finite number from 0 to 100. A value outside that range is clamped, and one that is not a number falls back to defaultSize and then to 50. Check sizes that come from storage.',
    relatedDocs: './components/splitter.md#saving',
  },
  GHOST217: {
    level: 'warn',
    title: 'GhostSplitter part missing',
    message:
      'GhostSplitter needs a start panel, a handle and an end panel. Missing: {parts}.',
    relatedDocs: './components/splitter.md#basic-use',
  },
  GHOST218: {
    level: 'warn',
    title: 'GhostSplitterHandle has no name',
    message:
      'GhostSplitterHandle has no accessible name. Pass aria-label or aria-labelledby that says what it resizes, such as "File tree width".',
    relatedDocs: './components/splitter.md#accessibility',
  },
  GHOST219: {
    level: 'warn',
    title: 'GhostCarousel slide value repeated',
    message:
      'GhostCarousel received two slides with the value {value}. Give every slide a value of its own. Only the first one is shown.',
    relatedDocs: './components/carousel.md#basic-use',
  },
  GHOST220: {
    level: 'warn',
    title: 'GhostCarousel autoplay too fast',
    message:
      'GhostCarousel received autoplay={autoplay}. Use at least 5000 milliseconds per slide, because few slides can be read in less, or false. A value that is not above 0 turns autoplay off.',
    relatedDocs: './components/carousel.md#autoplay',
  },
  GHOST221: {
    level: 'warn',
    title: 'GhostCarousel has no name',
    message:
      'GhostCarousel has no accessible name. Pass aria-label or aria-labelledby that says what it shows, such as "Photos of the apartment".',
    relatedDocs: './components/carousel.md#accessibility',
  },
  GHOST222: {
    level: 'warn',
    title: 'GhostNavigationMenu has no name',
    message:
      'This page has more than one navigation landmark, and GhostNavigationMenu has no accessible name to tell them apart. Pass aria-label or aria-labelledby, such as "Main".',
    relatedDocs: './components/navigation-menu.md#accessibility',
  },
  GHOST223: {
    level: 'warn',
    title: 'GhostNavigationMenuTrigger without content',
    message:
      'The GhostNavigationMenuItem with the value {value} has a trigger but no GhostNavigationMenuContent, so the button opens nothing. Add the content after the trigger, or use a link instead of the trigger.',
    relatedDocs: './components/navigation-menu.md#basic-use',
  },
  GHOST224: {
    level: 'warn',
    title: 'GhostNavigationMenuItem value missing or repeated',
    message:
      'A GhostNavigationMenuItem with a trigger has the value {value}, which is missing or used twice. Give each of these items a value of its own. Without one its panel does not open, and of two with the same value only the first does.',
    relatedDocs: './components/navigation-menu.md#basic-use',
  },
  GHOST225: {
    level: 'warn',
    title: 'GhostTour without steps',
    message:
      'GhostTour is open but steps is empty, so nothing is shown. Open the tour once its steps are loaded.',
    relatedDocs: './components/tour.md#basic-use',
  },
  GHOST226: {
    level: 'warn',
    title: 'GhostTour step value repeated',
    message:
      'GhostTour has more than one step with the value {value}, and shows only the first of them. Give each step a value of its own.',
    relatedDocs: './components/tour.md#basic-use',
  },
  GHOST227: {
    level: 'warn',
    title: 'GhostTour target is not a valid selector',
    message:
      'The GhostTour target {selector} is not a valid selector, so its step is shown in the middle of the screen. Correct the selector, or pass a function that returns the element.',
    relatedDocs: './components/tour.md#targets',
  },
  // Reserved range GHOST230–GHOST231: useGhostHotkeys
  GHOST230: {
    level: 'warn',
    title: 'Hotkey that can never answer',
    message: 'useGhostHotkeys cannot read the keys {keys}. {hint}',
    relatedDocs: './hotkeys.md#keys',
  },
  GHOST231: {
    level: 'warn',
    title: 'Two hotkeys with the same claim to a key press',
    message:
      'Several active useGhostHotkeys shortcuts use the keys {keys} and nothing but their order decides which one answers. Give one of them a within element, disable one, or change its keys.',
    relatedDocs: './hotkeys.md#one-handler',
  },
  // Reserved range GHOST232–GHOST259: Small and single-purpose charts
  GHOST232: {
    level: 'warn',
    title: 'GhostBulletChart ignores part of its data',
    message: 'GhostBulletChart ignores {issue}.',
    relatedDocs: './components/bullet-chart.md#data',
  },
  GHOST233: {
    level: 'warn',
    title: 'GhostBulletChart amount beyond max',
    message:
      'The {amount} of GhostBulletChart is above max ({max}), which is the end of its scale, so the bar cannot show it. The table still states it. Raise max, or leave it out so that the scale fits the data. To compare with a limit, pass the limit as target.',
    relatedDocs: './components/bullet-chart.md#scale',
  },
  GHOST234: {
    level: 'warn',
    title: 'GhostBulletChart cannot draw a negative segment',
    message:
      'GhostBulletChart draws no bar, because segment "{key}" is negative and lengths would no longer add up to the total. Only the first such segment is reported.',
    relatedDocs: './components/bullet-chart.md#data',
  },
  GHOST235: {
    level: 'warn',
    title: 'GhostPieChart ignores part of its data',
    message: 'GhostPieChart ignores {issue}.',
    relatedDocs: './components/pie-chart.md#data',
  },
  GHOST236: {
    level: 'warn',
    title: 'GhostPieChart cannot draw a negative slice',
    message:
      'GhostPieChart draws no slices and states no shares, because slice "{key}" is negative and cannot be a part of a whole. Only the first such slice is reported. For amounts below 0, use GhostBarChart.',
    relatedDocs: './components/pie-chart.md#data',
  },
  GHOST237: {
    level: 'warn',
    title: 'GhostPieChart repeats its patterns',
    message:
      'GhostPieChart has {count} slices and six fill patterns, so some slices look alike without color. Group the smallest parts, or use GhostBarChart with one row for each part.',
    relatedDocs: './components/pie-chart.md#pie-or-bars',
  },
  GHOST238: {
    level: 'warn',
    title: 'GhostScatterChart ignores a duplicate key',
    message:
      'GhostScatterChart ignores the second {kind} with the key "{key}". Keys must be unique: series in the chart, and points in their series.',
    relatedDocs: './components/scatter-chart.md#data',
  },
  GHOST239: {
    level: 'warn',
    title: 'GhostScatterChart leaves out a point',
    message:
      'GhostScatterChart leaves out point "{point}" of series "{series}", because its x or y is not a finite number ({value}). Leave such records out yourself, and say next to the chart how many there are.',
    relatedDocs: './components/scatter-chart.md#data',
  },
  GHOST240: {
    level: 'warn',
    title: 'GhostScatterChart cannot use a size',
    message:
      'GhostScatterChart shows no size for point "{point}" of series "{series}", because it is not a finite number of 0 or more ({value}).',
    relatedDocs: './components/scatter-chart.md#data',
  },
  GHOST241: {
    level: 'warn',
    title: 'GhostScatterChart has too much data',
    message:
      'GhostScatterChart has {points} points in {series} series. It is made for up to 500 points in up to 8 series. Show fewer, or count them in GhostHeatmap.',
    relatedDocs: './components/scatter-chart.md#how-many-points',
  },
  GHOST242: {
    level: 'warn',
    title: 'GhostScatterChart cannot use a fixed domain',
    message:
      'GhostScatterChart ignores {prop} [{low}, {high}] and fits the range to the points. A domain is two finite numbers, the lower one first.',
    relatedDocs: './components/scatter-chart.md#fixed-ranges',
  },
  GHOST243: {
    level: 'warn',
    title: 'Duplicate GhostComboChart key',
    message:
      'GhostComboChart has more than one {kind} with the key "{key}". Keys must be unique, also across bars and lines; the first occurrence is used and later ones are dropped.',
    relatedDocs: './components/combo-chart.md#data',
  },
  GHOST244: {
    level: 'warn',
    title: 'Duplicate GhostComboChart value',
    message:
      'GhostComboChart series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.',
    relatedDocs: './components/combo-chart.md#data',
  },
  GHOST245: {
    level: 'warn',
    title: 'GhostComboChart value dropped',
    message:
      'GhostComboChart series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").',
    relatedDocs: './components/combo-chart.md#data',
  },
  GHOST246: {
    level: 'warn',
    title: 'GhostComboChart value outside its axis domain',
    message:
      'GhostComboChart draws series "{series}" cut off at point "{point}": its value {value} is past the domain [{low}, {high}] of its axis. Its cell name and table text still state the value. Only the first such value of each axis is reported.',
    relatedDocs: './components/combo-chart.md#axes',
  },
  GHOST247: {
    level: 'warn',
    title: 'GhostComboChart domain cannot be used',
    message:
      'GhostComboChart axis domain [{low}, {high}] is not two finite numbers in ascending order that include 0, so the automatic domain is used. Bars start at zero, and both axes have it at the same height.',
    relatedDocs: './components/combo-chart.md#axes',
  },
  GHOST248: {
    level: 'warn',
    title: 'GhostComboChart extends a fixed domain',
    message:
      'GhostComboChart draws the domain of {axis} as [{low}, {high}], because the zeros of both axes stand at the same height. Give both domains the same shares below and above 0 to keep them as they are.',
    relatedDocs: './components/combo-chart.md#axes',
  },
  GHOST249: {
    level: 'warn',
    title: 'GhostComboChart axis without a title',
    message:
      'GhostComboChart has two value axes, and {axis} has no label. Readers need the title to see which axis a series uses.',
    relatedDocs: './components/combo-chart.md#axes',
  },
  GHOST250: {
    level: 'warn',
    title: 'Duplicate GhostHeatmap key',
    message:
      'GhostHeatmap has more than one {kind} with the key "{key}". Keys must be unique; the first occurrence is used and later ones are dropped.',
    relatedDocs: './components/heatmap.md#data',
  },
  GHOST251: {
    level: 'warn',
    title: 'Duplicate GhostHeatmap value',
    message:
      'GhostHeatmap series "{series}" has more than one value for point "{point}". The first is used and later ones are dropped.',
    relatedDocs: './components/heatmap.md#data',
  },
  GHOST252: {
    level: 'warn',
    title: 'GhostHeatmap value dropped',
    message:
      'GhostHeatmap series "{series}" has a value for point "{point}" that {problem}, so it is dropped and shows as missing ("No data").',
    relatedDocs: './components/heatmap.md#data',
  },
  GHOST253: {
    level: 'warn',
    title: 'GhostHeatmap valueDomain cannot be used',
    message:
      'GhostHeatmap valueDomain [{low}, {high}] is not two finite numbers in ascending order, so the levels cover the smallest to the largest value.',
    relatedDocs: './components/heatmap.md#levels',
  },
  GHOST254: {
    level: 'warn',
    title: 'GhostHeatmap thresholds cannot be used',
    message:
      'GhostHeatmap thresholds {thresholds} are not one to four finite numbers in ascending order, so even steps are used.',
    relatedDocs: './components/heatmap.md#levels',
  },
  GHOST255: {
    level: 'warn',
    title: 'GhostHeatmap has too many cells',
    message:
      'GhostHeatmap renders {count} cells. It is made for up to {limit}: group the points or the series, or show fewer of them.',
    relatedDocs: './components/heatmap.md#data',
  },
  GHOST256: {
    level: 'warn',
    title: 'Chart has too many values',
    message:
      '{component} draws {count} values. It is made for up to {limit}: pass weekly or monthly values instead of daily ones, or fewer series.',
    relatedDocs: './components/line-chart.md#performance',
  },
  GHOST257: {
    level: 'warn',
    title: 'GhostSparkline value is not a finite number',
    message:
      'GhostSparkline values[{position}] is {value}, which is not a finite number, so it is treated as missing. Pass null for a missing value. Only the first such value is reported.',
    relatedDocs: './components/sparkline.md#missing-values',
  },
  GHOST258: {
    level: 'warn',
    title: 'GhostSparkline valueDomain ignored',
    message:
      'GhostSparkline ignores valueDomain [{domain}]: both ends must be finite numbers, and the first must be below the second.',
    relatedDocs: './components/sparkline.md#compare',
  },

  // Reserved range GHOST260–GHOST260: GhostTree
  GHOST260: {
    level: 'warn',
    title: 'checkable on a GhostTree for one item',
    message:
      'GhostTree ignores checkable without selectionMode="multiple", because checkboxes choose any number of items. Set selection-mode="multiple", or remove checkable.',
    relatedDocs: './components/tree.md#checkbox-rows',
  },
  // Reserved range GHOST265–GHOST269: GhostCodeBlock parts and GhostDiff
  GHOST265: {
    level: 'warn',
    title: 'GhostCodeLines outside a GhostCodeBlock',
    message:
      'GhostCodeLines shows the lines of the GhostCodeBlock around it, and there is none, so it renders nothing. Put it in the default slot of a GhostCodeBlock.',
    relatedDocs: './components/code-block.md#line-numbers',
  },
  GHOST266: {
    level: 'warn',
    title: 'Invalid GhostCodeLines startLine',
    message:
      'GhostCodeLines startLine is {value}, which is not a whole number of 0 or more, so the lines count from 1.',
    relatedDocs: './components/code-block.md#line-numbers',
  },
  GHOST267: {
    level: 'warn',
    title: 'GhostDiff with both texts and hunks',
    message:
      'GhostDiff got hunks together with before or after, so it shows the hunks. Pass either the two texts or hunks.',
    relatedDocs: './components/diff.md#hunks',
  },
  GHOST268: {
    level: 'warn',
    title: 'Invalid GhostDiff hunks',
    message:
      'GhostDiff hunks[{index}] does not fit the hunks before it: it is out of order, overlaps, starts below 1, or skips a different number of lines on each side. Its lines are shown without a marker before them. Check beforeStart and afterStart.',
    relatedDocs: './components/diff.md#hunks',
  },
  GHOST269: {
    level: 'warn',
    title: 'GhostDiff without an input',
    message:
      'GhostDiff needs before and after, or hunks. A missing text counts as empty, so this looks like a new, deleted or unchanged file. Render a placeholder until the data has loaded.',
    relatedDocs: './components/diff.md#themed-use',
  },
  // Reserved range GHOST270–GHOST270: GhostInteractiveSurface
  GHOST270: {
    level: 'warn',
    title: 'Multiple GhostInteractiveSurface showcases',
    message:
      'GhostInteractiveSurface uses the first showcase. Choose only one of holographic, x-ray and deep-space. Accents still apply.',
    relatedDocs: './components/interactive-surface.md#combining-effects',
  },
  // Reserved range GHOST275–GHOST279: GhostCombobox long lists
  GHOST275: {
    level: 'warn',
    title: 'GhostComboboxVirtualOptions without a scrolling list',
    message:
      'GhostComboboxVirtualOptions mounted all {count} options, because no element around it scrolls. Give GhostComboboxContent a limited height and overflow: auto.',
    relatedDocs: './components/combobox.md#very-long-lists',
  },
  GHOST276: {
    level: 'warn',
    title: 'Duplicate value in a long GhostCombobox list',
    message:
      'GhostCombobox has more than one option with the value "{value}". Highlight, position and label belong to one of them. Give every option in the combobox its own value.',
    relatedDocs: './components/combobox.md#very-long-lists',
  },
  // Reserved range GHOST280–GHOST284: GhostTree long lists
  GHOST280: {
    level: 'warn',
    title: 'GhostTreeVirtualItems without a scrolling tree',
    message:
      'GhostTreeVirtualItems mounted all {count} rows, because no element around it scrolls. Give GhostTree, or an element around it, a limited height and overflow: auto.',
    relatedDocs: './components/tree.md#very-long-trees',
  },
  GHOST281: {
    level: 'warn',
    title: 'Duplicate value in GhostTreeVirtualItems',
    message:
      'GhostTreeVirtualItems has more than one item with the value "{value}". Only the first one is shown. Give every item in the tree its own value.',
    relatedDocs: './components/tree.md#very-long-trees',
  },
  GHOST282: {
    level: 'warn',
    title: 'Other items beside GhostTreeVirtualItems',
    message:
      'GhostTreeVirtualItems is not the only content of its GhostTree. The keys and the Tab stop cannot follow items from two places. Put every item in items, and remove the GhostTreeItem or second GhostTreeVirtualItems beside it.',
    relatedDocs: './components/tree.md#very-long-trees',
  },
  // Reserved range GHOST285–GHOST289: GhostScheduler additions
  GHOST285: {
    level: 'warn',
    title: 'GhostScheduler event without a known resource',
    message:
      'GhostScheduler does not show the event "{id}", because `eventResource` gives it a resource that is not in `resources`. Add the resource, or one named "Unassigned" that `eventResource` returns for such events.',
    relatedDocs: './components/scheduler.md#resources',
  },
  GHOST286: {
    level: 'warn',
    title: 'GhostScheduler resources without eventResource',
    message:
      'GhostScheduler ignores `resources`, because `eventResource` is not set. Supply a function that returns the resource ID of an event.',
    relatedDocs: './components/scheduler.md#resources',
  },
  GHOST287: {
    level: 'warn',
    title: 'GhostScheduler all-day event ends before it starts',
    message:
      'GhostScheduler leaves out the all-day event "{id}", because its end is before its start. Both dates are included, so an event of one day has the same start and end.',
    relatedDocs: './components/scheduler.md#all-day',
  },
  // Reserved range GHOST290–GHOST294: GhostInlineAlert
  GHOST290: {
    level: 'warn',
    title: 'GhostInlineAlert content outside its named slots',
    message:
      'GhostInlineAlert does not show content outside its named slots. Put the text in <template #message>, a heading in <template #title> and buttons in <template #actions>.',
    relatedDocs: './components/inline-alert.md#named-slots',
  },
  GHOST291: {
    level: 'warn',
    title: 'GhostInlineAlert without a title or a message',
    message:
      'GhostInlineAlert has neither a #title nor a #message slot, so it says nothing. Put the text in <template #message>. A title attribute is not shown as a heading: use <template #title>.',
    relatedDocs: './components/inline-alert.md#named-slots',
  },
  // Reserved range GHOST295–GHOST299: GhostButton as a link
  GHOST295: {
    level: 'warn',
    title: 'Link attributes on GhostButton',
    message:
      'GhostButton received {attributes}, but it always renders a native button, so it is not a link and nothing navigates. For a link that looks like a button, use GhostLink with appearance="button" and pass as, href or to there.',
    relatedDocs: './components/button.md#links',
  },
  // Reserved range GHOST300–GHOST304: GhostSelect
  GHOST300: {
    level: 'warn',
    title: 'Raw value shown for a lazy GhostSelect list',
    message:
      'GhostSelectValue shows the value "{value}", because its lazy list has no options before it first opens. Pass getLabel to GhostSelect and return a label for this value, or give GhostSelectValue a default slot with the label.',
    relatedDocs: './components/select.md#lazy',
  },
  // Reserved range GHOST305–GHOST309: Features of GhostGantt and GhostScheduler
  GHOST305: {
    level: 'warn',
    title: 'Second feature of a kind left out',
    message:
      '{component} leaves out the second {feature} in its features, because it uses one of each kind.',
    relatedDocs: './components/gantt.md',
  },
  GHOST306: {
    level: 'warn',
    title: 'Feature is in use by another chart',
    message:
      '{component} leaves out the feature that {feature} returned, because another chart uses it. Call {feature} once for each chart.',
    relatedDocs: './components/gantt.md',
  },
  // Reserved range GHOST310–GHOST319: GhostGantt
  GHOST310: {
    level: 'warn',
    title: 'GhostGanttRoot without a GhostGanttTable',
    message:
      'GhostGanttRoot has no GhostGanttTable inside, so its tasks have no text and no keys for people who use a keyboard or a screen reader. Put one in the GhostGanttView. To show only the chart, keep it and set split to 0.',
    relatedDocs: './components/gantt.md#parts',
  },
  GHOST311: {
    level: 'warn',
    title: 'Feature needs requestChange',
    message:
      '{feature} does nothing, because GhostGantt has no requestChange to send its changes to. Pass requestChange, or leave the feature out.',
    relatedDocs: './components/gantt.md#changes',
  },
  GHOST312: {
    level: 'warn',
    title: 'Link handles without another way to add a link',
    message:
      'GhostGantt has link-handles, but no column to write links in, so people who cannot drag cannot add one. Add ganttPredecessorsColumn to the table, or a form of your own that adds links.',
    relatedDocs: './components/gantt.md#draw-links',
  },
  GHOST313: {
    level: 'warn',
    title: 'request without requestChange',
    message:
      'GhostGantt got a request, but has no requestChange to send it to, so nothing happened. Pass requestChange.',
    relatedDocs: './components/gantt.md#changes',
  },
  GHOST314: {
    level: 'error',
    title: 'requestChange gave no outcome',
    message:
      'requestChange of GhostGantt {problem} for "{action}", so the chart treats the change as rejected. Return { status: "accepted" }, { status: "rejected", message } or { status: "canceled" }.',
    relatedDocs: './components/gantt.md#changes',
  },
  GHOST315: {
    level: 'warn',
    title: 'Accepted change is not in the data',
    message:
      'requestChange of GhostGantt accepted "{action}", but the tasks have the same values as before, so the chart went back to them. Update the data before you return the outcome.',
    relatedDocs: './components/gantt.md#changes',
  },
  // Reserved range GHOST320–GHOST329: Parts of GhostScheduler
  GHOST320: {
    level: 'warn',
    title: 'Two views in one GhostSchedulerRoot',
    message:
      'GhostSchedulerRoot shows its first view, "{first}", and leaves out "{second}", because the focus, the keys and the messages belong to one view at a time. Render one of them, or give each its own root.',
    relatedDocs: './components/scheduler.md#parts',
  },
  GHOST321: {
    level: 'warn',
    title: 'Nothing edits an event of GhostSchedulerRoot',
    message:
      'Reschedule did nothing, because GhostSchedulerRoot has no GhostSchedulerEditor and nothing read `editing`. Add the editor, or show your own form while `editing` of `useGhostScheduler()` has an ID.',
    relatedDocs: './components/scheduler.md#own-editor',
  },
  GHOST322: {
    level: 'warn',
    title: 'The rows of GhostScheduler need a feature and resources',
    message:
      '{component} {effect}, because the view `rows` needs `useGhostSchedulerRows()` in `features` from the first render on, and `resources` with `eventResource`.',
    relatedDocs: './components/scheduler.md#rows',
  },
  GHOST323: {
    level: 'warn',
    title: 'A GhostScheduler resource has an unusable parentId',
    message:
      'The resource "{id}" is shown without a group, because its `parentId` is not the ID of another resource, or leads back to itself. Correct it or leave it out.',
    relatedDocs: './components/scheduler.md#groups',
  },
  GHOST324: {
    level: 'warn',
    title: 'checkReschedule returned an empty text',
    message:
      '`checkReschedule` of GhostScheduler returned an empty text, which allows the change. Return a sentence to refuse it, or `undefined` to allow it.',
    relatedDocs: './components/scheduler.md#check-a-change',
  },
} as const satisfies Record<string, GhostCodeEntry>

/**
 * Last code assigned before ranges were reserved. Codes up to and including
 * this one keep their numbers and need no range.
 */
export const LAST_UNRESERVED_GHOST_CODE = 'GHOST056'

export interface ReservedGhostCodeRange {
  /** Component or subsystem that owns the range, e.g. `GhostGantt`. */
  readonly component: string
  /** First code in the range, inclusive. */
  readonly first: `GHOST${string}`
  /** Last code in the range, inclusive. */
  readonly last: `GHOST${string}`
}

/**
 * Code ranges reserved on master so parallel branches cannot pick the same
 * number. A new code above `LAST_UNRESERVED_GHOST_CODE` must fall inside its
 * owner's range; `dev-codes.test.ts` enforces this. Reserve a range in a small
 * PR before the implementation branch adds codes, together with the range's
 * empty block in `ghostCodes` and in `dev-codes.test.ts` (see
 * docs/contributing/new-component.md#diagnostic-codes). Ranges are never
 * removed or shrunk, and unused numbers in them are simply left unassigned.
 *
 * Tooling only: nothing at runtime reads this table, so the library build
 * tree-shakes it, and the package entry does not export it.
 */
export const reservedGhostCodeRanges: readonly ReservedGhostCodeRange[] = [
  // Row virtualization (docs/components/data-table-virtualization-spec.md).
  { component: 'GhostDataTable', first: 'GHOST057', last: 'GHOST076' },
  // Bar dragging and edge resizing after the first Gantt delivery.
  { component: 'GhostGantt', first: 'GHOST077', last: 'GHOST086' },
  // Follow-up GhostBoard work.
  { component: 'GhostBoard', first: 'GHOST087', last: 'GHOST096' },
  // GhostScheduler (docs/components/scheduler-spec.md), including dragging.
  { component: 'GhostScheduler', first: 'GHOST097', last: 'GHOST111' },
  // GhostLineChart (docs/components/line-chart-spec.md).
  { component: 'GhostLineChart', first: 'GHOST112', last: 'GHOST121' },
  // Attributes passed to the renderless GhostTabs root (docs/components/tabs.md).
  { component: 'GhostTabs', first: 'GHOST122', last: 'GHOST122' },
  // Unresolved selector targets (docs/components/portal.md).
  { component: 'GhostPortal', first: 'GHOST123', last: 'GHOST123' },
  // Attributes passed to compound roots that render no element, other than
  // GhostTabs, which keeps GHOST122 (docs/themes/default.md#scoped-styles-and-wrapper-roots).
  {
    component: 'Renderless compound roots',
    first: 'GHOST124',
    last: 'GHOST124',
  },
  // The short form of GhostField (docs/components/field.md#label-the-control).
  { component: 'GhostField', first: 'GHOST125', last: 'GHOST127' },
  // GhostDiff (docs/components/diff-spec.md).
  { component: 'GhostDiff', first: 'GHOST136', last: 'GHOST137' },
  // An unusable breakpoint (docs/components/navigation-shell-spec.md). The gap
  // before it leaves room for components developed at the same time.
  {
    component: 'GhostNavigationShell',
    first: 'GHOST140',
    last: 'GHOST140',
  },
  // GhostBarChart (docs/components/bar-chart-spec.md).
  { component: 'GhostBarChart', first: 'GHOST150', last: 'GHOST159' },
  {
    component: 'Shared hover triggers',
    first: 'GHOST160',
    last: 'GHOST160',
  },
  // A button without an accessible name (docs/components/button.md#icon-only-actions).
  { component: 'GhostButton', first: 'GHOST161', last: 'GHOST161' },
  // Controls inside cells (docs/components/data-grid-spec.md#grid-cell-controls).
  { component: 'GhostDataGrid', first: 'GHOST162', last: 'GHOST166' },
  // GhostInputGroup, GhostFieldset, GhostFormErrorSummary, GhostPinInput,
  // GhostTimePicker and GhostDateTimePicker (their specs in docs/components/).
  {
    component: 'Form and date components',
    first: 'GHOST170',
    last: 'GHOST179',
  },
  // GhostReasoning, GhostCitation, GhostToolCall and GhostPromptComposer
  // (their specs in docs/components/).
  { component: 'AI chat components', first: 'GHOST180', last: 'GHOST189' },
  // GhostTag, GhostColorSwatch, GhostRating, GhostEditable, GhostTransfer,
  // GhostMention, GhostColorPicker and GhostTreeSelect (their specs in
  // docs/components/). The gap leaves room for components developed at the same time.
  {
    component: 'Choice and editing components',
    first: 'GHOST190',
    last: 'GHOST209',
  },
  // Application shortcuts (docs/plans/hotkeys.md).
  { component: 'useGhostHotkeys', first: 'GHOST230', last: 'GHOST231' },
  // GhostMeter, GhostAvatarGroup, GhostAlertDialog, GhostFloatingActionBar,
  // GhostSplitter, GhostCarousel, GhostNavigationMenu and GhostTour (their
  // specs in docs/components/).
  {
    component: 'Layout and feedback components',
    first: 'GHOST210',
    last: 'GHOST229',
  },
  // Sparkline, bullet, pie, scatter, heatmap and combo charts.
  {
    component: 'Small and single-purpose charts',
    first: 'GHOST232',
    last: 'GHOST259',
  },
  // Checkbox rows (docs/components/tree-spec.md#tree-checkbox-rows).
  { component: 'GhostTree', first: 'GHOST260', last: 'GHOST260' },
  // Line numbers and changed words (docs/components/code-block-spec.md and
  // docs/components/diff-spec.md). The gap leaves room for components developed
  // at the same time.
  {
    component: 'GhostCodeBlock parts and GhostDiff',
    first: 'GHOST265',
    last: 'GHOST269',
  },
  { component: 'GhostInteractiveSurface', first: 'GHOST270', last: 'GHOST270' },
  // Long lists (docs/components/combobox-spec.md#long-lists-amendment). The gap
  // leaves room for components developed at the same time.
  { component: 'GhostCombobox', first: 'GHOST275', last: 'GHOST279' },
  // Long lists (docs/components/tree-spec.md#long-trees-amendment).
  { component: 'GhostTree', first: 'GHOST280', last: 'GHOST284' },
  // Resources and all-day events
  // (docs/components/scheduler-spec.md#scheduler-additions-0-10). The gap leaves
  // room for components developed at the same time.
  { component: 'GhostScheduler', first: 'GHOST285', last: 'GHOST289' },
  // Lost content (docs/components/inline-alert.md#named-slots).
  { component: 'GhostInlineAlert', first: 'GHOST290', last: 'GHOST294' },
  // Link attributes on a button (docs/components/button.md#links).
  { component: 'GhostButton', first: 'GHOST295', last: 'GHOST299' },
  // Labels before the options exist
  // (docs/components/select-spec.md#lazy-options-amendment).
  { component: 'GhostSelect', first: 'GHOST300', last: 'GHOST304' },
  // The prop that both charts have
  // (docs/components/gantt-spec.md#gantt-0-12-features).
  {
    component: 'Features of GhostGantt and GhostScheduler',
    first: 'GHOST305',
    last: 'GHOST309',
  },
  // Parts (docs/components/gantt-spec.md#gantt-0-12-parts). The first range is full.
  { component: 'GhostGantt', first: 'GHOST310', last: 'GHOST319' },
  // (docs/components/scheduler-spec.md#scheduler-0-12-parts).
  {
    component: 'Parts of GhostScheduler',
    first: 'GHOST320',
    last: 'GHOST329',
  },
]

/**
 * Formerly assigned codes. Kept so the number cannot be given to a new meaning.
 */
export const retiredGhostCodes: Readonly<
  Record<string, RetiredGhostCodeEntry>
> = {
  GHOST125: {
    reason:
      'Versions before 0.9.0 log it for a label attribute on GhostField, which had no label prop. Put the text in a GhostFieldLabel there, or update.',
  },
}

export type GhostCode = keyof typeof ghostCodes

export function ghostCodeDocsUrl(code: GhostCode): string {
  return `${GHOST_CODE_DOCS_URL}#${code.toLowerCase()}`
}

const PLACEHOLDER = /\{([A-Za-z][A-Za-z0-9]*)\}/g

function ghostCodeText(
  code: GhostCode,
  replacements: Readonly<Record<string, string>>,
): string {
  return ghostCodes[code].message.replace(
    PLACEHOLDER,
    (placeholder, name: string) => replacements[name] ?? placeholder,
  )
}

export function formatGhostCodeMessage(
  code: GhostCode,
  replacements: Readonly<Record<string, string>> = {},
): string {
  return `[ghostvue ${code}] ${ghostCodeText(code, replacements)} See ${ghostCodeDocsUrl(code)}`
}

/**
 * Logs a coded diagnostic and hands it to the `onGhostDiagnostic` listeners.
 * Nothing else in the package writes to the console, so a listener gets what
 * the console gets.
 *
 * Callers must wrap this in `process.env.NODE_ENV !== 'production'` so consumer
 * bundlers can strip both the call and these strings. `import.meta.env.DEV`
 * would be baked by the library build.
 */
export function logGhostCode(
  code: GhostCode,
  replacements: Readonly<Record<string, string>> = {},
): void {
  const { level } = ghostCodes[code]
  console[level](formatGhostCodeMessage(code, replacements))
  const diagnostic = Object.freeze({
    code,
    level,
    message: ghostCodeText(code, replacements),
    url: ghostCodeDocsUrl(code),
  })
  recordXrayDiagnostic(diagnostic)
  deliverGhostDiagnostic(diagnostic)
}

/**
 * One deprecation notice. Every field is consumer-facing text in the GHOST005
 * message, so `migration` names the replacement and how to move to it.
 */
export interface GhostDeprecation {
  /** The deprecated API, e.g. `GhostFoo prop "size"` or `GhostFoo`. */
  readonly api: string
  /** Package version that first deprecated it, e.g. `0.4.0`. */
  readonly since: string
  /**
   * Earliest release that may remove it: a minor before 1.0 and a major from
   * 1.0 onward, at least one minor release and 30 days after `since`.
   */
  readonly removal: string
  /** Replacement and migration steps. */
  readonly migration: string
}

// Module-level on purpose: a deprecated prop used in a list would otherwise
// warn once per instance and bury other diagnostics. On the server this means
// once per process, which is still enough to surface the notice in logs.
const reportedDeprecations = new Set<string>()

/**
 * Reports deprecated API use with GHOST005, once per `api` per JavaScript
 * realm. This is the only sanctioned deprecation warning; see
 * docs/standards/component-stability.md. Callers must wrap it in
 * `process.env.NODE_ENV !== 'production'` like `logGhostCode`.
 */
export function warnGhostDeprecation(deprecation: GhostDeprecation): void {
  if (reportedDeprecations.has(deprecation.api)) return
  reportedDeprecations.add(deprecation.api)
  logGhostCode('GHOST005', {
    api: deprecation.api,
    since: deprecation.since,
    removal: deprecation.removal,
    migration: deprecation.migration,
  })
}
