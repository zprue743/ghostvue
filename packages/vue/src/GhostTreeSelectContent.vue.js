import { computed, inject, nextTick, onBeforeUnmount, shallowRef, useTemplateRef, watch, } from 'vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { fitAvailableHeight } from './fit-available-height';
import { getTabbableElements } from './get-tabbable-elements';
import { getTriggerTabNeighbor } from './get-trigger-tab-neighbor';
import { usePortalDirection } from './ghost-config-provider';
import { ghostTreeSelectContextKey, } from './ghost-tree-select';
import GhostInput from './GhostInput.vue';
import GhostPortal from './GhostPortal.vue';
import GhostTree from './GhostTree.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { isImeComposing } from './is-ime-composing';
import { hasFocusableAncestor, keepFocusAfterPress, } from './outside-press-focus';
import { useContentPartId } from './registration-owner';
import { revealInContainer } from './reveal-in-container';
import TreeSelectRows from './TreeSelectRows.vue';
import { walkTreeSelectRows } from './tree-select-view';
import { useComboboxDialogLabel } from './use-combobox-dialog-trigger';
import { useDismissableLayer } from './use-dismissable-layer';
import { useFloatingWithMiddleware } from './use-floating';
import { isLeavingTabSequence, useFocusScope } from './use-focus-scope';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
});
const injected = inject(ghostTreeSelectContextKey);
if (!injected) {
    throw new Error('GhostTreeSelectContent must be used inside GhostTreeSelect');
}
const context = injected;
const { isOpen, messages, rows, query, search } = context;
const naming = useComboboxDialogLabel(context);
const host = useTemplateRef('host');
const searchField = useTemplateRef('searchField');
const tree = useTemplateRef('tree');
const treeId = useGhostId('ghost-tree-select-tree');
const contentId = useContentPartId({
    defaultContentId: context.defaultContentId,
    setContentId(id) {
        context.contentId.value = id;
    },
}, () => isOpen.value);
const surface = computed(() => (isOpen.value ? host.value : null));
/** The row of an item, without the items below it. */
function rowOf(item) {
    return item?.querySelector('[data-part="trigger"]') ?? null;
}
function focusedRow() {
    const active = document.activeElement;
    return active?.getAttribute('role') === 'treeitem' &&
        tree.value?.element?.contains(active)
        ? rowOf(active)
        : null;
}
// Public: how much room the content has. Private to the recipe: how wide the
// field is.
const availableHeight = '--ghost-tree-select-available-height';
const triggerWidth = '--_ghost-tree-select-trigger-width';
const floating = useFloatingWithMiddleware(() => context.triggerElement.value, surface, {
    placement: () => props.placement,
    offset: () => props.offset,
    flip: () => props.flip,
    shift: () => props.shift,
    strategy: () => props.strategy,
}, fitAvailableHeight({
    property: availableHeight,
    activeItem: focusedRow,
    onFit(element, _height, { reference }) {
        element.style.setProperty(triggerWidth, `${String(reference.width)}px`);
    },
    onCleanup(element) {
        element.style.removeProperty(triggerWidth);
    },
}));
const isPositioned = computed(() => !context.triggerElement.value || floating.isPositioned.value);
const openedAtMount = shallowRef(isOpen.value);
const shouldRestoreFocus = shallowRef(true);
watch(isOpen, (open) => {
    if (open)
        shouldRestoreFocus.value = true;
    else
        openedAtMount.value = false;
});
/** Closes without moving focus, and once only when the parent refuses. */
function closeAndKeepFocus() {
    shouldRestoreFocus.value = false;
    context.close();
    void nextTick(() => {
        if (isOpen.value)
            shouldRestoreFocus.value = true;
    });
}
useDismissableLayer(surface, {
    ignore: () => context.triggerElement.value,
    onDismiss(reason, event) {
        // A press on another control keeps focus there.
        if (reason === 'outside-pointer' && hasFocusableAncestor(event.target)) {
            closeAndKeepFocus();
        }
        else {
            context.close();
            if (reason === 'outside-pointer') {
                keepFocusAfterPress(() => isOpen.value);
            }
        }
    },
});
function initialFocus() {
    return (searchField.value?.element ??
        tree.value?.element?.querySelector('[role="treeitem"][tabindex="0"]') ??
        host.value);
}
/** The content, once it is in its place and can take focus. */
const shown = shallowRef(null);
watch([surface, isPositioned], ([element, positioned]) => {
    if (!element) {
        shown.value = null;
    }
    else if (positioned && shown.value !== element) {
        shown.value = element;
        const chosen = rowOf(element.querySelector('[role="treeitem"][aria-selected="true"]'));
        if (chosen)
            revealInContainer(chosen, element, 'center');
    }
}, { immediate: true, flush: 'post' });
useFocusScope(shown, {
    trapped: false,
    autoFocus: () => !openedAtMount.value,
    restoreFocus: shouldRestoreFocus,
    initialFocus,
    returnFocus: () => context.triggerElement.value,
});
function focusContent() {
    initialFocus()?.focus();
}
context.focusContent.value = focusContent;
onBeforeUnmount(() => {
    if (context.focusContent.value === focusContent) {
        context.focusContent.value = null;
    }
});
// Vue moves the elements of reordered items, and a moved element loses focus.
// The tree finds a new place for focus when an item goes away, unless none is
// left.
watch(rows, () => {
    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || !focusedRow())
        return;
    // The tree restores focus one tick after the update.
    void nextTick(nextTick).then(() => {
        if (document.activeElement !== document.body || !isOpen.value)
            return;
        const target = focused.isConnected
            ? focused
            : (searchField.value?.element ?? host.value);
        target?.focus({ preventScroll: true });
    });
});
function moveToTree() {
    const match = query.value
        ? [...walkTreeSelectRows(rows.value)].find((row) => row.match && !row.node.item.disabled)
        : undefined;
    if (!match) {
        tree.value?.focus();
        return;
    }
    const items = tree.value?.element?.querySelectorAll('[role="treeitem"]') ??
        [];
    for (const item of items) {
        if (item.dataset['ghostTreeValue'] === match.node.item.value) {
            item.focus();
            return;
        }
    }
}
function onSearchKeydown(event) {
    if (isImeComposing(event))
        return;
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
        event.preventDefault();
        if (event.key === 'ArrowDown' || query.value)
            moveToTree();
    }
}
function onTreeKeydown(event) {
    const row = focusedRow();
    // Focusing an open branch can scroll its items into view instead of its row.
    if (event.defaultPrevented && row && host.value) {
        revealInContainer(row, host.value, 'nearest');
    }
}
/** `Tab` past either end goes on from the trigger, as if this were closed. */
function onTab(event) {
    const element = host.value;
    const trigger = context.triggerElement.value;
    if (event.defaultPrevented || !element)
        return;
    const stops = getTabbableElements(element);
    if (!isLeavingTabSequence(element, stops, document.activeElement, event.shiftKey)) {
        return;
    }
    if (trigger) {
        const next = getTriggerTabNeighbor(trigger, event.shiftKey, [element], true);
        event.preventDefault();
        (next ?? trigger).focus();
    }
    closeAndKeepFocus();
}
const isEmpty = computed(() => rows.value.length === 0);
const emptyText = computed(() => query.value ? messages.value.noMatches : messages.value.empty);
/** Announced only: the match count, or a branch that is loading. */
const quietStatus = computed(() => {
    for (const row of walkTreeSelectRows(rows.value)) {
        if (row.expanded && row.node.item.loading)
            return messages.value.loading;
    }
    return query.value ? messages.value.matches(context.matchCount.value) : '';
});
const surfaceStyle = computed(() => ({
    position: floating.strategy.value,
    left: `${String(floating.x.value)}px`,
    top: `${String(floating.y.value)}px`,
    ...(isPositioned.value ? {} : { visibility: 'hidden' }),
}));
const consumerScopeAttrs = useConsumerScopeAttrs();
const portalDirection = usePortalDirection(props);
let __VLS_exposed;
defineExpose({
    get element() {
        return host.value;
    },
});
const __VLS_defaults = {
    placement: 'bottom',
    offset: undefined,
    flip: true,
    shift: true,
    strategy: 'absolute',
    portal: true,
    portalTo: undefined,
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
    __VLS_withDotValue(isOpen, {});
    __VLS_withDotValue(floating, {});
    __VLS_withDotValue(context, {});
    __VLS_withDotValue(messages, {});
    __VLS_withDotValue(isEmpty, {});
    __VLS_withDotValue(shown, {});
    if (isOpen.value) {
        const __VLS_0 = GhostPortal || GhostPortal;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            to: (__VLS_ctx.portalTo), disabled: (!__VLS_ctx.portal),
        }));
        const __VLS_2 = __VLS_1({
            to: (__VLS_ctx.portalTo),
            disabled: (!__VLS_ctx.portal),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onKeydown: (onTab) },
            ...({
                ...__VLS_unwrap(naming, {})(),
                ...__VLS_ctx.$attrs,
                ...__VLS_unwrap(portalDirection, {})(),
                ...__VLS_unwrap(consumerScopeAttrs, {})(),
            }),
            id: (__VLS_unwrap(contentId, {})),
            ref: "host",
            role: "dialog",
            tabindex: "-1",
            ...{ class: (['ghost-tree-select-content', __VLS_ctx.$attrs['class']]) },
            ...{ style: ([__VLS_unwrap(surfaceStyle, {}), __VLS_ctx.$attrs['style']]) },
            'data-part': "content",
            'data-state': "open",
            'data-placement': (floating.value.placement.value),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-tree-select-content']} */ ;
        if (context.value.searchable.value) {
            const __VLS_6 = GhostInput;
            // @ts-ignore
            const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
                // @ts-ignore
                ...{ 'onKeydown': {} }, ref: "searchField", modelValue: (__VLS_unwrap(search, {})), 'aria-label': (messages.value.search), placeholder: (messages.value.search), 'aria-controls': (isEmpty.value ? undefined : __VLS_unwrap(treeId, {})), disabled: (context.value.disabled.value), autocomplete: "off", form: "", dataPart: "search",
            }));
            const __VLS_8 = __VLS_7({
                ...{ 'onKeydown': {} },
                ref: "searchField",
                modelValue: (__VLS_unwrap(search, {})),
                'aria-label': (messages.value.search),
                placeholder: (messages.value.search),
                'aria-controls': (isEmpty.value ? undefined : __VLS_unwrap(treeId, {})),
                disabled: (context.value.disabled.value),
                autocomplete: "off",
                form: "",
                dataPart: "search",
            }, ...__VLS_functionalComponentArgsRest(__VLS_7));
            let __VLS_11;
            const __VLS_12 = {
                /** @type {typeof __VLS_11.keydown} */
                onKeydown: (onSearchKeydown),
            };
            void __VLS_12;
            var __VLS_9;
            var __VLS_10;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            role: "status",
        });
        if (shown.value) {
            if (context.value.loading.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    'data-part': "loading",
                });
                (messages.value.loading);
            }
            else if (isEmpty.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    'data-part': "empty",
                });
                (__VLS_unwrap(emptyText, {}));
            }
            else {
                const __VLS_13 = GhostVisuallyHidden || GhostVisuallyHidden;
                // @ts-ignore
                const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                // @ts-ignore
                }));
                const __VLS_15 = __VLS_14({}, ...__VLS_functionalComponentArgsRest(__VLS_14));
                var __VLS_16;
                const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
                (__VLS_unwrap(quietStatus, {}));
                // @ts-ignore
                [isOpen, portalTo, portal, naming, $attrs, $attrs, $attrs, portalDirection, consumerScopeAttrs, contentId, surfaceStyle, floating, context, context, context, search, messages, messages, messages, isEmpty, isEmpty, treeId, shown, emptyText, quietStatus,];
            }
        }
        if (!isEmpty.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ onKeydown: (onTreeKeydown) },
                'data-part': "tree",
                tabindex: "-1",
            });
            const __VLS_19 = GhostTree || GhostTree;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                ...{ 'onUpdate:expanded': {} }, ...{ 'onToggle': {} }, ...{ 'onSelect': {} }, id: (__VLS_unwrap(treeId, {})), ref: "tree", 'aria-label': (messages.value.tree), modelValue: (context.value.value.value), expanded: (context.value.openBranches.value), disabled: (context.value.disabled.value), expandOnClick: (false), allowDeselect: true,
            }));
            const __VLS_21 = __VLS_20({
                ...{ 'onUpdate:expanded': {} },
                ...{ 'onToggle': {} },
                ...{ 'onSelect': {} },
                id: (__VLS_unwrap(treeId, {})),
                ref: "tree",
                'aria-label': (messages.value.tree),
                modelValue: (context.value.value.value),
                expanded: (context.value.openBranches.value),
                disabled: (context.value.disabled.value),
                expandOnClick: (false),
                allowDeselect: true,
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            let __VLS_24;
            const __VLS_25 = {
                /** @type {typeof __VLS_24.'update:expanded'} */
                'onUpdate:expanded': (context.value.setExpanded),
            };
            void __VLS_25;
            const __VLS_26 = {
                /** @type {typeof __VLS_24.toggle} */
                onToggle: (context.value.onToggle),
            };
            void __VLS_26;
            const __VLS_27 = {
                /** @type {typeof __VLS_24.select} */
                onSelect: (({ value }) => context.value.activate(value)),
            };
            void __VLS_27;
            var __VLS_22;
            var __VLS_23;
            const { default: __VLS_28 } = __VLS_nonNull(__VLS_22.slots);
            const __VLS_29 = TreeSelectRows;
            // @ts-ignore
            const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
                // @ts-ignore
                context: (context.value), rows: (__VLS_unwrap(rows, {})), animated: (shown.value !== null),
            }));
            const __VLS_31 = __VLS_30({
                context: (context.value),
                rows: (__VLS_unwrap(rows, {})),
                animated: (shown.value !== null),
            }, ...__VLS_functionalComponentArgsRest(__VLS_30));
            // @ts-ignore
            [context, context, context, context, context, context, context, messages, isEmpty, treeId, shown, rows,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
export default {};
