import { computed, shallowRef, toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
/**
 * Headless tabs selection state, activation mode, and value→id registries for ARIA wiring.
 */
export function useGhostTabs(options = {}) {
    const hasExplicitDefault = computed(() => toValue(options.defaultValue) !== undefined);
    const modelValue = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => toValue(options.defaultValue),
        onChange: (next) => {
            if (next !== undefined) {
                options.onValueChange?.(next);
            }
        },
    });
    const activationMode = computed(() => toValue(options.activationMode) ?? 'automatic');
    const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
    const dir = computed(() => toValue(options.dir));
    const triggerIds = shallowRef(new Map());
    const triggerDisabled = shallowRef(new Map());
    const panelIds = shallowRef(new Map());
    const triggerOrder = shallowRef([]);
    const registryVersion = shallowRef(0);
    const defaultUncontrolled = computed(() => toValue(options.modelValue) === undefined && !hasExplicitDefault.value);
    function bumpMaps() {
        triggerIds.value = new Map(triggerIds.value);
        triggerDisabled.value = new Map(triggerDisabled.value);
        panelIds.value = new Map(panelIds.value);
        registryVersion.value += 1;
    }
    const tabStopValue = computed(() => {
        const selected = modelValue.value;
        if (selected !== undefined &&
            triggerIds.value.has(selected) &&
            !triggerDisabled.value.get(selected)) {
            return selected;
        }
        return triggerOrder.value.find((value) => !triggerDisabled.value.get(value));
    });
    function ensureInitialSelection(nextValue) {
        if (!defaultUncontrolled.value) {
            return;
        }
        modelValue.value ??= nextValue;
    }
    function registerTrigger(value, triggerId, disabled) {
        const nextOrder = [...triggerOrder.value];
        if (!nextOrder.includes(value)) {
            nextOrder.push(value);
            triggerOrder.value = nextOrder;
            ensureInitialSelection(value);
        }
        triggerIds.value.set(value, triggerId);
        triggerDisabled.value.set(value, disabled);
        bumpMaps();
    }
    function setTriggerDisabled(value, disabled) {
        if (triggerDisabled.value.get(value) === disabled) {
            return;
        }
        triggerDisabled.value.set(value, disabled);
        bumpMaps();
    }
    function unregisterTrigger(value) {
        triggerOrder.value = triggerOrder.value.filter((item) => item !== value);
        triggerIds.value.delete(value);
        triggerDisabled.value.delete(value);
        bumpMaps();
    }
    function registerPanel(value, panelId) {
        panelIds.value.set(value, panelId);
        bumpMaps();
    }
    function unregisterPanel(value) {
        panelIds.value.delete(value);
        bumpMaps();
    }
    function getTriggerId(value) {
        return triggerIds.value.get(value);
    }
    function getPanelId(value) {
        return panelIds.value.get(value);
    }
    function isSelected(value) {
        return modelValue.value === value;
    }
    function select(value) {
        if (triggerIds.value.has(value) && !Object.is(modelValue.value, value)) {
            modelValue.value = value;
        }
    }
    return {
        modelValue,
        activationMode,
        orientation,
        dir,
        tabStopValue,
        select,
        isSelected,
        registerTrigger,
        setTriggerDisabled,
        unregisterTrigger,
        registerPanel,
        unregisterPanel,
        getTriggerId,
        getPanelId,
        defaultUncontrolled,
        registryVersion,
    };
}
