import { computed, shallowReactive, toRaw, } from 'vue';
import { sortByDocumentOrder } from './sort-by-document-order';
import { trackReactiveReads } from './track-reactive-reads';
export const comboboxRootKey = Symbol('ghost-combobox-root');
export function createComboboxLongLists({ optionRegistry, registryVersion, bumpRegistry, valuesInUse, removedLabels, activeOptionValue, optionCount, }) {
    const lists = shallowReactive(new Set());
    function get(value) {
        for (const list of lists) {
            const option = list.get(value);
            if (option)
                return option;
        }
        return undefined;
    }
    const inOrder = () => sortByDocumentOrder([...toRaw(optionRegistry).values(), ...lists], (entry) => entry.getElement());
    /** Number of options in front of each list, and of each option by value. */
    const offsets = computed(() => {
        trackReactiveReads(registryVersion);
        const result = new Map();
        let count = 0;
        for (const entry of inOrder()) {
            const isList = 'items' in entry;
            result.set(isList ? entry : entry.value, count);
            count += isList ? entry.items().length : 1;
        }
        return result;
    });
    return {
        lists,
        get,
        itemsChanged(previous) {
            const find = (value) => optionRegistry.get(value) ?? get(value);
            for (const value of valuesInUse()) {
                const label = previous.get(value)?.label;
                if (label !== undefined && !find(value))
                    removedLabels.set(value, label);
            }
            const active = activeOptionValue.value;
            // Enter must not choose an option that is gone or disabled, or one that
            // the user did not pick.
            if (active !== undefined && previous.has(active)) {
                const option = find(active);
                if (!option || option.disabled)
                    activeOptionValue.value = undefined;
            }
            bumpRegistry();
        },
        offsetOf: (list) => offsets.value.get(list) ?? 0,
        reveal(value) {
            for (const list of lists)
                list.reveal(value);
        },
        getOptions: () => inOrder().flatMap((entry) => ('items' in entry ? entry.items() : entry)),
        getOptionPosition(value) {
            const offset = lists.size > 0 ? offsets.value.get(value) : undefined;
            return offset === undefined
                ? undefined
                : { 'aria-posinset': offset + 1, 'aria-setsize': optionCount.value };
        },
        count(enabled) {
            let count = 0;
            for (const list of lists) {
                count += enabled ? list.enabledCount() : list.items().length;
            }
            return count;
        },
    };
}
