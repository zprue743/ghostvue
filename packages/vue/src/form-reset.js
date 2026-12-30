import { onBeforeUnmount, onMounted } from 'vue';
const resetBatches = new WeakMap();
/**
 * Schedules reconciliation after the `reset` event has fully dispatched so
 * `defaultPrevented` is final (including listeners on `document` and `window`
 * registered after the library listener).
 *
 * Uses a macrotask (`setTimeout(0)`), not a microtask: after each listener the
 * engine can drain microtasks while dispatch is still in progress (for example
 * when reset comes from a real reset-button click). A microtask checkpoint can
 * run before a later `window` listener calls `preventDefault`; a task runs only
 * after the whole dispatch finishes.
 */
export function afterNativeFormReset(event, apply) {
    let batch = resetBatches.get(event);
    if (!batch) {
        batch = { pending: 0, listeners: new Set() };
        resetBatches.set(event, batch);
    }
    batch.pending += 1;
    let finished = false;
    function complete() {
        if (finished || !batch)
            return;
        finished = true;
        batch.pending -= 1;
        if (batch.pending <= 0) {
            resetBatches.delete(event);
            const listeners = [...batch.listeners];
            batch.listeners.clear();
            for (const listener of listeners) {
                listener();
            }
        }
    }
    const id = globalThis.setTimeout(() => {
        try {
            if (event.defaultPrevented)
                return;
            apply();
        }
        finally {
            complete();
        }
    }, 0);
    return () => {
        globalThis.clearTimeout(id);
        complete();
    };
}
/**
 * Registers a callback to run once every {@link afterNativeFormReset} macrotask
 * scheduled for `event` has finished or been cancelled on unmount. Invokes
 * `onSettled` immediately when no pending callbacks remain for `event`.
 */
export function afterNativeFormResetSettled(event, onSettled) {
    const batch = resetBatches.get(event);
    if (!batch || batch.pending <= 0) {
        onSettled();
        return () => undefined;
    }
    batch.listeners.add(onSettled);
    return () => {
        batch.listeners.delete(onSettled);
    };
}
/** Resolves once every {@link afterNativeFormReset} callback for `event` settles. */
export function whenNativeFormResetSettled(event) {
    return new Promise((resolve) => {
        afterNativeFormResetSettled(event, resolve);
    });
}
/** Awaits the macrotask scheduled by {@link afterNativeFormReset} (for tests). */
export function waitForFormResetDeferral() {
    return new Promise((resolve) => {
        globalThis.setTimeout(resolve, 0);
    });
}
/**
 * Listens for a native `reset` on the control's current owner form. Uses bubble
 * phase on `document` so form-scoped `preventDefault` runs during dispatch.
 */
export function useNativeFormReset(getElement, apply) {
    const pendingReconciles = new Set();
    function onDocumentReset(event) {
        const element = getElement();
        const target = event.target;
        if (!element || !(target instanceof HTMLFormElement))
            return;
        const ownerForm = 'form' in element ? element.form : element.closest('form');
        if (ownerForm !== target)
            return;
        const cancel = afterNativeFormReset(event, () => {
            pendingReconciles.delete(cancel);
            apply(target);
        });
        pendingReconciles.add(cancel);
    }
    onMounted(() => {
        document.addEventListener('reset', onDocumentReset);
    });
    onBeforeUnmount(() => {
        document.removeEventListener('reset', onDocumentReset);
        for (const cancel of pendingReconciles) {
            cancel();
        }
        pendingReconciles.clear();
    });
}
