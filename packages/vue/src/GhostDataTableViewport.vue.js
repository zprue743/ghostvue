import { computed, inject, onBeforeUnmount, useAttrs, useSlots, useTemplateRef, } from 'vue';
import { DataTableCellContent as SlotContent } from './data-table-render';
import { ghostDataTableContextKey } from './ghost-data-table-table';
import { mergeGhostTablePartAttrs } from './use-ghost-table';
import { useDataTableViewport, } from './use-data-table-viewport';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    /*
     * Opt-in row virtualization for GhostDataTable (virtualization spec, V1).
     * The viewport is the vertical scroll container: a named, focusable region
     * (`role="region"`, `tabindex="0"`), so keyboard users can scroll a table
     * that has no focusable cells, and the first tab stop of the table (V8).
     *
     * It registers with the parent root in setup, so everything rendered inside
     * it (GhostDataTableTable through the injected context, or a manual
     * composition through this component's slot props) is windowed from the
     * first render on the server and on the client.
     *
     * The trailing focus catcher is the last child. It is tabbable only while
     * focus is outside the viewport, so `Shift+Tab` from the control after the
     * table lands on it and is redirected to the last stop in display order
     * instead of a mounted row in the middle of the table. It has no role, name,
     * or content and is not `aria-hidden` (a focusable `aria-hidden` element
     * fails axe's `aria-hidden-focus`).
     */
    defineOptions({ inheritAttrs: false });
    const props = withDefaults(defineProps(), {
        rowHeightMode: 'fixed',
        overscan: 5,
        initialRowCount: 20,
        tabSearchLimit: 200,
        footerRowCount: 0,
    });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    // The slot is rendered at runtime: its rows carry the root's hidden row
    // type, and `defineSlots` carries the consumer-facing types.
    const slots = useSlots();
    const attrs = useAttrs();
    const context = inject(ghostDataTableContextKey, null);
    if (!context) {
        throw new Error('GhostDataTableViewport must be used inside GhostDataTable');
    }
    const table = context;
    const element = useTemplateRef('element');
    const catcher = useTemplateRef('catcher');
    const hint = computed(() => {
        const rowHasTabbable = props.rowHasTabbable;
        if (!rowHasTabbable)
            return undefined;
        const reader = { read: rowHasTabbable };
        return {
            answer: (displayIndex) => table.withBindings((bindings) => {
                const row = bindings.rows[displayIndex];
                // A row that is gone cannot be skipped safely: assume a control.
                return row === undefined ? true : reader.read(row);
            }),
        };
    });
    const viewport = useDataTableViewport({
        context: table,
        element,
        catcher,
        rowHeight: () => props.rowHeight,
        rowHeightMode: () => props.rowHeightMode,
        overscan: () => props.overscan,
        initialRowCount: () => props.initialRowCount,
        footerRowCount: () => props.footerRowCount,
        tabSearchLimit: () => props.tabSearchLimit,
        hint: () => hint.value,
        hintIdentity: () => props.rowHasTabbable,
    });
    const unregister = table.registerViewport({
        positions: () => viewport.positions.value,
        window: () => viewport.windowState.value,
    });
    onBeforeUnmount(unregister);
    /*
     * Accessible name: `labelledby`, then `label`, then the table's own
     * `ariaLabelledby` (as `aria-labelledby`), then its `ariaLabel`.
     */
    const nameProps = computed(() => {
        if (props.labelledby)
            return { 'aria-labelledby': props.labelledby };
        if (props.label)
            return { 'aria-label': props.label };
        const labelledby = table.ariaLabelledby();
        if (labelledby)
            return { 'aria-labelledby': labelledby };
        const label = table.ariaLabel();
        return label ? { 'aria-label': label } : {};
    });
    // Functional styles only; the block size is consumer CSS. Browser scroll
    // anchoring is off because the viewport anchors rows itself. Positioned, so
    // visually hidden (absolute) cell text scrolls with its row instead of making
    // the page as tall as the whole table.
    const functionalStyle = {
        position: 'relative',
        overflow: 'auto',
        overflowAnchor: 'none',
    };
    const viewportAttrs = computed(() => mergeGhostTablePartAttrs(attrs, {
        ...nameProps.value,
        role: 'region',
        tabindex: 0,
        class: 'ghost-data-table-viewport',
        style: functionalStyle,
        'data-part': 'viewport',
    }));
    const catcherStyle = {
        display: 'block',
        inlineSize: '0',
        blockSize: '0',
        overflow: 'hidden',
        pointerEvents: 'none',
    };
    const slotProps = computed(() => table.withBindings((bindings) => ({
        virtualItems: bindings.virtualItems,
        virtualRange: bindings.virtualRange,
        headerRowProps: bindings.headerRowProps,
        tableRootProps: bindings.tableRootProps,
        getRowProps: bindings.getRowProps,
        getFooterRowProps: bindings.getFooterRowProps,
        isVirtualized: true,
    })));
    function renderDefault() {
        return slots['default']?.(slotProps.value);
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        // A getter: template refs unwrap refs, so reads stay reactive this way.
        get range() {
            return viewport.range.value;
        },
        scrollToRow: viewport.scrollToRow,
        scrollToOffset: viewport.scrollToOffset,
        getScrollOffset: viewport.getScrollOffset,
        invalidateTabbableCache: viewport.invalidateTabbableCache,
    });
    const __VLS_defaults = {
        rowHeightMode: 'fixed',
        overscan: 5,
        initialRowCount: 20,
        tabSearchLimit: 200,
        footerRowCount: 0,
    };
    void __VLS_defaults;
    const __VLS_ctx = {
        ...{},
        ...{},
        ...{},
    };
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(viewport, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onScroll: (viewport.value.onScroll) },
            ...{ onFocusin: (viewport.value.onFocusin) },
            ...{ onFocusout: (viewport.value.onFocusout) },
            ...{ onKeydown: (viewport.value.onKeydown) },
            ref: "element",
            ...(__VLS_unwrap(viewportAttrs, {})),
        });
        let __VLS_0;
        /** @ts-ignore @type { | typeof SlotContent} */
        SlotContent;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            render: (renderDefault),
        }));
        const __VLS_2 = __VLS_1({
            render: (renderDefault),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ref: "catcher",
            'data-part': "focus-catcher",
            tabindex: (viewport.value.catcherTabIndex.value),
            ...{ style: (__VLS_unwrap(catcherStyle, {})) },
        });
        // @ts-ignore
        [viewport, viewport, viewport, viewport, viewport, viewportAttrs, catcherStyle,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
