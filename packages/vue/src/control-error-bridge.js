const fieldBridges = new WeakMap();
const formBridges = new WeakMap();
export function attachFieldErrorBridge(context, bridge) {
    fieldBridges.set(context, bridge);
}
export function getFieldErrorBridge(context) {
    return context ? fieldBridges.get(context) : undefined;
}
export function attachFormErrorBridge(context, bridge) {
    formBridges.set(context, bridge);
}
export function getFormErrorBridge(context) {
    return context ? formBridges.get(context) : undefined;
}
/**
 * The field message list under FE2, first matching rule wins:
 * 1. draft control errors (form messages are withheld, not deleted);
 * 2. form messages (value control errors are withheld);
 * 3. value control errors.
 */
export function resolveFieldMessages(formMessages, controlErrors) {
    if (controlErrors.length === 0) {
        return formMessages;
    }
    const draft = controlErrors.filter((error) => error.kind === 'draft');
    if (draft.length > 0) {
        return draft.map((error) => error.message);
    }
    if (formMessages.length > 0) {
        return formMessages;
    }
    return controlErrors.map((error) => error.message);
}
/** Concatenates the errors of several sources in registration order. */
export function collectControlErrors(sources) {
    if (sources.length === 1) {
        return sources[0]?.errors() ?? [];
    }
    const result = [];
    for (const source of sources) {
        result.push(...source.errors());
    }
    return result;
}
/**
 * Content equality for control error lists. Producers rebuild their lists
 * whenever an input changes (for example a new controlled `modelValue` object
 * on every parent render); computeds keep the previous list when nothing
 * changed, so a parent whose render reads form state does not re-render in a
 * loop.
 */
export function sameControlErrors(previous, next) {
    if (previous?.length !== next.length) {
        return false;
    }
    return previous.every((error, index) => error.message === next[index]?.message && error.kind === next[index].kind);
}
