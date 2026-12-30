import { computed, toValue } from 'vue';
/** Native type/disabled, loading that stays focusable, `data-part` / `data-state`. */
export function useGhostButton(options = {}) {
    const isDisabled = computed(() => Boolean(toValue(options.disabled)));
    const isLoading = computed(() => Boolean(toValue(options.loading)));
    function preventLoadingActivation(event) {
        if (!isLoading.value)
            return;
        // Stay focusable while loading. Capture-phase cancel stops listeners and form
        // submit without faking keyboard activation.
        event.preventDefault();
        event.stopImmediatePropagation();
    }
    const rootProps = computed(() => ({
        class: 'ghost-button',
        type: toValue(options.type) ?? 'button',
        disabled: isDisabled.value || undefined,
        'aria-disabled': isLoading.value ? 'true' : undefined,
        'aria-busy': isLoading.value ? 'true' : undefined,
        'data-part': 'root',
        // Loading wins `data-state` so both-true stays stylable; native `disabled`
        // already covers unavailability.
        'data-state': isLoading.value
            ? 'loading'
            : isDisabled.value
                ? 'disabled'
                : undefined,
        onClickCapture: preventLoadingActivation,
    }));
    return { isDisabled, isLoading, rootProps };
}
