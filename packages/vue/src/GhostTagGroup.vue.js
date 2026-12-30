import { nextTick, onBeforeUnmount, onMounted, provide, useAttrs, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostTagGroupContextKey, } from './ghost-tag';
import { sortByDocumentOrder } from './sort-by-document-order';
const { defineProps, defineSlots, defineExpose, } = {};
const __VLS_props = defineProps();
const __VLS_slots = defineSlots();
void __VLS_slots;
const attrs = useAttrs();
const element = useTemplateRef('element');
const tags = new Set();
const inDocumentOrder = () => sortByDocumentOrder([...tags], (tag) => tag.element);
/** Moves focus to the tag that took the place of a removed, focused one. */
async function recoverFocus(removed, previous) {
    // The whole flush: other tags may leave, arrive or move in the same update.
    await nextTick();
    const root = element.value;
    if (!root)
        return;
    // A leave transition can keep the removed tag, and focus, in the document.
    const { activeElement, body } = root.ownerDocument;
    if (activeElement &&
        activeElement !== body &&
        !removed.contains(activeElement))
        return;
    const current = inDocumentOrder();
    const position = 1 + Math.max(-1, ...previous.map((tag) => current.indexOf(tag)));
    const target = [
        ...current.slice(position),
        ...current.slice(0, position).reverse(),
    ].find((tag) => tag.removeButton);
    (target?.removeButton ?? root).focus();
}
provide(ghostTagGroupContextKey, {
    register(tag) {
        tags.add(tag);
    },
    unregister(tag) {
        const root = tag.element;
        if (root?.contains(root.ownerDocument.activeElement)) {
            const ordered = inDocumentOrder();
            void recoverFocus(root, ordered.slice(0, ordered.indexOf(tag)));
        }
        tags.delete(tag);
    },
});
// Vue reorders keyed tags by moving their elements, and a moved element loses
// focus although its tag stays mounted. An observer also sees the updates of a
// component inside the group that renders the list, which never reach the group.
let focused = null;
let observer;
function trackFocus(event) {
    focused = event.target instanceof Element ? event.target : null;
}
function trackBlur() {
    // Chromium also blurs a moved element. That move is complete when this runs,
    // while a blur on purpose gets here before a later update can move the tag.
    queueMicrotask(() => {
        restoreMovedFocus(observer?.takeRecords() ?? []);
        if (!focused?.contains(focused.ownerDocument.activeElement))
            focused = null;
    });
}
function restoreMovedFocus(records) {
    const target = focused;
    if (target instanceof HTMLElement &&
        target.isConnected &&
        target.ownerDocument.activeElement === target.ownerDocument.body &&
        records.some((record) => Array.from(record.addedNodes).some((node) => node.contains(target))))
        target.focus({ preventScroll: true });
}
onMounted(() => {
    if (!element.value)
        return;
    observer = new MutationObserver(restoreMovedFocus);
    observer.observe(element.value, { childList: true, subtree: true });
});
onBeforeUnmount(() => observer?.disconnect());
onMounted(() => {
    if (process.env.NODE_ENV !== 'production' &&
        !attrs['aria-label'] &&
        !attrs['aria-labelledby'])
        logGhostCode('GHOST190');
});
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ...{ onFocusin: (trackFocus) },
        ...{ onFocusout: (trackBlur) },
        ref: "element",
        ...{ class: "ghost-tag-group" },
        'data-part': "root",
        role: "list",
        tabindex: "-1",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-tag-group']} */ ;
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
});
const __VLS_export = {};
export default {};
