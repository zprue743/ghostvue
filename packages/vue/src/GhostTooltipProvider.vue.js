import { computed, provide, shallowRef } from 'vue';
import { ghostTooltipProviderContextKey, } from './ghost-tooltip-provider';
const { defineProps, defineSlots, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    delayDuration: 700,
    skipDelayDuration: 300,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
const anyTooltipHasOpened = shallowRef(false);
const openTooltipCount = shallowRef(0);
const lastTooltipClosedAt = shallowRef(null);
// Dismiss callbacks of descendants that are currently open. Not reactive: it is
// only read when another descendant opens.
const openTooltipDismissers = new Set();
function resolveOpenDelay(tooltipDelay, viaPointer) {
    const base = tooltipDelay ?? props.delayDuration;
    if (!viaPointer) {
        return base;
    }
    if (!anyTooltipHasOpened.value) {
        return base;
    }
    // Adjacent hover while another tooltip in this provider is still open.
    if (openTooltipCount.value > 0) {
        return 0;
    }
    const closedAt = lastTooltipClosedAt.value;
    if (closedAt !== null && Date.now() - closedAt < props.skipDelayDuration) {
        return 0;
    }
    return base;
}
function onTooltipDidOpen(dismiss) {
    anyTooltipHasOpened.value = true;
    openTooltipCount.value += 1;
    // Hand off instead of stacking: a skip-delay show opens the next tooltip
    // while the previous one is still inside its `closeDelay`, so without this
    // both messages would be visible at once (#505). Copy first because a
    // dismiss callback may close synchronously and later report back here.
    for (const dismissOther of [...openTooltipDismissers]) {
        if (dismissOther !== dismiss) {
            dismissOther();
        }
    }
    if (dismiss) {
        openTooltipDismissers.add(dismiss);
    }
}
function onTooltipDidClose(dismiss) {
    openTooltipCount.value = Math.max(0, openTooltipCount.value - 1);
    lastTooltipClosedAt.value = Date.now();
    if (dismiss) {
        openTooltipDismissers.delete(dismiss);
    }
}
provide(ghostTooltipProviderContextKey, {
    delayDuration: computed(() => props.delayDuration),
    skipDelayDuration: computed(() => props.skipDelayDuration),
    resolveOpenDelay,
    onTooltipDidOpen,
    onTooltipDidClose,
});
const __VLS_defaults = {
    delayDuration: 700,
    skipDelayDuration: 300,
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
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
