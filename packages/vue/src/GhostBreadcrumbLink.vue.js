import { computed, inject, mergeProps, useAttrs, useTemplateRef } from 'vue';
import { ghostBreadcrumbContextKey, resolveBreadcrumbHtmlElement, } from './ghost-breadcrumb';
import { useConfigField } from './ghost-config-provider';
import { plainLinkHost, resolvePlainLink } from './plain-link';
const { defineProps, defineExpose, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    defineOptions({ inheritAttrs: false });
    const __VLS_props = defineProps();
    const { 
    // No default on purpose: a config provider may decide.
    as, } = __VLS_props;
    const context = inject(ghostBreadcrumbContextKey);
    if (!context) {
        throw new Error('GhostBreadcrumbLink must be used inside GhostBreadcrumb');
    }
    const attrs = useAttrs();
    const hostRef = useTemplateRef({});
    const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value));
    const linkAttrs = {
        class: 'ghost-breadcrumb-link',
        'data-part': 'link',
    };
    const resolveLink = useConfigField('resolveLink');
    const routed = computed(() => {
        const resolved = as === undefined ? resolvePlainLink(attrs, resolveLink.value) : undefined;
        return resolved && plainLinkHost(attrs, resolved);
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
        __VLS_withDotValue(routed, {});
        const __VLS_0 = (routed.value?.as ?? as ?? 'a');
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "host", ...(__VLS_unwrap(mergeProps, {})(routed.value?.attrs ?? __VLS_ctx.$attrs, __VLS_unwrap(linkAttrs, {}))),
        }));
        const __VLS_2 = __VLS_1({
            ref: "host",
            ...(__VLS_unwrap(mergeProps, {})(routed.value?.attrs ?? __VLS_ctx.$attrs, __VLS_unwrap(linkAttrs, {}))),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_5;
        var __VLS_3;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        var __VLS_8 = {};
        // @ts-ignore
        [routed, routed, mergeProps, $attrs, linkAttrs,];
        var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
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
