import { computed, toValue, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useControllableState } from './use-controllable-state';
/**
 * Resolved step model for {@link GhostStepper} and custom stepper markup
 * (docs/components/stepper-spec.md, "State model").
 *
 * Every value is one O(n) `computed` pass over `steps` and the flags, so the
 * server and the client resolve the same position, count, state and
 * reachability from props alone.
 */
export function useGhostStepper(options) {
    const readSteps = () => toValue(options.steps);
    // Uncontrolled with no defaultValue keeps `undefined` locally until the
    // first activation, so the first step of the *current* `steps` is current
    // on every render (steps may arrive after setup).
    const state = useControllableState({
        prop: () => toValue(options.modelValue),
        defaultValue: options.defaultValue,
        onChange: (next) => {
            if (next != null)
                options.onUpdateModelValue?.(next);
        },
    });
    /** First index per value; later duplicates never match. */
    const indexByValue = computed(() => {
        const map = new Map();
        readSteps().forEach((step, index) => {
            if (!map.has(step.value))
                map.set(step.value, index);
        });
        return map;
    });
    // `null` in a status display is a job with no current step. A stepper that
    // people move through always has one, so there `null` means the first.
    const requestedValue = computed(() => state.value === null && toValue(options.navigation) === 'none'
        ? undefined
        : (state.value ?? readSteps()[0]?.value));
    const currentIndex = computed(() => {
        const value = requestedValue.value;
        return value === undefined ? -1 : (indexByValue.value.get(value) ?? -1);
    });
    const currentValue = computed(() => currentIndex.value === -1 ? undefined : requestedValue.value);
    const items = computed(() => {
        const steps = readSteps();
        const count = steps.length;
        const current = currentIndex.value;
        const navigation = toValue(options.navigation) ?? 'linear';
        const rootDisabled = Boolean(toValue(options.disabled));
        // The next step to do: the first that is neither completed nor disabled.
        // A disabled step (for example, an optional step that does not apply)
        // never blocks the frontier.
        let frontier = count;
        for (let index = 0; index < count; index++) {
            const step = steps[index];
            if (step && !step.completed && !step.disabled) {
                frontier = index;
                break;
            }
        }
        return steps.map((step, index) => {
            const completed = Boolean(step.completed);
            const disabled = rootDisabled || Boolean(step.disabled);
            const isCurrent = index === current;
            const state = isCurrent
                ? 'current'
                : completed
                    ? 'complete'
                    : 'incomplete';
            // `invalid` never affects reachability: the user must be able to reach
            // the step that holds the error.
            const navigable = !disabled &&
                (navigation === 'free' ||
                    (navigation === 'linear' &&
                        (index <= current || completed || index === frontier)));
            return {
                step,
                index,
                position: index + 1,
                count,
                state,
                current: isCurrent,
                completed,
                invalid: Boolean(step.invalid),
                disabled,
                navigable,
            };
        });
    });
    function select(value) {
        const index = indexByValue.value.get(value);
        if (index === undefined)
            return false;
        const item = items.value[index];
        if (!item || item.current || !item.navigable)
            return false;
        state.value = value;
        return true;
    }
    if (process.env.NODE_ENV !== 'production') {
        const warnedDuplicates = new Set();
        let warnedEmpty = false;
        let warnedUnmatched;
        watch(() => {
            const steps = readSteps();
            return {
                values: steps.map((step) => step.value),
                requested: state.value ?? undefined,
                matched: currentIndex.value !== -1,
            };
        }, ({ values, requested, matched }) => {
            const seen = new Set();
            for (const value of values) {
                if (seen.has(value) && !warnedDuplicates.has(value)) {
                    warnedDuplicates.add(value);
                    logGhostCode('GHOST026', { value });
                }
                seen.add(value);
            }
            // An uncontrolled stepper with no defaultValue names no step, so it
            // stays silent while its steps load (`[]` first, then fetched).
            if (values.length === 0) {
                if (requested !== undefined && !warnedEmpty) {
                    warnedEmpty = true;
                    logGhostCode('GHOST025', { value: requested });
                }
                return;
            }
            if (requested !== undefined && !matched) {
                if (warnedUnmatched !== requested) {
                    warnedUnmatched = requested;
                    logGhostCode('GHOST027', { value: requested });
                }
            }
            else {
                warnedUnmatched = undefined;
            }
        }, { immediate: true });
    }
    return { currentValue, currentIndex, items, select };
}
