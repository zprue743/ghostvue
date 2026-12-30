import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import { watchEarlyCancellation, watchClickCancellation, } from './click-cancellation';
import { disabledClickGuard } from './disabled-click-guard';
import { ghostPopoverContextKey, resolvePopoverHtmlElement, } from './ghost-popover';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { as = 'button', 
    // Vue already casts an absent Boolean prop to `false`; the default keeps it
    // in the manifest and docs API table.
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment
    disabled = false, } = __VLS_props;
    const injected = inject(ghostPopoverContextKey);
    if (!injected) {
        throw new Error('GhostPopoverClose must be used inside GhostPopover');
    }
    const context = injected;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolvePopoverHtmlElement(hostRef.value));
    const isNativeButtonTag = computed(() => as === 'button');
    const isComponentHost = computed(() => typeof as !== 'string');
    const closeAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key !== 'type' &&
                key !== 'role' &&
                key !== 'tabindex' &&
                key !== 'onClick' &&
                key !== 'onKeydown') {
                rest[key] = value;
            }
        }
        const customType = attrs['type'];
        const customRole = attrs['role'];
        const customTabindex = attrs['tabindex'];
        const base = {
            ...rest,
            ...disabledClickGuard(disabled),
            'data-part': 'close',
        };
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
        else {
            base['role'] = customRole ?? 'button';
            base['tabindex'] = customTabindex ?? (disabled ? undefined : 0);
            if (disabled) {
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
        if (disabled) {
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
        }
        const isCancelled = watchClickCancellation(event, as);
        invokeAttrHandler(attrs['onClick'], event);
        if (!isCancelled()) {
            context.close();
        }
    }
    function handleKeydown(event) {
        if (!disabled) {
            invokeAttrHandler(attrs['onKeydown'], event);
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
        context.close();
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
            ...{ 'onVue:mounted': {} }, ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, ref: "host", ...(__VLS_unwrap(closeAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onVue:mounted': {} },
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            ref: "host",
            ...(__VLS_unwrap(closeAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.vnodeMounted} */
            onVnodeMounted: (__VLS_unwrap(watchEarlyCancellation, {})),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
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
        [closeAttrs, watchEarlyCancellation,];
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
