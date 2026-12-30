import { computed, shallowRef, toValue } from 'vue';
import { trackReactiveReads } from './track-reactive-reads';
import { useControllableState } from './use-controllable-state';
function normalizeDefault(type, raw) {
    if (raw !== undefined) {
        return raw;
    }
    return type === 'multiple' ? [] : undefined;
}
function isArrayValue(value) {
    return Array.isArray(value);
}
/**
 * Headless toggle-group selection for single (`string | undefined`) and
 * multiple (`string[]`) modes.
 */
export function useGhostToggleGroup(options = {}) {
    const type = computed(() => toValue(options.type) ?? 'single');
    const modelValue = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => normalizeDefault(type.value, toValue(options.defaultValue)),
        onChange: (next) => {
            options.onValueChange?.(next);
        },
        allowControlledUndefined: true,
    });
    const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
    const dir = computed(() => toValue(options.dir));
    const groupDisabled = computed(() => Boolean(toValue(options.disabled)));
    const itemOrder = shallowRef([]);
    const itemDisabled = shallowRef(new Map());
    const registryVersion = shallowRef(0);
    function bumpRegistry() {
        itemDisabled.value = new Map(itemDisabled.value);
        registryVersion.value += 1;
    }
    function registerItem(value, disabled) {
        const nextOrder = [...itemOrder.value];
        if (!nextOrder.includes(value)) {
            nextOrder.push(value);
            itemOrder.value = nextOrder;
        }
        itemDisabled.value.set(value, disabled);
        bumpRegistry();
    }
    function setItemDisabled(value, disabled) {
        if (itemDisabled.value.get(value) === disabled) {
            return;
        }
        itemDisabled.value.set(value, disabled);
        bumpRegistry();
    }
    function unregisterItem(value) {
        itemOrder.value = itemOrder.value.filter((item) => item !== value);
        itemDisabled.value.delete(value);
        bumpRegistry();
    }
    const tabStopValue = computed(() => {
        trackReactiveReads(registryVersion);
        const order = itemOrder.value;
        if (type.value === 'single') {
            const selected = modelValue.value;
            if (typeof selected === 'string' &&
                order.includes(selected) &&
                !itemDisabled.value.get(selected)) {
                return selected;
            }
            return order.find((value) => !itemDisabled.value.get(value));
        }
        const pressed = isArrayValue(modelValue.value) ? modelValue.value : [];
        for (const value of order) {
            if (pressed.includes(value) && !itemDisabled.value.get(value)) {
                return value;
            }
        }
        return order.find((value) => !itemDisabled.value.get(value));
    });
    function isPressed(value) {
        const current = modelValue.value;
        if (type.value === 'multiple') {
            const list = isArrayValue(current) ? current : [];
            return list.includes(value);
        }
        return current === value;
    }
    function toggle(value) {
        if (groupDisabled.value || itemDisabled.value.get(value)) {
            return;
        }
        if (type.value === 'multiple') {
            const current = isArrayValue(modelValue.value)
                ? [...modelValue.value]
                : [];
            const index = current.indexOf(value);
            if (index >= 0) {
                current.splice(index, 1);
            }
            else {
                current.push(value);
            }
            modelValue.value = current;
            return;
        }
        const current = modelValue.value;
        modelValue.value = current === value ? undefined : value;
    }
    return {
        type,
        modelValue,
        orientation,
        dir,
        groupDisabled,
        isPressed,
        toggle,
        registerItem,
        setItemDisabled,
        unregisterItem,
        tabStopValue,
        registryVersion,
    };
}
