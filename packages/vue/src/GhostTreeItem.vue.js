import { computed, inject, mergeProps, onBeforeUnmount, provide, shallowRef, useAttrs, useSlots, useTemplateRef, watch, } from 'vue';
import { ghostTreeContextKey, ghostTreeItemContextKey, resolveTreeHtmlElement, scanTreeItemSlot, } from './ghost-tree';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    as: 'li',
    disabled: false,
    textValue: undefined,
    indeterminate: false,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const treeContext = inject(ghostTreeContextKey);
if (!treeContext) {
    throw new Error('GhostTreeItem must be used inside GhostTree');
}
const context = treeContext;
const tree = context.tree;
const parentItem = inject(ghostTreeItemContextKey, null);
const attrs = useAttrs();
// Untyped view of the same slots: a consumer may omit the default slot.
const slots = useSlots();
const hostRef = useTemplateRef({});
const element = computed(() => resolveTreeHtmlElement(hostRef.value));
// All three ids are generated here (not in the child parts) so the item can
// reference its trigger and group before they run setup, identically on the
// server and in the hydration render.
const defaultItemId = useGhostId('ghost-tree-item');
const defaultTriggerId = useGhostId('ghost-tree-trigger');
const defaultGroupId = useGhostId('ghost-tree-group');
const itemId = computed(() => {
    const custom = attrs['id'];
    return typeof custom === 'string' && custom.length > 0
        ? custom
        : defaultItemId.value;
});
// A row of a long list has its place from the data, not from the markup.
const row = computed(() => context.getRow?.(props.value));
const level = computed(() => row.value?.level ?? (parentItem?.level.value ?? 0) + 1);
// Runtime registrations (client source of truth) in setup order.
const labelTriggers = shallowRef([]);
const groups = shallowRef([]);
// Render-time slot scan (see `scanTreeItemSlot`): written while this item
// renders and read by its child parts, which render afterwards.
const slotHasGroup = shallowRef(false);
const slotGroupId = shallowRef(undefined);
const slotHasLabelTrigger = shallowRef(false);
const slotLabelTriggerId = shallowRef(undefined);
const expandable = computed(() => row.value?.isExpandable() ??
    (groups.value.length > 0 || slotHasGroup.value));
const groupId = computed(() => groups.value[0]?.id() ?? slotGroupId.value ?? defaultGroupId.value);
const labelTriggerId = computed(() => {
    const registered = labelTriggers.value[0];
    if (registered) {
        return registered.id();
    }
    return slotHasLabelTrigger.value
        ? (slotLabelTriggerId.value ?? defaultTriggerId.value)
        : undefined;
});
const isDisabled = computed(() => tree.disabled.value || props.disabled);
const indeterminate = computed(() => context.checkable.value && props.indeterminate);
const selected = computed(() => !indeterminate.value && tree.isSelected(props.value));
const checked = computed(() => {
    if (!context.checkable.value) {
        return undefined;
    }
    return indeterminate.value ? 'mixed' : selected.value ? 'true' : 'false';
});
const expanded = computed(() => expandable.value && tree.isExpanded(props.value));
const focused = computed(() => tree.focusedValue.value === props.value);
/**
 * Typeahead label: the labelling trigger's text, else the item's own text.
 * Nested groups (children's labels) and decorative `aria-hidden` content such
 * as chevrons are skipped in both cases, mirroring the accessible name.
 */
