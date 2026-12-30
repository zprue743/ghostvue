import { computed, onMounted, useAttrs, useTemplateRef, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostAvatar from './GhostAvatar.vue';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
const { defineProps, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        max: undefined,
        total: undefined,
        messages: () => ({}),
    });
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const attrs = useAttrs();
    const element = useTemplateRef('element');
    const configMessages = useConfigMessages('avatarGroup', () => props.messages);
    const shownItems = computed(() => {
        const { items, max } = props;
        // `NaN >= 0` is false too, so every unusable `max` shows everyone.
        return max !== undefined && max >= 0 && Number.isFinite(max)
            ? items.slice(0, Math.floor(max))
            : items;
    });
    const hidden = computed(() => {
        const { items, total } = props;
        const size = total !== undefined && Number.isFinite(total)
            ? Math.max(Math.floor(total), items.length)
            : items.length;
        const hiddenCount = size - shownItems.value.length;
        return {
            hiddenItems: items.slice(shownItems.value.length),
            hiddenCount,
            label: configMessages.value?.overflow?.(hiddenCount) ??
                `${String(hiddenCount)} more`,
        };
    });
    const isEmpty = computed(() => shownItems.value.length === 0 && hidden.value.hiddenCount === 0);
    if (process.env.NODE_ENV !== 'production') {
        watch(() => props.max, (max) => {
            if (max !== undefined && !(max >= 0 && Number.isFinite(max))) {
                logGhostCode('GHOST213', { max: String(max) });
            }
        }, { immediate: true });
        watch(() => {
            const seen = new Set();
            return props.items.find(({ id }) => seen.size === seen.add(id).size)?.id;
        }, (id) => {
            if (id !== undefined)
                logGhostCode('GHOST214', { id });
        }, { immediate: true });
        onMounted(() => {
            watch(isEmpty, (empty) => {
                if (!empty && !attrs['aria-label'] && !attrs['aria-labelledby']) {
                    logGhostCode('GHOST212');
                }
            }, { immediate: true, flush: 'post' });
        });
    }
    let __VLS_exposed;
    defineExpose({
        get element() {
            return element.value;
        },
    });
    const __VLS_defaults = {
        max: undefined,
        total: undefined,
        messages: () => ({}),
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
        __VLS_withDotValue(isEmpty, {});
        __VLS_withDotValue(hidden, {});
        if (!isEmpty.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ref: "element",
                ...{ class: "ghost-avatar-group" },
                'data-part': "root",
                role: "list",
            });
            /** @type {__VLS_StyleScopedClasses['ghost-avatar-group']} */ ;
            const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(shownItems, {})));
            for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (item.id),
                    'data-part': "item",
                });
                const __VLS_2 = __VLS_asFunctionalSlot(__VLS_slots.item);
                __VLS_2({
                    item: (item),
                    index: (index),
                });
                const __VLS_3 = GhostAvatar;
                // @ts-ignore
                const __VLS_4 = __VLS_asFunctionalComponent1(__VLS_3, new __VLS_3({
                    // @ts-ignore
                    name: (item.name), src: (item.src), 'aria-hidden': "true",
                }));
                const __VLS_5 = __VLS_4({
                    name: (item.name),
                    src: (item.src),
                    'aria-hidden': "true",
                }, ...__VLS_functionalComponentArgsRest(__VLS_4));
                const __VLS_8 = GhostVisuallyHidden || GhostVisuallyHidden;
                // @ts-ignore
                const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                // @ts-ignore
                }));
                const __VLS_10 = __VLS_9({}, ...__VLS_functionalComponentArgsRest(__VLS_9));
                var __VLS_11;
                const { default: __VLS_13 } = __VLS_nonNull(__VLS_11.slots);
                (item.name);
                // @ts-ignore
                [isEmpty, shownItems,];
                // @ts-ignore
                [];
            }
            if (hidden.value.hiddenCount > 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    'data-part': "overflow",
                });
                const __VLS_15 = __VLS_asFunctionalSlot(__VLS_slots.overflow);
                __VLS_15({
                    ...(hidden.value),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'aria-hidden': "true",
                });
                (hidden.value.hiddenCount);
                const __VLS_16 = GhostVisuallyHidden || GhostVisuallyHidden;
                // @ts-ignore
                const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                }));
                const __VLS_18 = __VLS_17({}, ...__VLS_functionalComponentArgsRest(__VLS_17));
                var __VLS_19;
                const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
                (hidden.value.label);
                // @ts-ignore
                [hidden, hidden, hidden, hidden,];
            }
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
