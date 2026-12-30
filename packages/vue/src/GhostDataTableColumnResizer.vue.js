import { computed, onBeforeUnmount, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { isColumnWidth } from './data-table-column-sizing';
import { logGhostCode } from './dev-codes';
import { startHandleDrag } from './handle-drag';
import { clamp } from './splitter-layout';
import { resolveTextDirection } from './text-direction';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * The handle that changes the width of one column (DataTable spec "Column
 * widths and pins"). It finds its header cell and the other rendered columns
 * by `data-column-id`, which the default renderers set. It never changes the
 * table: the app hands the emitted record to `columnWidths`.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    min: 48,
    max: 1000,
    step: 16,
    valueText: (width) => `${String(width)} pixels`,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
/** A grid passes its own `tabindex`, but a disabled handle is no Tab stop. */
const getAttrs = () => ({
    ...attrs,
    tabindex: props.disabled ? undefined : (attrs['tabindex'] ?? 0),
});
const element = useTemplateRef('element');
const isDragging = shallowRef(false);
/*
 * The last record emitted while `widths` is not set. A bound record that goes
 * back to `undefined`, as when a layout is reset, must not bring it back.
 */
const own = shallowRef();
watch(() => props.widths, () => {
    own.value = undefined;
}, { flush: 'sync' });
const widths = computed(() => props.widths ?? own.value ?? {});
function setWidths(next) {
    if (props.widths === undefined)
        own.value = next;
    emit('update:widths', next);
}
const cell = () => element.value?.closest('[data-column-id]') ?? null;
const drawnWidth = (header) => Math.round(header.getBoundingClientRect().width * 100) / 100;
/** Width of a column that the browser sized, read when it can be needed. */
const drawn = shallowRef();
const stored = computed(() => {
    const width = widths.value[props.columnId];
    return isColumnWidth(width) ? width : undefined;
});
const value = computed(() => {
    const width = stored.value ?? drawn.value;
    return width === undefined ? undefined : Math.round(width);
});
/** Reads the drawn width and returns the width to start from. */
function measure() {
    const header = cell();
    if (header)
        drawn.value = drawnWidth(header);
    return stored.value ?? drawn.value ?? props.min;
}
/**
 * The given width for this column beside the width of every other one. A
 * rendered column without an entry gets the width it has on the screen, so
 * the switch to a fixed layout moves nothing.
 */
function widthsWith(width) {
    const next = { ...widths.value };
    for (const header of cell()?.parentElement?.children ?? []) {
        const id = header.getAttribute('data-column-id');
        if (id !== null && !isColumnWidth(next[id]))
            next[id] = drawnWidth(header);
    }
    next[props.columnId] = width;
    return next;
}
const limit = (width) => Math.round(clamp(width, props.min, Math.max(props.min, props.max)));
/** 1 when moving right makes the column wider. */
function getSign() {
    const header = cell();
    // An `end` column has its handle on the inner edge.
    const isReversed = (resolveTextDirection(header) === 'rtl') !==
        (header?.getAttribute('data-pinned') === 'end');
    return isReversed ? -1 : 1;
}
function handleKeydown(event) {
    if (event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        props.disabled ||
        isDragging.value) {
        return;
    }
    const { key } = event;
    const direction = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
    if (!direction && key !== 'Home' && key !== 'End')
        return;
    event.preventDefault();
    const width = measure();
    const change = direction * getSign() * props.step;
    const next = limit(direction ? width + change : key === 'Home' ? props.min : props.max);
    // Beyond a limit, a key never goes the other way.
    if (next === width || (next - width) * change < 0)
        return;
    setWidths(widthsWith(next));
    emit('resizeEnd', { columnId: props.columnId, width: next });
}
/** Ends the drag that is running. `true` keeps the result. */
let stopDrag;
function cancelDrag() {
    stopDrag?.(false);
}
function handlePointerdown(event) {
    const target = element.value;
    if (event.defaultPrevented ||
        event.button !== 0 ||
        !event.isPrimary ||
        props.disabled ||
        stopDrag ||
        !target) {
        return;
    }
    const { columnId } = props;
    const start = measure();
    const sign = getSign();
    const before = { ...widths.value };
    let width = start;
    let hasChanged = false;
    stopDrag = startHandleDrag(event, target, true, (distance) => {
        const change = distance * sign;
        const wanted = limit(start + change);
        // As with the keys, beyond a limit nothing goes the other way. Back at
        // the press, the column has exactly the width it had.
        const next = (wanted - start) * change > 0 ? wanted : start;
        if (next === width)
            return;
        width = next;
        hasChanged = true;
        setWidths(widthsWith(next));
    }, (isKept) => {
        stopDrag = undefined;
        isDragging.value = false;
        if (!hasChanged)
            return;
        if (!isKept)
            setWidths(before);
        else if (width !== start)
            emit('resizeEnd', { columnId, width });
    });
    isDragging.value = true;
}
/** Keeps the press from selecting text, which also stops the focus it gives. */
function handleMousedown(event) {
    if (event.button !== 0 || props.disabled)
        return;
    event.preventDefault();
    element.value?.focus({ preventScroll: true });
}
watch([() => props.disabled, () => props.columnId], cancelDrag, {
    flush: 'sync',
});
// The browser sizes the column again when its entry goes away.
watch([stored, () => props.columnId], () => {
    if (stored.value === undefined)
        measure();
}, { flush: 'post' });
onMounted(() => {
    measure();
    if (process.env.NODE_ENV !== 'production' && !cell()) {
        logGhostCode('GHOST072', { columnId: props.columnId });
    }
});
onBeforeUnmount(cancelDrag);
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? null;
    },
});
const __VLS_defaults = {
    min: 48,
    max: 1000,
    step: 16,
    valueText: (width) => `${String(width)} pixels`,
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
    __VLS_withDotValue(value, {});
    __VLS_withDotValue(isDragging, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onFocus: (measure) },
        ...{ onKeydown: (handleKeydown) },
        ...{ onPointerdown: (handlePointerdown) },
        ...{ onMousedown: (handleMousedown) },
        ref: "element",
        ...{ class: "ghost-data-table-column-resizer" },
        'data-part': "column-resizer",
        role: "separator",
        'aria-orientation': "vertical",
        'aria-label': (__VLS_ctx.label),
        'aria-valuenow': (value.value),
        'aria-valuemin': (__VLS_ctx.min),
        'aria-valuemax': (__VLS_ctx.max),
        'aria-valuetext': (value.value === undefined ? undefined : __VLS_ctx.valueText(value.value)),
        'aria-disabled': (__VLS_ctx.disabled || undefined),
        'data-dragging': (isDragging.value ? '' : undefined),
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
        ...{ style: ({ touchAction: 'none', userSelect: 'none' }) },
        ...(__VLS_unwrap(getAttrs, {})()),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-data-table-column-resizer']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [label, value, value, value, min, max, valueText, disabled, disabled, isDragging, getAttrs,];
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
