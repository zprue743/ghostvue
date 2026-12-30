import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostTabsContextKey, resolveTabsHtmlElement, } from './ghost-tabs';
import { createRegistrationOwner } from './registration-owner';
import { trackReactiveReads } from './track-reactive-reads';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button', value, 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const context = inject(ghostTabsContextKey);
    if (!context) {
        throw new Error('GhostTabsTrigger must be used inside GhostTabs');
    }
    const tabsContext = context;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveTabsHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const defaultTriggerId = useGhostId('ghost-tabs-trigger');
    const triggerId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : defaultTriggerId.value;
    });
    const panelId = computed(() => {
        trackReactiveReads(tabsContext.registryVersion);
        return tabsContext.getPanelId(value);
    });
    const owner = createRegistrationOwner(tabsContext.registerTrigger);
    owner.claim(value);
    watch([triggerId, () => disabled], ([id, disabled]) => {
        tabsContext.registerTrigger(value, id, disabled);
    }, { immediate: true });
    watch(() => disabled, (disabled) => {
        tabsContext.setTriggerDisabled(value, disabled);
    });
    watch(() => value, (value, previous) => {
        if (owner.release(previous)) {
            tabsContext.unregisterTrigger(previous);
        }
        owner.claim(value);
        tabsContext.registerTrigger(value, triggerId.value, disabled);
    });
    onUnmounted(() => {
        if (owner.release(value)) {
            tabsContext.unregisterTrigger(value);
        }
    });
    const active = computed(() => tabsContext.isSelected(value));
    const receivesTabStop = computed(() => !disabled && tabsContext.tabStopValue.value === value);
    const triggerAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'tabindex' &&
                key !== 'onClick' &&
                key !== 'onKeydown' &&
                key !== 'onFocus') {
                rest[key] = value;
            }
        }
        const customType = attrs['type'];
        const customTabindex = attrs['tabindex'];
        const tabIndex = customTabindex ?? (receivesTabStop.value ? 0 : -1);
        const base = {
            ...rest,
            ...disabledClickGuard(disabled),
            id: triggerId.value,
            role: 'tab',
            // Keep the consumer class beside the part class instead of replacing it.
            class: ['ghost-tabs-trigger', attrs.class],
            tabindex: tabIndex,
            'data-ghost-tabs-value': value,
            'aria-selected': String(active.value),
            'data-part': 'trigger',
            'data-ghost-tabs': '',
            'data-state': active.value ? 'active' : 'inactive',
        };
        if (panelId.value) {
            base['aria-controls'] = panelId.value;
        }
        if (isNativeButtonTag.value) {
            base['type'] = customType ?? 'button';
            base['disabled'] = disabled;
        }
        else if (isComponentHost.value) {
            base['disabled'] = disabled;
            if (customType !== undefined) {
                base['type'] = customType;
            }
        }
        else if (disabled) {
            base['aria-disabled'] = 'true';
        }
        return base;
    });
    function invokeAttrHandler(handler, event) {
        if (typeof handler === 'function') {
            ;
            handler(event);
        }
        else if (Array.isArray(handler)) {
            for (const fn of handler) {
                if (typeof fn === 'function') {
                    ;
                    fn(event);
                }
            }
        }
    }
    function handleClick(event) {
        if (disabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented) {
            return;
        }
        tabsContext.select(value);
    }
    function handleFocus(event) {
        invokeAttrHandler(attrs['onFocus'], event);
        if (event.defaultPrevented || disabled) {
            return;
        }
        if (tabsContext.activationMode.value === 'automatic') {
            tabsContext.select(value);
        }
    }
    function handleKeydown(event) {
        if (!disabled) {
            invokeAttrHandler(attrs['onKeydown'], event);
        }
        if (tabsContext.activationMode.value !== 'manual') {
            return;
        }
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }
        if (disabled) {
            event.preventDefault();
            return;
        }
        if (event.defaultPrevented) {
            return;
        }
        const el = element.value;
        if (el instanceof HTMLButtonElement) {
            return;
        }
        if (event.key === 'Enter' &&
            el instanceof HTMLAnchorElement &&
            el.hasAttribute('href')) {
            return;
        }
        event.preventDefault();
        tabsContext.select(value);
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
            ...{ 'onClick': {} }, ...{ 'onFocus': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onFocus': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.focus} */
            onFocus: (handleFocus),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_12 = {};
        // @ts-ignore
        [triggerAttrs,];
        var __VLS_10 = __VLS_9, __VLS_13 = __VLS_12;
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
