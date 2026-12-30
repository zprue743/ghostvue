/**
 * How long the browser may take to run the update. It does so on its next
 * rendered frame, and nothing bounds that wait. An idle browser needs well under
 * 200 ms.
 */
const START_DEADLINE_MS = 500;
/** The newest request per element and attribute, so an older update can't win. */
const newest = new WeakMap();
/** The crossfade in flight. It never rejects. */
let crossfade;
/**
 * Change the palette, mode and density of `element` in one crossfade. Pass a
 * mode on its own, or an object with any of the three. Without the View
 * Transitions API, under reduced motion and during another crossfade, the
 * attributes change at once.
 *
 * The newest request wins for each element and attribute. The promise resolves
 * when the attributes are written and the crossfade has ended or was skipped. It
 * does not reject because a crossfade was skipped.
 *
 * The crossfade covers the whole page, also for a nested `element`. A mode of
 * `null` is the "System" choice: it removes `data-ghost-mode`, so the element
 * follows `prefers-color-scheme` unless an ancestor sets a mode.
 */
export async function startThemeTransition(element, target) {
    // A copy, so a caller that reuses its object cannot change this request.
    const request = typeof target === 'object' && target ? { ...target } : { mode: target };
    const latest = newest.get(element) ?? {};
    newest.set(element, latest);
    const keys = ['theme', 'mode', 'density'].filter((key) => request[key] !== undefined);
    for (const key of keys)
        latest[key] = request;
    let written = false;
    const write = () => {
        if (written)
            return;
        written = true;
        for (const key of keys) {
            if (latest[key] !== request)
                continue;
            const value = request[key];
            if (value == null)
                element.removeAttribute(`data-ghost-${key}`);
            else
                element.setAttribute(`data-ghost-${key}`, value);
        }
    };
    const page = typeof document === 'undefined'
        ? undefined
        : document;
    if (crossfade ||
        typeof page?.startViewTransition !== 'function' ||
        typeof matchMedia !== 'function' ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
        write();
        return crossfade;
    }
    let transition;
    try {
        transition = page.startViewTransition(write);
    }
    catch {
        write();
        return;
    }
    crossfade = new Promise((resolve) => {
        // The update of a skipped crossfade may not have run yet.
        const settle = () => {
            write();
            resolve();
        };
        const deadline = setTimeout(() => {
            if (written)
                return;
            settle();
            transition.skipTransition?.();
        }, START_DEADLINE_MS);
        // A stalled crossfade stays the one in flight until the browser ends it, so
        // later requests are written at once instead of waiting as well.
        const end = () => {
            clearTimeout(deadline);
            crossfade = undefined;
            settle();
        };
        transition.ready?.catch(settle);
        transition.finished.then(end, end);
    });
    return crossfade;
}
