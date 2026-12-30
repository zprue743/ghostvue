import { computed, inject, onBeforeUnmount, useAttrs, useTemplateRef, watch, } from 'vue';
import { resolveGhostLinkHtmlElement } from './ghost-link';
import { ghostScrollSpyContextKey, isScrollSpyPlainActivation, normalizeScrollSpyTargetId, resolveScrollSpyHtmlElement, } from './ghost-scroll-spy';
import { useGhostLink } from './use-ghost-link';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { target, href = '', as = 'a', 
    // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
    disabled = false, } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const scrollSpyContext = inject(ghostScrollSpyContextKey, null);
    if (scrollSpyContext === null) {
        throw new Error('GhostScrollSpyLink must be used inside GhostScrollSpy');
    }
    const registrationId = Symbol('ghost-scroll-spy-link');
    const hostRef = useTemplateRef({});
    const element = computed(() => {
        const fromHost = resolveGhostLinkHtmlElement(hostRef.value);
        if (fromHost) {
            return fromHost;
        }
        return resolveScrollSpyHtmlElement(hostRef.value);
    });
    const targetId = computed(() => normalizeScrollSpyTargetId(target));
    const resolvedHref = computed(() => href.length > 0 ? href : `#${targetId.value}`);
    const relAttr = computed(() => {
        const value = attrs['rel'];
        return typeof value === 'string' ? value : undefined;
    });
    const active = computed(() => scrollSpyContext.isActive(targetId.value, registrationId));
    const { isDisabled, isComponentHost, rootProps } = useGhostLink({
        as: () => as,
        disabled: () => disabled,
        href: () => resolvedHref.value,
        rel: () => relAttr.value,
    });
    function getLinkElement() {
        return element.value;
    }
    watch([targetId, () => disabled], () => {
        scrollSpyContext.registerItem(registrationId, targetId.value, disabled, getLinkElement);
    }, { immediate: true });
    watch(element, () => {
        scrollSpyContext.registerItem(registrationId, targetId.value, disabled, getLinkElement);
    });
    onBeforeUnmount(() => {
        scrollSpyContext.unregisterItem(registrationId);
    });
    const hostAttrs = computed(() => {
        const rest = {};
        for (const [key, value] of Object.entries(attrs)) {
            if (key === 'href' || key === 'rel') {
                continue;
            }
            rest[key] = value;
        }
        const merged = {
            ...rest,
            ...rootProps.value,
            class: ['ghost-scroll-spy-link', attrs.class, rootProps.value.class],
            'data-part': 'link',
        };
        if (active.value && !isDisabled.value) {
            merged['data-state'] = 'active';
            merged['aria-current'] = 'location';
        }
        if (isComponentHost.value) {
            if (isDisabled.value) {
                merged['disabled'] = true;
            }
            else {
                merged['href'] = resolvedHref.value;
            }
        }
        return merged;
    });
    function handleClick(event) {
        if (scrollSpyContext === null || disabled) {
            return;
        }
        if (!isScrollSpyPlainActivation(event)) {
            return;
        }
        const target = typeof document !== 'undefined'
            ? document.getElementById(targetId.value)
            : null;
        if (!target) {
            return;
        }
        scrollSpyContext.handleActivate({
            id: targetId.value,
            element: target,
            event,
        });
    }
    function handleActivationCapture(event) {
        if (!isDisabled.value) {
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
        focus(options) {
            if (disabled) {
                return;
            }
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
            ...{ 'onClick': {} }, ...{ 'onAuxclick': {} }, ...{ 'onClick': {} }, ref: "host", ...(__VLS_unwrap(hostAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onAuxclick': {} },
            ...{ 'onClick': {} },
            ref: "host",
            ...(__VLS_unwrap(hostAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleActivationCapture),
        };
        void __VLS_6;
        const __VLS_7 = {
            /** @type {typeof __VLS_5.auxclick} */
            onAuxclick: (handleActivationCapture),
        };
        void __VLS_7;
        const __VLS_8 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (handleClick),
        };
        void __VLS_8;
        var __VLS_9;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_13({
            active: (__VLS_unwrap(active, {})),
            target: (__VLS_unwrap(targetId, {})),
        });
        // @ts-ignore
        [hostAttrs, active, targetId,];
        var __VLS_10 = __VLS_9;
        // @ts-ignore
        [];
        return {
            __VLS_TemplateRefs: {},
        };
    };
    void [__VLS_template, {}];
    return {};
})()) => ({}));
export default {};
