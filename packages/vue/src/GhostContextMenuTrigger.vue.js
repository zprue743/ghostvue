import { computed, inject, onUnmounted, provide, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { ghostContextMenuCompositeKey, ghostContextMenuContextKey, ghostContextMenuFocusStateKey, resolveContextMenuHtmlElement, } from './ghost-context-menu';
import { invokeAttrHandler } from './invoke-attr-handler';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'span', 
    // Vue already casts an absent Boolean prop to `false`; the default keeps it
    // in the manifest and docs API table.
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
    disabled = false, longPressDelay = 500, focusTarget = 'self', } = __VLS_props;
    const injected = inject(ghostContextMenuContextKey);
    if (!injected) {
        throw new Error('GhostContextMenuTrigger must be used inside GhostContextMenu');
    }
    const context = injected;
    const focusState = inject(ghostContextMenuFocusStateKey, null);
    const isDescendant = computed(() => focusTarget === 'descendant');
    watch(() => focusTarget, (mode) => {
        if (focusState)
            focusState.focusTarget.value = mode;
    }, { immediate: true });
    // Before-open handshake (composite trigger amendment): a composite inside the
    // wrapper registers here. The injection key is internal, not public API.
    const composite = shallowRef(null);
    provide(ghostContextMenuCompositeKey, {
        focusTarget: () => focusTarget,
        register(entry) {
            composite.value = entry;
            return () => {
                if (composite.value === entry)
                    composite.value = null;
            };
        },
    });
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveContextMenuHtmlElement(hostRef.value));
    const triggerId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : context.defaultTriggerId.value;
    });
    watch(triggerId, (id) => {
        context.setTriggerId(id === context.defaultTriggerId.value ? null : id);
    }, { immediate: true });
    watch(element, (el) => {
        context.setTriggerElement(el);
    }, { immediate: true, flush: 'post' });
    const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
    let longPressTimer;
    let longPressPointerId;
    let longPressStartX = 0;
    let longPressStartY = 0;
    let clearSuppressedContextMenu;
    function clearLongPress() {
        if (longPressTimer !== undefined) {
            clearTimeout(longPressTimer);
            longPressTimer = undefined;
        }
        longPressPointerId = undefined;
    }
    function restoreDescendantFocus() {
        const entry = composite.value;
        if (entry) {
            entry.restoreFocus();
            return;
        }
        element.value
            ?.querySelector('[tabindex="0"]')
            ?.focus({ preventScroll: true });
    }
    if (focusState) {
        focusState.restoreDescendant.value = restoreDescendantFocus;
    }
    onUnmounted(() => {
        if (focusState?.restoreDescendant.value === restoreDescendantFocus) {
            focusState.restoreDescendant.value = null;
            focusState.restoreTarget.value = null;
        }
        clearLongPress();
        clearSuppressedContextMenu?.();
        context.setTriggerElement(null);
        context.setTriggerId(null);
    });
    /**
     * Descendant mode: asks the registered composite which element the menu is
     * for, or, without one, accepts a focused element inside the wrapper that is
     * the event's origin or contains it. `null` vetoes the open.
     */
    function resolveRestoreTarget(source, origin) {
        const entry = composite.value;
        if (entry) {
            return entry.resolve(source, origin);
        }
        const wrapper = element.value;
        const active = document.activeElement;
        if (!wrapper ||
            !(active instanceof HTMLElement) ||
            active === wrapper ||
            !wrapper.contains(active) ||
            !origin ||
            !(active === origin || active.contains(origin))) {
            return null;
        }
        return active;
    }
    function openDescendant(source, origin, point) {
        if (disabled) {
            return false;
        }
        const target = resolveRestoreTarget(source, origin);
        if (!target) {
            return false;
        }
        if (focusState)
            focusState.restoreTarget.value = target;
        if (point) {
            context.openAtPointer(point.x, point.y);
        }
        else {
            // Keyboard opening anchors at the restore target, not the wrapper.
            const rect = target.getBoundingClientRect();
            context.openAtPointer(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
        return true;
    }
    function openAtClientPoint(clientX, clientY) {
        if (disabled) {
            return false;
        }
        const el = element.value;
        if (el && document.activeElement !== el && !context.isOpen.value) {
            el.focus({ preventScroll: true });
        }
        context.openAtPointer(clientX, clientY);
        return true;
    }
    function openAtKeyboard() {
        if (disabled) {
            return false;
        }
        const el = element.value;
        if (!el) {
            return false;
        }
        const rect = el.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        return openAtClientPoint(x, y);
    }
    function handleContextMenu(event) {
        invokeAttrHandler(attrs['onContextmenu'], event);
        if (disabled || event.defaultPrevented) {
            return;
        }
        const opened = isDescendant.value
            ? openDescendant('pointer', event.target instanceof Element ? event.target : null, { x: event.clientX, y: event.clientY })
            : openAtClientPoint(event.clientX, event.clientY);
        if (opened) {
            event.preventDefault();
        }
    }
    let longPressOrigin = null;
    function handlePointerDown(event) {
        // A new press is a new gesture, so its contextmenu is not the long-press echo.
        clearSuppressedContextMenu?.();
        // Consumer listeners run first, and a prevented pointerdown (here, or on a
        // descendant such as a listbox option) opts out of long-press opening, as
        // a prevented contextmenu or keydown does.
        invokeAttrHandler(attrs['onPointerdown'], event);
        if (disabled || event.defaultPrevented || event.button !== 0) {
            return;
        }
        if (event.pointerType === 'mouse') {
            return;
        }
        clearLongPress();
        longPressPointerId = event.pointerId;
        longPressStartX = event.clientX;
        longPressStartY = event.clientY;
        longPressOrigin = event.target instanceof Element ? event.target : null;
        longPressTimer = setTimeout(() => {
            longPressTimer = undefined;
            if (longPressPointerId === undefined) {
                return;
            }
            const opened = isDescendant.value
                ? openDescendant('long-press', longPressOrigin, {
                    x: longPressStartX,
                    y: longPressStartY,
                })
                : openAtClientPoint(longPressStartX, longPressStartY);
            if (opened) {
                if (isDescendant.value)
                    composite.value?.longPressOpened();
                // Suppress the synthetic contextmenu some platforms emit after long-press.
                const host = element.value;
                const suppressFollowingContextMenu = (menuEvent) => {
                    menuEvent.preventDefault();
                    clearSuppressedContextMenu?.();
                };
                clearSuppressedContextMenu = () => {
                    host?.removeEventListener('contextmenu', suppressFollowingContextMenu, true);
                    clearSuppressedContextMenu = undefined;
                };
                host?.addEventListener('contextmenu', suppressFollowingContextMenu, true);
            }
            longPressPointerId = undefined;
        }, longPressDelay);
    }
    function handlePointerMove(event) {
        invokeAttrHandler(attrs['onPointermove'], event);
        if (longPressPointerId === undefined ||
            event.pointerId !== longPressPointerId) {
            return;
        }
        const deltaX = Math.abs(event.clientX - longPressStartX);
        const deltaY = Math.abs(event.clientY - longPressStartY);
        if (deltaX > LONG_PRESS_MOVE_TOLERANCE_PX ||
            deltaY > LONG_PRESS_MOVE_TOLERANCE_PX) {
            clearLongPress();
        }
    }
    function handlePointerUp(event) {
        invokeAttrHandler(attrs['onPointerup'], event);
        if (longPressPointerId === undefined ||
            event.pointerId !== longPressPointerId) {
            return;
        }
        clearLongPress();
    }
    function handlePointerCancel(event) {
        invokeAttrHandler(attrs['onPointercancel'], event);
        if (longPressPointerId === undefined ||
            event.pointerId !== longPressPointerId) {
            return;
        }
        clearLongPress();
    }
    function handleKeydown(event) {
        if (!disabled) {
            invokeAttrHandler(attrs['onKeydown'], event);
        }
        if (event.defaultPrevented || disabled) {
            return;
        }
        if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
            if (isDescendant.value) {
                if (openDescendant('keyboard', document.activeElement, null)) {
                    event.preventDefault();
                }
                return;
            }
            event.preventDefault();
            openAtKeyboard();
        }
    }
    const triggerAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'onContextmenu' &&
                key !== 'onKeydown' &&
                key !== 'onPointerdown' &&
                key !== 'onPointermove' &&
                key !== 'onPointerup' &&
                key !== 'onPointercancel') {
                rest[key] = value;
            }
        }
        if (isDescendant.value) {
            // A passive wrapper: no tab stop of its own and no popup semantics, which
            // `listbox` / `option` and a generic wrapper do not support.
            return {
                ...rest,
                id: triggerId.value,
                'data-part': 'trigger',
                'data-state': context.isOpen.value ? 'open' : 'closed',
            };
        }
        return {
            ...rest,
            id: triggerId.value,
            tabindex: rest['tabindex'] ?? 0,
            'aria-haspopup': 'menu',
            'aria-controls': context.isOpen.value ? context.contentId.value : undefined,
            'data-part': 'trigger',
            'data-state': context.isOpen.value ? 'open' : 'closed',
            'aria-disabled': disabled ? 'true' : undefined,
        };
    });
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
        const __VLS_0 = (as);
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onContextmenu': {} }, ...{ 'onKeydown': {} }, ...{ 'onPointerdown': {} }, ...{ 'onPointermove': {} }, ...{ 'onPointerup': {} }, ...{ 'onPointercancel': {} }, ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onContextmenu': {} },
            ...{ 'onKeydown': {} },
            ...{ 'onPointerdown': {} },
            ...{ 'onPointermove': {} },
            ...{ 'onPointerup': {} },
            ...{ 'onPointercancel': {} },
            ref: "host",
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.contextmenu} */
            onContextmenu: (handleContextMenu),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.pointerdown} */
            onPointerdown: (handlePointerDown),
        };
        void __VLS_8;
        const __VLS_9 = {
            /** @type {typeof __VLS_5.pointermove} */
            onPointermove: (handlePointerMove),
        };
        void __VLS_9;
        const __VLS_10 = {
            /** @type {typeof __VLS_5.pointerup} */
            onPointerup: (handlePointerUp),
        };
        void __VLS_10;
        const __VLS_11 = {
            /** @type {typeof __VLS_5.pointercancel} */
            onPointercancel: (handlePointerCancel),
        };
        void __VLS_11;
        var __VLS_12;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_15 = {};
        // @ts-ignore
        [triggerAttrs,];
        var __VLS_13 = __VLS_12, __VLS_16 = __VLS_15;
        // @ts-ignore
        [];
        return {
            __VLS_Slots: {},
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
