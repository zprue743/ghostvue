import { computed, nextTick, shallowRef, toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
/**
 * Selected value, item registry, and form-reset seed for {@link GhostRadioGroup}.
 */
export function useGhostRadioGroup(options = {}) {
    // Captured once so later defaultValue writes cannot retarget form reset.
    const resetSeed = toValue(options.defaultValue);
    let suppressChange = false;
    const selectedValue = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => toValue(options.defaultValue),
        onChange: (next) => {
            if (suppressChange || next === undefined) {
                return;
            }
            options.onValueChange?.(next);
        },
        allowControlledUndefined: true,
    });
    const name = computed(() => toValue(options.name) ?? '');
    const disabled = computed(() => Boolean(toValue(options.disabled)));
    const required = computed(() => Boolean(toValue(options.required)));
    const invalid = computed(() => Boolean(toValue(options.invalid)));
    const orientation = computed(() => toValue(options.orientation) ?? 'vertical');
    const itemOrder = shallowRef([]);
    const items = shallowRef(new Map());
    const registryVersion = shallowRef(0);
    function bumpRegistry() {
        items.value = new Map(items.value);
        registryVersion.value += 1;
    }
    function registerItem(value, itemDisabled, getElement) {
        const nextOrder = [...itemOrder.value];
        if (!nextOrder.includes(value)) {
            nextOrder.push(value);
            itemOrder.value = nextOrder;
        }
        items.value.set(value, { disabled: itemDisabled, getElement });
        bumpRegistry();
    }
    function setItemDisabled(value, itemDisabled) {
        const record = items.value.get(value);
        if (!record || record.disabled === itemDisabled) {
            return;
        }
        items.value.set(value, { ...record, disabled: itemDisabled });
        bumpRegistry();
    }
    function unregisterItem(value, getElement) {
        // Another item registered this value first when options are re-keyed or
        // trade values. The option still exists, so its record and the selection
        // stay.
        if (getElement && items.value.get(value)?.getElement !== getElement) {
            return;
        }
        itemOrder.value = itemOrder.value.filter((entry) => entry !== value);
        items.value.delete(value);
        bumpRegistry();
        if (selectedValue.value !== value) {
            return;
        }
        const controlled = toValue(options.modelValue) !== undefined;
        if (!controlled) {
            suppressChange = true;
            selectedValue.value = undefined;
            suppressChange = false;
            restoreAllItemDom();
            return;
        }
        void nextTick(() => {
            restoreAllItemDom();
        });
    }
    function isItemDisabled(value) {
        return disabled.value || Boolean(items.value.get(value)?.disabled);
    }
    function select(value) {
        if (isItemDisabled(value)) {
            return;
        }
        selectedValue.value = value;
        restoreAllItemDom();
        void nextTick(() => {
            restoreAllItemDom();
        });
    }
    function isSelected(value) {
        return selectedValue.value === value;
    }
    function syncItemChecked(input, value) {
        if (!input.isConnected) {
            return;
        }
        const shouldCheck = selectedValue.value === value;
        if (input.checked !== shouldCheck) {
            input.checked = shouldCheck;
        }
    }
    function restoreItemDom(value) {
        const record = items.value.get(value);
        const input = record?.getElement();
        if (!input) {
            return;
        }
        syncItemChecked(input, value);
    }
    function restoreAllItemDom() {
        for (const value of itemOrder.value) {
            restoreItemDom(value);
        }
    }
    function applyFormReset() {
        selectedValue.value = resetSeed;
        const controlled = toValue(options.modelValue) !== undefined;
        if (!controlled) {
            restoreAllItemDom();
            return;
        }
        void nextTick(() => {
            restoreAllItemDom();
        });
    }
    return {
        selectedValue,
        name,
        disabled,
        required,
        invalid,
        orientation,
        select,
        isSelected,
        isItemDisabled,
        registerItem,
        setItemDisabled,
        unregisterItem,
        restoreItemDom,
        applyFormReset,
        registryVersion,
    };
}
