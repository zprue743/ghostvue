import { computed, onBeforeUpdate, onUpdated, toRefs, useAttrs, useTemplateRef, } from 'vue';
import { useConfigField, useConfigMessages } from './ghost-config-provider';
import { plainLinkHost, resolvePlainLink } from './plain-link';
import { useGhostPagination } from './use-ghost-pagination';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultPage: 1,
    siblingCount: 1,
    boundaryCount: 1,
    showEdges: true,
    disabled: false,
    messages: undefined,
    ariaLabel: undefined,
    getPageLabel: undefined,
    getPageHref: undefined,
    previousLabel: undefined,
    nextLabel: undefined,
    firstLabel: undefined,
    lastLabel: undefined,
    ellipsisLabel: undefined,
});
const emit = defineEmits();
const attrs = useAttrs();
const root = useTemplateRef('root');
const list = useTemplateRef('list');
// The older single-string props are the more specific choice, so they win.
const messages = useConfigMessages('pagination', () => props.messages);
const { page, pageCount, range, rootProps, listProps, firstProps, previousProps, nextProps, lastProps, pageButtonProps, ellipsisMarkerProps, } = useGhostPagination({
    ...toRefs(props),
    ariaLabel: () => props.ariaLabel ?? messages.value?.label,
    getPageLabel: () => props.getPageLabel ?? messages.value?.page,
    previousLabel: () => props.previousLabel ?? messages.value?.previous,
    nextLabel: () => props.nextLabel ?? messages.value?.next,
    firstLabel: () => props.firstLabel ?? messages.value?.first,
    lastLabel: () => props.lastLabel ?? messages.value?.last,
    ellipsisLabel: () => props.ellipsisLabel ?? messages.value?.ellipsis,
    onChange: (next) => {
        emit('update:modelValue', next);
    },
});
const showEdges = computed(() => props.showEdges);
const resolveLink = useConfigField('resolveLink');
/** The button of a control, or its link when the app gives pages an address. */
function control(button, target) {
    if (!props.getPageHref)
        return { as: 'button', attrs: { ...button } };
    const link = {
        'data-part': button['data-part'],
        'data-disabled': button['data-disabled'],
        'aria-label': button['aria-label'],
        'aria-current': button['aria-current'],
    };
    if (link['data-disabled'] === undefined) {
        const attrs = { ...link, href: props.getPageHref(target) };
        return plainLinkHost(attrs, resolvePlainLink(attrs, resolveLink.value));
    }
    // Nowhere to go: no address, so the role and the tab stop are stated.
    const attrs = {
        ...link,
        role: 'link',
        'aria-disabled': 'true',
        tabindex: props.disabled ? -1 : 0,
    };
    return { as: 'a', attrs };
}
const first = computed(() => control(firstProps.value, 1));
const previous = computed(() => control(previousProps.value, page.value - 1));
const next = computed(() => control(nextProps.value, page.value + 1));
const last = computed(() => control(lastProps.value, pageCount.value));
const entries = computed(() => range.value.map((entry) => entry.type === 'page'
    ? { ...entry, control: control(pageButtonProps(entry.page), entry.page) }
    : entry));
const navBindings = computed(() => {
    const rootBase = rootProps.value;
    const extraClass = attrs.class;
    return {
        ...attrs,
        ...rootBase,
        class: extraClass ? [rootBase.class, extraClass] : rootBase.class,
    };
});
function focusCurrentOrFirst(options) {
    // A disabled link can still take focus, unlike a disabled button.
    if (props.disabled)
        return;
    const target = list.value?.querySelector('[aria-current="page"]') ??
        list.value?.querySelector('[aria-label]');
    target?.focus(options);
}
/*
 * A control loses focus when the pagination is disabled, usually while a page
 * loads, and when a render removes its button. Focus then falls to the page, so
 * give it back: to the same control once it is enabled again, or to the current
 * page if the button is gone. Focus that moved elsewhere in the meantime wins.
 */
