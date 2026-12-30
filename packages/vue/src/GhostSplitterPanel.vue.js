import { computed, inject, onBeforeUnmount, onMounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostSplitterContextKey, } from './ghost-splitter';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostSplitterContextKey);
if (!context) {
    throw new Error('GhostSplitterPanel must be used inside GhostSplitter');
}
const { orientation, primary, isUnsplit, isCollapsed: isSplitterCollapsed, min, secondaryMin, panels, panelIds, } = context;
const attrs = useAttrs();
const element = useTemplateRef('element');
const isPrimary = computed(() => props.side === primary.value);
const isCollapsed = computed(() => isPrimary.value && isSplitterCollapsed.value);
/*
 * Flexbox applies every limit, so the server draws the right layout without
 * knowing the width:
 *
 * - Each panel starts from its own minimum. Where both do not fit, they shrink
 *   in proportion to it.
 * - The primary panel then takes the space that is left until it has its size,
 *   which is a maximum here. Its share of that space is so much larger that the
 *   other panel only gets what the primary one does not want.
 *
 * The size is a custom property of the root, so a drag renders no panel.
 */
const layout = computed(() => {
    if (isUnsplit.value)
        return undefined;
    const isHorizontal = orientation.value === 'horizontal';
    if (isCollapsed.value) {
        return {
            boxSizing: 'border-box',
            flex: '0 0 0px',
            overflow: 'hidden',
            // Not `display: none`, which would lose the scroll positions.
            visibility: 'hidden',
            ...(isHorizontal
                ? { minInlineSize: 0, paddingInline: 0, borderInlineWidth: 0 }
                : { minBlockSize: 0, paddingBlock: 0, borderBlockWidth: 0 }),
        };
    }
    const limit = isPrimary.value
        ? `max(var(--_ghost-splitter-size), ${min.value})`
        : undefined;
    return {
        boxSizing: 'border-box',
        flex: isPrimary.value
            ? `1000000 1 ${min.value}`
            : `1 1 ${secondaryMin.value}`,
        ...(isHorizontal
            ? { minInlineSize: 0, maxInlineSize: limit }
            : { minBlockSize: 0, maxBlockSize: limit }),
    };
});
const generatedId = panelIds[props.side].value;
onMounted(() => {
    panels[props.side].value = element.value;
    // After mount, because the handle can render before this panel on the server.
    watch(() => attrs['id'], (id) => {
        panelIds[props.side].value = typeof id === 'string' ? id : generatedId;
    }, { immediate: true });
});
onBeforeUnmount(() => {
    // A replacement panel may already have registered.
    if (panels[props.side].value === element.value) {
        panels[props.side].value = null;
        panelIds[props.side].value = generatedId;
    }
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value ?? null;
    },
});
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
    __VLS_withDotValue(isUnsplit, {});
    __VLS_withDotValue(isPrimary, {});
    __VLS_withDotValue(isCollapsed, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        id: (__VLS_unwrap(generatedId, {})),
        ref: "element",
        ...{ class: "ghost-splitter-panel" },
        'data-part': "panel",
        'data-orientation': (isUnsplit.value ? undefined : __VLS_unwrap(orientation, {})),
        'data-side': (__VLS_ctx.side),
        'data-primary': (isPrimary.value ? '' : undefined),
        'data-state': (isPrimary.value ? (isCollapsed.value ? 'collapsed' : 'expanded') : undefined),
        'data-unsplit': (isUnsplit.value ? '' : undefined),
        inert: (isCollapsed.value || undefined),
        ...{ style: (__VLS_unwrap(layout, {})) },
    });
    (__VLS_ctx.$attrs);
    /** @type {__VLS_StyleScopedClasses['ghost-splitter-panel']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    // @ts-ignore
    [generatedId, isUnsplit, isUnsplit, orientation, side, isPrimary, isPrimary, isCollapsed, isCollapsed, layout, $attrs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
