import { computed, onBeforeUpdate, shallowRef, useAttrs, useTemplateRef, watch, } from 'vue';
import { resolveCitationDestination } from './citation-destination';
import CitationLink from './CitationLink.vue';
import { useConsumerScopeAttrs } from './consumer-scope-attrs';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import { mergeLinkRel } from './ghost-link';
import GhostHoverCard from './GhostHoverCard.vue';
import GhostHoverCardContent from './GhostHoverCardContent.vue';
import GhostHoverCardTrigger from './GhostHoverCardTrigger.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
const { defineProps, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), { title: undefined, description: undefined, messages: () => ({}) });
const configMessages = useConfigMessages('citation', () => props.messages);
const slots = defineSlots();
const attrs = useAttrs();
const consumerScopeAttrs = useConsumerScopeAttrs();
const trigger = useTemplateRef('trigger');
const destination = computed(() => resolveCitationDestination(props.href));
// An empty text is a missing one.
function textOf(value) {
    return typeof value === 'string' && value !== '' ? value : undefined;
}
const title = computed(() => textOf(props.title));
const description = computed(() => textOf(props.description));
const ownLabel = computed(() => textOf(attrs['aria-label']));
const source = computed(() => ({
    index: props.index,
    title: title.value,
    host: destination.value?.host,
}));
const name = computed(() => {
    if (ownLabel.value !== undefined)
        return ownLabel.value;
    const newTab = attrs['target'] === '_blank';
    const label = configMessages.value?.label;
    if (label)
        return label({ ...source.value, newTab });
    const text = title.value ?? source.value.host;
    return `Source ${String(props.index)}${text ? `: ${text}` : ''}${newTab ? ' (Opens in new tab)' : ''}`;
});
const isOpen = shallowRef(false);
const hasPreviewSlot = shallowRef(slots.preview !== undefined);
const hasPreview = computed(() => destination.value !== undefined &&
    (title.value !== undefined ||
        description.value !== undefined ||
        hasPreviewSlot.value));
// Before the render, so a preview that loses its data closes first: focus in
// it returns to the link, and it does not open by itself when the data returns.
onBeforeUpdate(() => {
    hasPreviewSlot.value = slots.preview !== undefined;
    if (!hasPreview.value)
        isOpen.value = false;
});
function setOpen(open) {
    isOpen.value = open && hasPreview.value;
}
const linkId = computed(() => textOf(attrs['id']));
const linkAttrs = computed(() => ({
    ...attrs,
    class: ['ghost-citation', attrs.class],
    href: props.href,
    rel: mergeLinkRel(attrs['target'], attrs['rel']),
    'aria-label': name.value,
}));
// What only a link can use, listeners included: a click handler that opens the
// address would bring the refused address back.
const LINK_ONLY = /^(on[A-Z].*|target|rel|download|ping|tabindex|aria-label)$/;
function textAttrs() {
    return Object.fromEntries(Object.entries(attrs).filter(([key]) => !LINK_ONLY.test(key)));
}
const hiddenText = computed(() => ownLabel.value ?? title.value);
// The themed wrapper marks the link. The preview renders elsewhere in the
// document, so it needs the mark too.
const previewAttrs = computed(() => 'data-themed' in attrs ? { 'data-themed': '' } : {});
if (process.env.NODE_ENV !== 'production') {
    watch(() => (destination.value ? undefined : { href: props.href }), (refused) => {
        if (refused) {
            logGhostCode('GHOST180', {
                index: String(props.index),
                href: JSON.stringify(refused.href),
            });
        }
    }, { immediate: true });
}
let __VLS_exposed;
defineExpose({
    get element() {
        return trigger.value?.element ?? null;
    },
    focus(options) {
        trigger.value?.focus(options);
    },
    blur() {
        trigger.value?.blur();
    },
});
const __VLS_defaults = { title: undefined, description: undefined, messages: () => ({}) };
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
    __VLS_withDotValue(destination, {});
    __VLS_withDotValue(hasPreview, {});
    __VLS_withDotValue(title, {});
    __VLS_withDotValue(description, {});
    __VLS_withDotValue(source, {});
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(hiddenText, {});
    if (destination.value) {
        const __VLS_0 = GhostHoverCard || GhostHoverCard;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (__VLS_unwrap(isOpen, {})),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:open': {} },
            open: (__VLS_unwrap(isOpen, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:open'} */
            'onUpdate:open': (setOpen),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_8 = GhostHoverCardTrigger || GhostHoverCardTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            id: (__VLS_unwrap(linkId, {})), ref: "trigger", dataPart: "root", as: (CitationLink), disabled: (!hasPreview.value), linkAttrs: ({ ...__VLS_unwrap(linkAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }), hasPreview: (hasPreview.value),
        }));
        const __VLS_10 = __VLS_9({
            id: (__VLS_unwrap(linkId, {})),
            ref: "trigger",
            dataPart: "root",
            as: (CitationLink),
            disabled: (!hasPreview.value),
            linkAttrs: ({ ...__VLS_unwrap(linkAttrs, {}), ...__VLS_unwrap(consumerScopeAttrs, {})() }),
            hasPreview: (hasPreview.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        var __VLS_11;
        const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
        const __VLS_15 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_15({
            ...(source.value),
        });
        (__VLS_ctx.index);
        // @ts-ignore
        [destination, isOpen, linkId, hasPreview, hasPreview, linkAttrs, consumerScopeAttrs, source, index,];
        if (hasPreview.value) {
            const __VLS_16 = GhostHoverCardContent || GhostHoverCardContent;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                ...{ class: "ghost-citation-preview" }, offset: (8), shift: ({ padding: 8 }), ...(__VLS_unwrap(previewAttrs, {})),
            }));
            const __VLS_18 = __VLS_17({
                ...{ class: "ghost-citation-preview" },
                offset: (8),
                shift: ({ padding: 8 }),
                ...(__VLS_unwrap(previewAttrs, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            /** @type {__VLS_StyleScopedClasses['ghost-citation-preview']} */ ;
            var __VLS_19;
            const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
            const __VLS_23 = __VLS_asFunctionalSlot(slots.preview);
            __VLS_23({
                ...(source.value),
                description: (description.value),
            });
            if (title.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "preview-title",
                });
                (title.value);
            }
            if (description.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "preview-description",
                });
                (description.value);
            }
            if (source.value.host) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "preview-host",
                });
                (source.value.host);
            }
            // @ts-ignore
            [hasPreview, source, source, source, previewAttrs, description, description, description, title, title,];
        }
        // @ts-ignore
        [];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...({ ...textAttrs(), class: ['ghost-citation', attrs.value.class] }),
            'data-part': "root",
            'data-unlinked': "",
        });
        const __VLS_25 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_25({
            ...(source.value),
        });
        (__VLS_ctx.index);
        if (hiddenText.value) {
            const __VLS_26 = GhostVisuallyHidden || GhostVisuallyHidden;
            // @ts-ignore
            const __VLS_27 = __VLS_asFunctionalComponent1(__VLS_26, new __VLS_26({
            // @ts-ignore
            }));
            const __VLS_28 = __VLS_27({}, ...__VLS_functionalComponentArgsRest(__VLS_27));
            var __VLS_29;
            const { default: __VLS_31 } = __VLS_nonNull(__VLS_29.slots);
            (` ${hiddenText.value}`);
            // @ts-ignore
            [source, index, attrs, hiddenText, hiddenText,];
        }
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