let lostControl;
function forgetLostControl() {
    lostControl = undefined;
}
onBeforeUpdate(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && list.value?.contains(active)) {
        lostControl = active;
    }
});
onUpdated(() => {
    if (!lostControl)
        return;
    if (props.disabled) {
        // Removes itself at the next focus, wherever that is.
        document.addEventListener('focusin', forgetLostControl, { once: true });
        return;
    }
    if (document.activeElement === document.body) {
        if (lostControl.isConnected)
            lostControl.focus({ preventScroll: true });
        else
            focusCurrentOrFirst({ preventScroll: true });
    }
    forgetLostControl();
});
const __VLS_slots = defineSlots();
void __VLS_slots;
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    focus: focusCurrentOrFirst,
    blur() {
        const active = list.value?.querySelector(':focus');
        if (active instanceof HTMLElement)
            active.blur();
        root.value?.blur();
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultPage: 1,
    siblingCount: 1,
    boundaryCount: 1,
    showEdges: true,
    disabled: false,
    messages: undefined,
    ariaLabel: undefined,
    getPageLabel: undefined,
    getPageHref: undefined,
    previousLabel: undefined,
    nextLabel: undefined,
    firstLabel: undefined,
    lastLabel: undefined,
    ellipsisLabel: undefined,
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
    __VLS_withDotValue(showEdges, {});
    __VLS_withDotValue(first, {});
    __VLS_withDotValue(previous, {});
    __VLS_withDotValue(page, {});
    __VLS_withDotValue(next, {});
    __VLS_withDotValue(last, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ref: "root",
        ...(__VLS_unwrap(navBindings, {})),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
        ref: "list",
        ...(__VLS_unwrap(listProps, {})),
    });
    if (showEdges.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            'data-part': "item",
            role: "listitem",
        });
        const __VLS_0 = (first.value.as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...(first.value.attrs),
        }));
        const __VLS_2 = __VLS_1({
            ...(first.value.attrs),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_7 = __VLS_asFunctionalSlot(__VLS_slots.first);
        __VLS_7({});
        // @ts-ignore
        [navBindings, listProps, showEdges, first, first,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        'data-part': "item",
        role: "listitem",
    });
    const __VLS_8 = (previous.value.as);
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...(previous.value.attrs),
    }));
    const __VLS_10 = __VLS_9({
        ...(previous.value.attrs),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    var __VLS_11;
    const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
    const __VLS_15 = __VLS_asFunctionalSlot(__VLS_slots.previous);
    __VLS_15({});
    // @ts-ignore
    [previous, previous,];
    const __VLS_16 = __VLS_tryAsConstant((__VLS_unwrap(entries, {})));
    for (const [entry] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (entry.type === 'page'
                ? `page-${entry.page}`
                : `ellipsis-${entry.placement}`),
        });
        if (entry.type === 'ellipsis') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                'data-part': "item",
                role: "listitem",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...(__VLS_unwrap(ellipsisMarkerProps, {})),
            });
            const __VLS_18 = __VLS_asFunctionalSlot(__VLS_slots.ellipsis);
            __VLS_18({
                placement: (entry.placement),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                'data-part': "item",
                role: "listitem",
            });
            const __VLS_19 = (entry.control.as);
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                ...(entry.control.attrs),
            }));
            const __VLS_21 = __VLS_20({
                ...(entry.control.attrs),
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            const __VLS_26 = __VLS_asFunctionalSlot(__VLS_slots.page);
            __VLS_26({
                page: (entry.page),
                current: (entry.page === page.value),
            });
            (entry.page);
            // @ts-ignore
            [entries, ellipsisMarkerProps, page,];
        }
        // @ts-ignore
        [];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
        'data-part': "item",
        role: "listitem",
    });
    const __VLS_27 = (next.value.as);
    // @ts-ignore
    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
        // @ts-ignore
        ...(next.value.attrs),
    }));
    const __VLS_29 = __VLS_28({
        ...(next.value.attrs),
    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
    var __VLS_30;
    const { default: __VLS_32 } = __VLS_nonNull(__VLS_30.slots);
    const __VLS_34 = __VLS_asFunctionalSlot(__VLS_slots.next);
    __VLS_34({});
    // @ts-ignore
    [next, next,];
    if (showEdges.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            'data-part': "item",
            role: "listitem",
        });
        const __VLS_35 = (last.value.as);
        // @ts-ignore
        const __VLS_36 = __VLS_asFunctionalComponent1(__VLS_35, new __VLS_35({
            // @ts-ignore
            ...(last.value.attrs),
        }));
        const __VLS_37 = __VLS_36({
            ...(last.value.attrs),
        }, ...__VLS_functionalComponentArgsRest(__VLS_36));
        var __VLS_38;
        const { default: __VLS_40 } = __VLS_nonNull(__VLS_38.slots);
        const __VLS_42 = __VLS_asFunctionalSlot(__VLS_slots.last);
        __VLS_42({});
        // @ts-ignore
        [showEdges, last, last,];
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
