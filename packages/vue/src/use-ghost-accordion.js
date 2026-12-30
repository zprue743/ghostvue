import { computed, toValue } from 'vue';
import { useControllableState } from './use-controllable-state';
function normalizeMultipleValue(value) {
    if (Array.isArray(value)) {
        return [...value];
    }
    if (typeof value === 'string' && value.length > 0) {
        return [value];
    }
    return [];
}
/**
 * Headless accordion expansion state for single or multiple coordinated panels.
 */
export function useGhostAccordion(options = {}) {
    const type = computed(() => toValue(options.type) ?? 'single');
    const collapsible = computed(() => toValue(options.collapsible) ?? false);
    const modelValue = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: () => toValue(options.defaultValue),
        onChange: (next) => {
            options.onValueChange?.(next);
        },
        allowControlledUndefined: true,
    });
    function isItemOpen(value) {
        const current = modelValue.value;
        if (type.value === 'single') {
            return current === value;
        }
        return normalizeMultipleValue(current).includes(value);
    }
    function setItemOpen(value, open) {
        if (type.value === 'single') {
            if (open) {
                if (!Object.is(modelValue.value, value)) {
                    modelValue.value = value;
                }
                return;
            }
            if (collapsible.value && modelValue.value === value) {
                modelValue.value = undefined;
            }
            return;
        }
        const next = normalizeMultipleValue(modelValue.value);
        const index = next.indexOf(value);
        if (open) {
            if (index === -1) {
                next.push(value);
                modelValue.value = next;
            }
            return;
        }
        if (index !== -1) {
            next.splice(index, 1);
            modelValue.value = next;
        }
    }
    return {
        modelValue,
        type,
        collapsible,
        isItemOpen,
        setItemOpen,
    };
}
