import { provide } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostTabsContextKey } from './ghost-tabs';
import { watchRenderlessRootAttrs } from './renderless-root-attrs';
import { applyTabsSelectionTabStops } from './sync-tabs-selection-tab-stops';
import { useGhostTabs } from './use-ghost-tabs';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
// GhostTabs renders only its slot, so Vue has no element to put fallthrough
// attributes on. Turning inheritAttrs off replaces Vue's generic fragment
// warning with GHOST122, which says where the attributes belong instead.
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    modelValue: undefined,
    defaultValue: undefined,
    activationMode: 'automatic',
    orientation: 'horizontal',
    dir: undefined,
});
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
if (process.env.NODE_ENV !== 'production') {
    watchRenderlessRootAttrs((attributes) => {
        logGhostCode('GHOST122', { attributes });
    });
}
const tabs = useGhostTabs({
    modelValue: () => props.modelValue,
    defaultValue: () => props.defaultValue,
    activationMode: () => props.activationMode,
    orientation: () => props.orientation,
    dir: () => props.dir,
    onValueChange: (next) => {
        emit('update:modelValue', next);
    },
});
let __VLS_exposed;
defineExpose({
    get element() {
        return null;
    },
});
provide(ghostTabsContextKey, {
    modelValue: tabs.modelValue,
    activationMode: tabs.activationMode,
    orientation: tabs.orientation,
    dir: tabs.dir,
    tabStopValue: tabs.tabStopValue,
    select: tabs.select,
    isSelected: tabs.isSelected,
    registerTrigger: tabs.registerTrigger,
    setTriggerDisabled: tabs.setTriggerDisabled,
    unregisterTrigger: tabs.unregisterTrigger,
    registerPanel: tabs.registerPanel,
    unregisterPanel: tabs.unregisterPanel,
    getTriggerId: tabs.getTriggerId,
    getPanelId: tabs.getPanelId,
    registryVersion: tabs.registryVersion,
    syncSelectionTabStops(listRoot) {
        applyTabsSelectionTabStops(listRoot, tabs.tabStopValue.value);
    },
});
const __VLS_defaults = {
    modelValue: undefined,
    defaultValue: undefined,
    activationMode: 'automatic',
    orientation: 'horizontal',
    dir: undefined,
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(tabs, {});
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({
        modelValue: (tabs.value.modelValue.value),
    });
    // @ts-ignore
    [tabs,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
