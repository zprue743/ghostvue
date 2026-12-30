import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, onMounted, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { getFormErrorBridge, } from './control-error-bridge';
import { logGhostCode } from './dev-codes';
import { compareDocumentOrder, fieldsForPath, findFieldTarget, findLinkTarget, } from './form-field-target';
import { useConfigMessages } from './ghost-config-provider';
import { ghostFormContextKey } from './ghost-form';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const props = withDefaults(defineProps(), {
    headingLevel: 2,
    focusOnSubmit: true,
    messages: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostFormContextKey, null);
if (!context) {
    throw new Error('GhostFormErrorSummary must be used inside GhostForm');
}
const bridge = getFormErrorBridge(context);
const attrs = useAttrs();
const instance = getCurrentInstance();
const element = useTemplateRef('element');
const titleId = useGhostId('ghost-form-error-summary-title');
/** The entries without links, which is all that can be known before mount. */
function readItems() {
    if (!bridge)
        return [];
    const items = bridge
        .formErrors()
        .map((message) => ({
        path: null,
        message,
        messages: [message],
        href: undefined,
    }));
    if (bridge.hasSubmitted()) {
        for (const [path, messages] of Object.entries(bridge.fieldErrors())) {
            const [message = ''] = messages;
            items.push({ path, message, messages, href: undefined });
        }
    }
    // GhostFieldError shows nothing for a blank message either.
    return items.filter((item) => item.message.trim());
}
/** Turns entries with an enabled, mounted control into links. */
function linkItems(items) {
    const fields = bridge?.fields() ?? [];
    const linked = [];
    const rest = [];
    for (const item of items) {
        const matches = item.path === null ? [] : fieldsForPath(fields, item.path);
        const [first] = matches
            .flatMap(({ handle }) => {
            const target = findLinkTarget(handle);
            return target ? [{ target, id: target.id || handle.controlId() }] : [];
        })
            .sort((a, b) => compareDocumentOrder(a.target, b.target));
        if (first) {
            linked.push({
                item: { ...item, href: `#${first.id}` },
                target: first.target,
            });
        }
        else {
            rest.push(item);
        }
    }
    linked.sort((a, b) => compareDocumentOrder(a.target, b.target));
    return [
        ...rest.filter((item) => item.path === null),
        ...linked.map(({ item }) => item),
        ...rest.filter((item) => item.path !== null),
    ];
}
const items = shallowRef(readItems());
function focusItem(path) {
    const targets = fieldsForPath(bridge?.fields() ?? [], path)
        .flatMap(({ handle }) => findFieldTarget(handle) ?? [])
        .sort(compareDocumentOrder);
    targets[0]?.focus();
    return targets.length > 0;
}
function focus(options) {
    element.value?.focus(options);
}
// Announcements. A message that a field shows is an alert there already.
const announcement = shallowRef([]);
let pending = [];
function messageKey(item) {
    return JSON.stringify([item.path, item.message]);
}
function isShownByField(item) {
    return (bridge?.fields() ?? []).some(({ path, handle }) => path === item.path && !handle.hidesErrors());
}
// What is there on page load is part of the page and not news.
let knownKeys = new Set(items.value.map(messageKey));
function queueNewMessages(next) {
    const keys = new Set(next.map(messageKey));
    const current = new Set(next.map((item) => item.message));
    pending = pending.filter((message) => current.has(message));
    if (announcement.value.some((message) => !current.has(message))) {
        announcement.value = [];
    }
    for (const item of next) {
        if (!knownKeys.has(messageKey(item)) && !isShownByField(item)) {
            pending.push(item.message);
        }
    }
    knownKeys = keys;
}
/** Speaks what is queued, unless a submit still decides where focus goes. */
function announcePending() {
    if (pending.length === 0 || bridge?.isAttempting())
        return;
    // One summary speaks for all of them.
    if (bridge?.summaries()[0] === handle)
        announcement.value = pending;
    pending = [];
}
const handle = {
    element: () => element.value,
    focusOnSubmit: () => props.focusOnSubmit,
    silence() {
        pending = [];
    },
};
/** The entry link that has focus, found again by its address. */
function focusedLink() {
    const root = element.value;
    const active = root?.ownerDocument.activeElement;
    return active !== root && root?.contains(active) ? active : null;
}
async function refresh() {
    const link = focusedLink();
    const href = link?.closest('a')?.getAttribute('href');
    const path = items.value.find((item) => item.href && item.href === href)?.path;
    const next = linkItems(readItems());
    items.value = next;
    queueNewMessages(next);
    await nextTick();
    if (link) {
        // The browser drops focus when its element goes or moves. Someone who moved
        // on meanwhile keeps their place.
        const active = document.activeElement;
        if (!active || active === document.body) {
            if (link.isConnected)
                link.focus();
            else if (element.value)
                element.value.focus();
            else if (path)
                focusItem(path);
        }
    }
    announcePending();
}
if (bridge) {
    watch(() => [
        bridge.formErrors(),
        bridge.fieldErrors(),
        bridge.hasSubmitted(),
        ...bridge.fields().flatMap((field) => [field, field.handle.disabled()]),
    ], refresh, { flush: 'post' });
    watch(() => bridge.isAttempting(), announcePending, { flush: 'post' });
    // Fields do not report a control that comes, goes, moves or gets enabled.
    watch(element, (root, _previous, onCleanup) => {
        const form = root?.closest('form');
        if (!form)
            return;
        const observer = new MutationObserver(() => {
            const next = linkItems(readItems());
            const isSame = next.every(({ path, href }, index) => path === items.value[index]?.path && href === items.value[index].href);
            if (!isSame)
                void refresh();
        });
        observer.observe(form, {
            childList: true,
            subtree: true,
            attributeFilter: ['disabled', 'aria-disabled'],
        });
        onCleanup(() => {
            observer.disconnect();
        });
    });
    let unregister;
    onMounted(() => {
        unregister = bridge.registerSummary(handle);
        void refresh();
    });
    onBeforeUnmount(() => unregister?.());
}
else if (process.env.NODE_ENV !== 'production') {
    logGhostCode('GHOST173');
}
const configMessages = useConfigMessages('formErrorSummary', () => props.messages);
const heading = computed(() => configMessages.value?.title?.(items.value.length) ?? 'There is a problem');
/** Without a listener nothing could happen, so such an entry is plain text. */
function hasSelectListener() {
    return Boolean(instance?.vnode.props?.['onSelect']);
}
async function activate(event, item) {
    if (item.path === null)
        return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
        return;
    // The form keeps the address: no hash and no router navigation.
    event.preventDefault();
    let isPrevented = false;
    emit('select', {
        item,
        preventDefault() {
            isPrevented = true;
        },
    });
    if (isPrevented)
        return;
    await nextTick();
    if (!focusItem(item.path) && process.env.NODE_ENV !== 'production') {
        logGhostCode('GHOST174', { path: item.path });
    }
}
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus,
    focusItem,
});
const __VLS_defaults = {
    headingLevel: 2,
    focusOnSubmit: true,
    messages: undefined,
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
    __VLS_withDotValue(items, {});
    __VLS_withDotValue(announcement, {});
    if (items.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onFocusin: (...[$event]) => {
                    void $event;
                    if (!(items.value.length))
                        throw 0;
                    return (announcement.value = []);
                    // @ts-ignore
                    [items, announcement,];
                } },
            ...(__VLS_unwrap(attrs, {})),
            ref: "element",
            ...{ class: "ghost-form-error-summary" },
            role: "group",
            tabindex: "-1",
            'aria-labelledby': (__VLS_unwrap(titleId, {})),
            'data-part': "root",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-form-error-summary']} */ ;
        const __VLS_0 = (`h${__VLS_ctx.headingLevel}`);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            id: (__VLS_unwrap(titleId, {})), dataPart: "title",
        }));
        const __VLS_2 = __VLS_1({
            id: (__VLS_unwrap(titleId, {})),
            dataPart: "title",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        (__VLS_unwrap(heading, {}));
        // @ts-ignore
        [attrs, titleId, titleId, headingLevel, heading,];
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_7({
            items: (items.value),
            focusItem: (focusItem),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            'data-part': "list",
            role: "list",
        });
        const __VLS_8 = __VLS_tryAsConstant((items.value));
        for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (item.path === null ? index : `path:${item.path}`),
                'data-part': "item",
            });
            if (item.href) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(items.value.length))
                                throw 0;
                            if (!(item.href))
                                throw 0;
                            return (activate($event, item));
                            // @ts-ignore
                            [items, items,];
                        } },
                    href: (item.href),
                    'data-part': "link",
                });
                (item.message);
            }
            else if (item.path !== null && hasSelectListener()) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!(items.value.length))
                                throw 0;
                            if (!!(item.href))
                                throw 0;
                            if (!(item.path !== null && hasSelectListener()))
                                throw 0;
                            return (activate($event, item));
                            // @ts-ignore
                            [];
                        } },
                    type: "button",
                    'data-part': "link",
                });
                (item.message);
            }
            else {
                (item.message);
            }
            // @ts-ignore
            [];
        }
        const __VLS_9 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            as: "div", role: "alert",
        }));
        const __VLS_11 = __VLS_10({
            as: "div",
            role: "alert",
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        const __VLS_15 = __VLS_tryAsConstant((announcement.value));
        for (const [message, index] of __VLS_vFor(__VLS_nonNull(__VLS_15))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                key: (index),
            });
            (message);
            // @ts-ignore
            [announcement,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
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
