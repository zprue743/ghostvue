import { computed, inject, onUnmounted, useAttrs, useTemplateRef, watch, } from 'vue';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostSegmentedControlContextKey, resolveSegmentedControlHtmlElement, } from './ghost-segmented-control';
import { createRegistrationOwner } from './registration-owner';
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
    const context = inject(ghostSegmentedControlContextKey);
    if (!context) {
        throw new Error('GhostSegmentedControlItem must be used inside GhostSegmentedControl');
    }
    const group = context;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveSegmentedControlHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const defaultItemId = useGhostId('ghost-segmented-control-item');
    const itemId = computed(() => {
        const custom = attrs['id'];
        return typeof custom === 'string' && custom.length > 0
            ? custom
            : defaultItemId.value;
    });
    const itemDisabled = computed(() => disabled || group.groupDisabled.value);
    const owner = createRegistrationOwner(group.registerItem);
    owner.claim(value);
    // Synchronous registration keeps indicator CSS variables correct during SSR.
    group.registerItem(value, itemDisabled.value);
    watch([() => value, () => itemDisabled.value], ([value, disabled]) => {
        group.registerItem(value, disabled);
    });
    watch(() => itemDisabled.value, (disabled) => {
        group.setItemDisabled(value, disabled);
    });
    watch(() => value, (value, previous) => {
        if (owner.release(previous)) {
            group.unregisterItem(previous);
        }
        owner.claim(value);
        group.registerItem(value, itemDisabled.value);
    });
    onUnmounted(() => {
        if (owner.release(value)) {
            group.unregisterItem(value);
        }
    });
    const pressed = computed(() => group.isPressed(value));
    const receivesTabStop = computed(() => !itemDisabled.value && group.tabStopValue.value === value);
    const itemAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'id' &&
                key !== 'type' &&
                key !== 'role' &&
                key !== 'class' &&
                key !== 'tabindex' &&
                key !== 'onClick' &&
                key !== 'onKeydown') {
                rest[key] = value;
            }
        }
        const customType = attrs['type'];
        const customRole = attrs['role'];
        const customTabindex = attrs['tabindex'];
        const extraClass = attrs.class;
        const base = {
            ...rest,
            ...disabledClickGuard(itemDisabled.value),
            id: itemId.value,
            class: extraClass
                ? ['ghost-segmented-control-item', extraClass]
                : 'ghost-segmented-control-item',
            'data-ghost-segmented-control-value': value,
            'aria-pressed': pressed.value ? 'true' : 'false',
            'data-part': 'item',
            'data-ghost-segmented-control': '',
            'data-state': pressed.value ? 'on' : 'off',
        };
        if (isNativeButtonTag.value) {
            base['type'] = customType ?? 'button';
            base['disabled'] = itemDisabled.value || undefined;
        }
        else if (isComponentHost.value) {
            base['disabled'] = itemDisabled.value;
            if (customType !== undefined) {
                base['type'] = customType;
            }
        }
        else {
            base['role'] = customRole ?? 'button';
            base['tabindex'] = customTabindex ?? (receivesTabStop.value ? 0 : -1);
            if (itemDisabled.value) {
                base['aria-disabled'] = 'true';
            }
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
        if (itemDisabled.value) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        invokeAttrHandler(attrs['onClick'], event);
        if (event.defaultPrevented) {
            return;
        }
        group.toggle(value);
    }
    function handleKeydown(event) {
        if (!itemDisabled.value) {
            invokeAttrHandler(attrs['onKeydown'], event);
        }
        if (event.key !== 'Enter' && event.key !== ' ') {
            return;
        }
        if (itemDisabled.value) {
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
        group.toggle(value);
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
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(itemAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(itemAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.keydown} */
            onKeydown: (handleKeydown),
        };
        void __VLS_7;
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_11 = {};
        // @ts-ignore
        [itemAttrs,];
        var __VLS_9 = __VLS_8, __VLS_12 = __VLS_11;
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
