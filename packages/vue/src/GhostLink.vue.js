import { computed, useAttrs, useTemplateRef } from 'vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { useConfigField } from './ghost-config-provider';
import { resolveGhostLinkHtmlElement } from './ghost-link';
import { linkText, mergeResolvedLink, resolvePlainLink } from './plain-link';
import { useGhostLink } from './use-ghost-link';
const { defineProps, defineSlots, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({
        inheritAttrs: false,
    });
    const __VLS_props = defineProps();
    const { 
    // No default on purpose: a config provider may decide.
    as, 
    // Vue already casts an absent Boolean prop to `false`, so the lint rule
    // sees these defaults as redundant; they keep the default in the manifest
    // and docs API table.
    /* eslint-disable @typescript-eslint/no-useless-default-assignment */
    disabled = false, external = false, 
    /* eslint-enable @typescript-eslint/no-useless-default-assignment */
    newTabLabel = 'Opens in new tab', } = __VLS_props;
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveGhostLinkHtmlElement(hostRef.value));
    const hrefAttr = computed(() => {
        const value = attrs['href'];
        return typeof value === 'string' && value.length > 0 ? value : undefined;
    });
    const targetAttr = computed(() => {
        const value = attrs['target'];
        return typeof value === 'string' ? value : undefined;
    });
    const relAttr = computed(() => {
        const value = attrs['rel'];
        return typeof value === 'string' ? value : undefined;
    });
    const resolveLink = useConfigField('resolveLink');
    const resolved = computed(() => as !== undefined || disabled || external
        ? undefined
        : resolvePlainLink(attrs, resolveLink.value));
    const hostElement = computed(() => as ?? resolved.value?.as ?? 'a');
    const newTabHintText = computed(() => ` (${newTabLabel})`);
    const { isDisabled, isComponentHost, showExternalIndicator, showNewTabHint, rootProps, } = useGhostLink({
        as: hostElement,
        disabled: () => disabled,
        external: () => external,
        href: () => linkText(resolved.value?.['href']) ?? hrefAttr.value,
        target: () => targetAttr.value ?? linkText(resolved.value?.['target']),
        rel: () => relAttr.value ?? linkText(resolved.value?.['rel']),
    });
    const hostAttrs = computed(() => {
        const rest = mergeResolvedLink(resolved.value, attrs);
        const merged = {
            ...rest,
            ...rootProps.value,
            class: [rest['class'], rootProps.value.class],
        };
        if (isDisabled.value && isComponentHost.value) {
            merged['disabled'] = true;
        }
        return merged;
    });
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
            if (isDisabled.value) {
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
        __VLS_withDotValue(showExternalIndicator, {});
        __VLS_withDotValue(showNewTabHint, {});
        const __VLS_0 = (__VLS_unwrap(hostElement, {}));
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onAuxclick': {} }, ref: "host", ...(__VLS_unwrap(hostAttrs, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            ...{ 'onAuxclick': {} },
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
        var __VLS_8;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_12 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_12({});
        if (showExternalIndicator.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "external-icon",
                'aria-hidden': "true",
            });
            const __VLS_14 = __VLS_asFunctionalSlot(__VLS_slots.externalIndicator);
            __VLS_14({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
                width: "1em",
                height: "1em",
                viewBox: "0 0 16 16",
                fill: "none",
                xmlns: "http://www.w3.org/2000/svg",
                focusable: "false",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M5.75 3.5H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.75M10 2.5h3.5V6M9 7 13.5 2.5",
                stroke: "currentColor",
                'stroke-width': "1.25",
                'stroke-linecap': "round",
                'stroke-linejoin': "round",
            });
        }
        if (showNewTabHint.value) {
            const __VLS_15 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            }));
            const __VLS_17 = __VLS_16({}, ...__VLS_functionalComponentArgsRest(__VLS_16));
            var __VLS_18;
            const { default: __VLS_20 } = __VLS_nonNull(__VLS_18.slots);
            (__VLS_unwrap(newTabHintText, {}));
            // @ts-ignore
            [hostElement, hostAttrs, showExternalIndicator, showNewTabHint, newTabHintText,];
        }
        // @ts-ignore
        [];
        var __VLS_9 = __VLS_8;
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
