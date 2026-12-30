import { computed, nextTick, onBeforeUnmount, onMounted, provide, shallowRef, useId, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { getFocusableElements } from './get-tabbable-elements';
import { ghostSplitterContextKey, } from './ghost-splitter';
import { getSplitterLimits, measureLength, resolveSplitterSize, toSplitterCss, } from './splitter-layout';
import { useControllableState } from './use-controllable-state';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    size: undefined,
    defaultSize: 50,
    primary: 'start',
    orientation: 'horizontal',
    min: 10,
    secondaryMin: 10,
    step: 5,
    collapsible: false,
    collapsed: undefined,
    defaultCollapsed: false,
    disabled: false,
    unsplit: false,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const generatedId = useId();
const root = useTemplateRef('root');
const handle = shallowRef(null);
const panels = {
    start: shallowRef(null),
    end: shallowRef(null),
};
const isDragging = shallowRef(false);
const sizeModel = useControllableState({
    prop: () => props.size,
    defaultValue: () => props.defaultSize,
    onChange: (size) => {
        emit('update:size', size);
    },
});
const collapsedModel = useControllableState({
    prop: () => props.collapsed,
    defaultValue: () => props.defaultCollapsed,
    onChange: (collapsed) => {
        emit('update:collapsed', collapsed);
    },
});
const size = computed(() => resolveSplitterSize(sizeModel.value, props.defaultSize));
const isCollapsed = computed(() => props.collapsible && collapsedModel.value && !props.unsplit);
/** Pixels along the splitter. 0 until mount, and while it is hidden. */
const metrics = shallowRef({ total: 0, handle: 0 });
function measure() {
    if (!root.value)
        return 0;
    const isHorizontal = props.orientation === 'horizontal';
    const next = {
        total: measureLength(root.value, isHorizontal).inner,
        handle: handle.value ? measureLength(handle.value, isHorizontal).outer : 0,
    };
    if (next.total !== metrics.value.total ||
        next.handle !== metrics.value.handle) {
        metrics.value = next;
    }
    return next.total;
}
// What the user asked for last. A controlled parent takes its time to apply it,
// or ignores it, and `resizeEnd` reports the request.
let requested = { size: 0, collapsed: false };
function setSize(next) {
    if (next === requested.size)
        return;
    requested.size = next;
    sizeModel.value = next;
}
provide(ghostSplitterContextKey, {
    orientation: computed(() => props.orientation),
    primary: computed(() => props.primary),
    disabled: computed(() => props.disabled),
    isUnsplit: computed(() => props.unsplit),
    isCollapsible: computed(() => props.collapsible),
    isCollapsed,
    isDragging,
    min: computed(() => toSplitterCss(props.min)),
    secondaryMin: computed(() => toSplitterCss(props.secondaryMin)),
    step: computed(() => props.step),
    size,
    limits: computed(() => getSplitterLimits(size.value, props.min, props.secondaryMin, metrics.value.total, metrics.value.handle)),
    snapshot() {
        const before = { size: size.value, collapsed: isCollapsed.value };
        // As it was given, also when it is outside 0 to 100.
        const model = sizeModel.value;
        requested = { ...before };
        return () => {
            if (requested.size !== before.size)
                sizeModel.value = model;
            if (requested.collapsed !== before.collapsed) {
                collapsedModel.value = before.collapsed;
            }
        };
    },
    measure,
    set(next) {
        if (next.size !== undefined)
            setSize(next.size);
        if (next.collapsed !== undefined &&
            next.collapsed !== requested.collapsed) {
            requested.collapsed = next.collapsed;
            collapsedModel.value = next.collapsed;
        }
    },
    commit(sizeWhenCollapsed) {
        if (requested.collapsed && sizeWhenCollapsed !== undefined) {
            setSize(sizeWhenCollapsed);
        }
        emit('resizeEnd', { ...requested });
    },
    root,
    handle,
    panels,
    panelIds: {
        start: shallowRef(`${generatedId}-start`),
        end: shallowRef(`${generatedId}-end`),
    },
});
// Focus must not stay in a panel that is about to be hidden and inert.
const hiddenSide = computed(() => isCollapsed.value ? props.primary : undefined);
watch(hiddenSide, (side) => {
    if (!side || !panels[side].value?.contains(document.activeElement))
        return;
    void nextTick(() => {
        const active = document.activeElement;
        // The app may have moved focus itself.
        if (active &&
            active !== document.body &&
            !panels[side].value?.contains(active)) {
            return;
        }
        if (!props.disabled) {
            handle.value?.focus();
            return;
        }
        const other = side === 'start' ? 'end' : 'start';
        const element = panels[other].value;
        // The one nearest to the panel that went.
        if (element) {
            getFocusableElements(element)
                .at(other === 'end' ? 0 : -1)
                ?.focus();
        }
    });
});
watch(() => props.orientation, measure, { flush: 'post' });
// The panel above a focused field gets much longer or shorter.
watch(() => props.unsplit, () => {
    measure();
    const active = document.activeElement;
    // jsdom has no scrollIntoView.
    if (active && 'scrollIntoView' in active && root.value?.contains(active)) {
        active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
}, { flush: 'post' });
let observer;
onMounted(() => {
    measure();
    if (root.value && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(measure);
        observer.observe(root.value);
    }
});
onBeforeUnmount(() => {
    observer?.disconnect();
});
if (process.env.NODE_ENV !== 'production') {
    watch(() => [props.size, props.defaultSize], (values) => {
        const invalid = values.find((value) => value !== undefined &&
            !(typeof value === 'number' && value >= 0 && value <= 100));
        if (invalid !== undefined) {
            logGhostCode('GHOST216', { size: String(invalid) });
        }
    }, { immediate: true });
    const reportMissingParts = async () => {
        await nextTick();
        if (!root.value)
            return;
        const missing = [
            panels.start.value ? '' : '<GhostSplitterPanel side="start">',
            handle.value || props.unsplit ? '' : '<GhostSplitterHandle>',
            panels.end.value ? '' : '<GhostSplitterPanel side="end">',
        ].filter(Boolean);
        if (missing.length > 0) {
            logGhostCode('GHOST217', { parts: missing.join(', ') });
        }
    };
    onMounted(reportMissingParts);
    // A handle is only needed from here on.
    watch(() => props.unsplit, reportMissingParts);
}
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value ?? null;
    },
});
const __VLS_defaults = {
    size: undefined,
    defaultSize: 50,
    primary: 'start',
    orientation: 'horizontal',
    min: 10,
    secondaryMin: 10,
    step: 5,
    collapsible: false,
    collapsed: undefined,
    defaultCollapsed: false,
    disabled: false,
    unsplit: false,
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
    __VLS_withDotValue(isCollapsed, {});
    __VLS_withDotValue(isDragging, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "root",
        ...{ class: "ghost-splitter" },
        'data-part': "root",
        'data-orientation': (__VLS_ctx.unsplit ? undefined : __VLS_ctx.orientation),
        'data-state': (isCollapsed.value ? 'collapsed' : 'expanded'),
        'data-dragging': (isDragging.value ? '' : undefined),
        'data-disabled': (__VLS_ctx.disabled ? '' : undefined),
        'data-unsplit': (__VLS_ctx.unsplit ? '' : undefined),
        ...{ style: (__VLS_ctx.unsplit
                ? undefined
                : {
                    display: 'flex',
                    flexDirection: __VLS_ctx.orientation === 'horizontal' ? 'row' : 'column',
                    '--_ghost-splitter-size': `${__VLS_unwrap(size, {})}%`,
                }) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-splitter']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [unsplit, unsplit, unsplit, orientation, orientation, isCollapsed, isDragging, disabled, size,];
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