function readOwnText(root) {
    let source = root;
    const triggerId = labelTriggerId.value;
    if (triggerId !== undefined) {
        const trigger = root.ownerDocument.getElementById(triggerId);
        if (trigger && root.contains(trigger)) {
            source = trigger;
        }
    }
    let text = '';
    const visit = (node) => {
        for (const child of node.childNodes) {
            if (child.nodeType === Node.TEXT_NODE) {
                text += child.textContent ?? '';
            }
            else if (child instanceof HTMLElement &&
                child.getAttribute('role') !== 'group' &&
                child.getAttribute('aria-hidden') !== 'true') {
                visit(child);
            }
        }
    };
    visit(source);
    return text;
}
// Getters, so children follow a parent that changes its value.
const record = {
    get value() {
        return props.value;
    },
    get parentValue() {
        return parentItem?.value.value;
    },
    getElement: () => element.value,
    isDisabled: () => props.disabled,
    isExpandable: () => expandable.value,
    getTextValue: () => {
        if (props.textValue !== undefined) {
            return props.textValue;
        }
        const root = element.value;
        return root ? readOwnText(root) : '';
    },
};
// Registration happens in setup (not onMounted) so the server render and the
// hydration render see the same registry when computing the tab stop.
let unregister = tree.registerNode(record);
// The same record again, without unregistering first: the tree then moves the
// item to its new value instead of treating it as removed.
watch(() => props.value, () => {
    unregister = tree.registerNode(record);
});
onBeforeUnmount(() => {
    unregister();
});
function select() {
    tree.select(props.value);
}
function toggle() {
    if (expandable.value) {
        tree.toggleExpanded(props.value);
    }
}
function activate(action) {
    if (isDisabled.value) {
        return;
    }
    if (action !== 'toggle') {
        select();
    }
    if (action === 'toggle' ||
        (action === 'both' && context.expandOnClick.value)) {
        toggle();
    }
}
function addPart(list, token, id) {
    list.value = [...list.value, { token, id }];
}
function removePart(list, token) {
    list.value = list.value.filter((entry) => entry.token !== token);
}
const itemContext = {
    value: computed(() => props.value),
    level,
    element,
    selected,
    checked,
    expanded,
    disabled: isDisabled,
    expandable,
    groupId,
    labelTriggerId,
    defaultTriggerId,
    defaultGroupId,
    registerLabelTrigger(token, id) {
        const first = labelTriggers.value.length === 0;
        addPart(labelTriggers, token, id);
        return first;
    },
    unregisterLabelTrigger(token) {
        removePart(labelTriggers, token);
    },
    registerGroup(token, id) {
        addPart(groups, token, id);
    },
    unregisterGroup(token) {
        removePart(groups, token);
    },
    select,
    toggle,
    activate,
};
provide(ghostTreeItemContextKey, itemContext);
const slotProps = computed(() => ({
    selected: selected.value,
    indeterminate: indeterminate.value,
    expanded: expanded.value,
    focused: focused.value,
    disabled: isDisabled.value,
    expandable: expandable.value,
    level: level.value,
    select,
    toggle,
}));
/**
 * Row clicks act like a `'both'` trigger. Clicks that bubble from a nested
 * item, or from one of this item's own triggers (which already ran their
 * action), are ignored so a child interaction never selects its parent.
 */
function onItemClick(event) {
    const host = element.value;
    const target = event.target;
    if (event.defaultPrevented || !host || !(target instanceof Element)) {
        return;
    }
    if (target.closest('[role="treeitem"]') !== host) {
        return;
    }
    const trigger = target.closest('[data-part="trigger"]');
    if (trigger && host.contains(trigger)) {
        return;
    }
    activate('both');
}
function toVNodeList(nodes) {
    return Array.isArray(nodes) ? nodes : undefined;
}
function hasExplicitLabel() {
    return (typeof attrs['aria-label'] === 'string' ||
        typeof attrs['aria-labelledby'] === 'string');
}
/**
 * Called from the template so the slot scan runs inside this render, before
 * the item's own attributes are produced.
 */
function resolveItemAttrs() {
    const structure = scanTreeItemSlot(toVNodeList(slots['default']?.(slotProps.value)));
    slotHasGroup.value = structure.hasGroup;
    slotGroupId.value = structure.groupId;
    slotHasLabelTrigger.value = structure.hasLabelTrigger;
    slotLabelTriggerId.value = structure.labelTriggerId;
    const { class: consumerClass, style: consumerStyle, ...rest } = attrs;
    const tabbable = !isDisabled.value && tree.tabStopValue.value === props.value;
    let dataState;
    if (indeterminate.value) {
        dataState = 'indeterminate';
    }
    else if (selected.value) {
        dataState = 'checked';
    }
    else if (isDisabled.value) {
        dataState = 'disabled';
    }
    const own = {
        id: itemId.value,
        class: ['ghost-tree-item', consumerClass],
        // Consumer style follows so it can override the level variable.
        style: [{ '--ghost-tree-level': String(level.value) }, consumerStyle],
        role: 'treeitem',
        tabindex: tabbable ? 0 : -1,
        ...(checked.value
            ? { 'aria-checked': checked.value }
            : { 'aria-selected': selected.value ? 'true' : 'false' }),
        'aria-disabled': isDisabled.value ? 'true' : undefined,
        'data-part': 'item',
        'data-state': dataState,
        'data-ghost-tree-value': props.value,
        'data-selected': selected.value ? '' : undefined,
        'data-disabled': isDisabled.value ? '' : undefined,
        'data-level': String(level.value),
        onClick: onItemClick,
    };
    if (expandable.value) {
        own['aria-expanded'] = expanded.value ? 'true' : 'false';
        if (!row.value) {
            own['aria-controls'] = groupId.value;
        }
        own['data-expanded'] = expanded.value ? 'true' : 'false';
    }
    if (!hasExplicitLabel() && labelTriggerId.value !== undefined) {
        own['aria-labelledby'] = labelTriggerId.value;
    }
    // Consumer listeners run first so `preventDefault()` can opt out.
    return mergeProps(rest, own);
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'li',
    disabled: false,
    textValue: undefined,
    indeterminate: false,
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...(resolveItemAttrs()),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(resolveItemAttrs()),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_9 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_9({
        ...(__VLS_unwrap(slotProps, {})),
    });
    // @ts-ignore
    [as, slotProps,];
    var __VLS_6 = __VLS_5;
    // @ts-ignore
    [];
    return {
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
