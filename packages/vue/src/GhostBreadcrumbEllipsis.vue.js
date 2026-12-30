import { computed, inject, useAttrs, useTemplateRef } from 'vue';
import GhostPopover from './GhostPopover.vue';
import GhostPopoverContent from './GhostPopoverContent.vue';
import GhostPopoverTrigger from './GhostPopoverTrigger.vue';
import { ghostBreadcrumbContextKey, resolveBreadcrumbHtmlElement, } from './ghost-breadcrumb';
import { isNavigationClick } from './ghost-navigation-shell';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    label: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const context = inject(ghostBreadcrumbContextKey);
if (!context) {
    throw new Error('GhostBreadcrumbEllipsis must be used inside GhostBreadcrumb');
}
const attrs = useAttrs();
const hostRef = useTemplateRef({});
const element = computed(() => resolveBreadcrumbHtmlElement(hostRef.value));
// Themed wrappers mark the host with `data-themed`. The popover content is
// portaled to `body`, outside the trail and usually outside any `.ghost-theme`
// ancestor, so the marker is mirrored onto the trigger and the content.
// Without it no theme rule can reach the body-level panel, which then renders
// as transparent, unlayered text over the page (GHO-223).
const themedMarker = computed(() => 'data-themed' in attrs ? { 'data-themed': '' } : {});
const triggerAttrs = computed(() => ({
    'aria-label': props.label ??
        context.messages.value?.ellipsis ??
        'Show more breadcrumb segments',
    class: 'ghost-breadcrumb-ellipsis',
    'data-part': 'ellipsis',
    ...themedMarker.value,
}));
let __VLS_exposed;
defineExpose({
    get element() {
        return element.value;
    },
    focus(options) {
        const button = element.value?.querySelector('button');
        button?.focus(options);
    },
    blur() {
        const button = element.value?.querySelector('button');
        button?.blur();
    },
});
const __VLS_defaults = {
    label: undefined,
};
void __VLS_defaults;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ref: "host",
        ...{ class: "ghost-breadcrumb-ellipsis-host" },
        'data-part': "ellipsis",
    });
    (__VLS_ctx.$attrs);
    /** @type {__VLS_StyleScopedClasses['ghost-breadcrumb-ellipsis-host']} */ ;
    const __VLS_0 = GhostPopover || GhostPopover;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
    // @ts-ignore
    }));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ close }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        const __VLS_6 = GhostPopoverTrigger || GhostPopoverTrigger;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
            // @ts-ignore
            ...(__VLS_unwrap(triggerAttrs, {})),
        }));
        const __VLS_8 = __VLS_7({
            ...(__VLS_unwrap(triggerAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_13 = __VLS_asFunctionalSlot(__VLS_slots.icon);
        __VLS_13({});
        // @ts-ignore
        [$attrs, triggerAttrs,];
        const __VLS_14 = GhostPopoverContent || GhostPopoverContent;
        // @ts-ignore
        const __VLS_15 = __VLS_asFunctionalComponent1(__VLS_14, new __VLS_14({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "ghost-breadcrumb-ellipsis-content" }, ...(__VLS_unwrap(themedMarker, {})),
        }));
        const __VLS_16 = __VLS_15({
            ...{ 'onClick': {} },
            ...{ class: "ghost-breadcrumb-ellipsis-content" },
            ...(__VLS_unwrap(themedMarker, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_15));
        let __VLS_19;
        const __VLS_20 = {
            /** @type {typeof __VLS_19.click} */
            onClick: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(isNavigationClick, {})($event) && close());
                // @ts-ignore
                [themedMarker, isNavigationClick,];
            },
        };
        void __VLS_20;
        /** @type {__VLS_StyleScopedClasses['ghost-breadcrumb-ellipsis-content']} */ ;
        var __VLS_17;
        var __VLS_18;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_17.slots);
        const __VLS_23 = __VLS_asFunctionalSlot(__VLS_slots['default']);
        __VLS_23({});
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
