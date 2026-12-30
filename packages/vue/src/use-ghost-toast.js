import { inject, nextTick, shallowRef, toValue, } from 'vue';
import { logGhostCode } from './dev-codes';
import { ghostToastProviderContextKey, } from './ghost-toast';
/** Informational auto-dismiss default from the approved spec. */
export const GHOST_TOAST_DEFAULT_DURATION = 8000;
/** Default visible window size. */
export const GHOST_TOAST_DEFAULT_LIMIT = 3;
/** Development warning threshold for the unbounded waiting queue (T4). */
export const GHOST_TOAST_WAITING_WARNING_THRESHOLD = 20;
/**
 * Longest `setTimeout` delay, about 24.8 days. Browsers keep it in a signed
 * 32-bit integer and fire a longer one at once, so longer waits are split.
 */
const MAX_TIMER_DELAY = 2 ** 31 - 1;
/**
 * Marks options whose `duration` is a `useGhostToast()` default rather than part
 * of the call. Such a default never times a toast that has an action.
 */
const durationIsDefault = Symbol('duration-is-default');
function isInvalidDuration(duration) {
    return (typeof duration === 'number' && (!Number.isFinite(duration) || duration < 0));
}
/**
 * Resolves the provider `duration` prop: non-finite or negative values warn and
 * fall back to the 8000 ms default.
 */
function resolveProviderDuration(value, warn = false) {
    if (value === undefined)
        return GHOST_TOAST_DEFAULT_DURATION;
    if (!Number.isFinite(value) || value < 0) {
        if (warn && process.env.NODE_ENV !== 'production') {
            logGhostCode('GHOST008', {
                option: 'GhostToastProvider duration',
                value: String(value),
                expected: 'a finite number >= 0',
                fallback: String(GHOST_TOAST_DEFAULT_DURATION),
            });
        }
        return GHOST_TOAST_DEFAULT_DURATION;
    }
    return value;
}
function resolveLimit(value, warn = false) {
    if (value === undefined)
        return GHOST_TOAST_DEFAULT_LIMIT;
    if (!Number.isInteger(value) || value < 1) {
        if (warn && process.env.NODE_ENV !== 'production') {
            logGhostCode('GHOST008', {
                option: 'GhostToastProvider limit',
                value: String(value),
                expected: 'a finite integer >= 1',
                fallback: String(GHOST_TOAST_DEFAULT_LIMIT),
            });
        }
        return GHOST_TOAST_DEFAULT_LIMIT;
    }
    return value;
}
/**
 * Development check of provider props. The provider runs it when they change;
 * the store resolves the same values silently on every read.
 */
export function validateGhostToastProviderProps(props) {
    resolveProviderDuration(props.duration, true);
    resolveLimit(props.limit, true);
}
/**
 * Creates the provider-scoped toast store. All state lives in this closure, so
 * sibling providers and concurrent SSR requests never share a queue.
 *
 * Invariants:
 * - `entries` is creation order. Visible entries are the oldest promoted ones,
 *   so filtering by state keeps FIFO order for both the stack and the queue.
 * - Promotion and timers only run while a viewport is attached (T1).
 * - Nothing here moves focus.
 */
export function createGhostToastStore(options) {
    const autoPrefix = `${options.storeKey}:auto:`;
    let autoCounter = 0;
    let entries = [];
    let viewportCount = 0;
    let pageHidden = false;
    let waitingWarned = false;
    let disposed = false;
    const toasts = shallowRef([]);
    const politeAnnouncement = shallowRef({
        key: 0,
        text: '',
    });
    const assertiveAnnouncement = shallowRef({
        key: 0,
        text: '',
    });
    // Shows in one tick are joined into one atomic string so a burst (for
    // example three toasts flushed on viewport mount) is not reduced to its last
    // message by the single keyed child.
    const openBatches = new Set();
    function now() {
        return Date.now();
    }
    function providerDuration() {
        return resolveProviderDuration(toValue(options.duration));
    }
    function resolveDuration(entry) {
        if (entry.type === 'error')
            return null;
        const option = entry.action ? entry.actionDuration : entry.durationOption;
        if (option === null || option === 0)
            return null;
        // An invalid value warned when it was set; treated as undefined here.
        if (option !== undefined && !isInvalidDuration(option))
            return option;
        if (entry.action)
            return null;
        const fallback = providerDuration();
        return fallback === 0 ? null : fallback;
    }
    function validateDurationOption(entry, duration) {
        if (process.env.NODE_ENV === 'production' || duration === undefined)
            return;
        if (entry.type === 'error') {
            logGhostCode('GHOST007', { id: entry.id });
            return;
        }
        if (isInvalidDuration(duration)) {
            logGhostCode('GHOST008', {
                option: `Toast "${entry.id}" duration`,
                value: String(duration),
                expected: 'null or a finite number >= 0',
                fallback: entry.action ? 'null' : 'the provider duration',
            });
        }
    }
    function snapshot(entry) {
        const pauseReasons = [...entry.pauses];
        if (pageHidden)
            pauseReasons.push('hidden');
        return Object.freeze({
            id: entry.id,
            type: entry.type,
            urgency: entry.urgency,
            title: entry.title,
            description: entry.description,
            action: entry.action,
            duration: entry.durationMs,
            remainingMs: entry.remainingMs,
            pauseReasons: Object.freeze(pauseReasons),
            state: entry.state,
        });
    }
    function commit() {
        toasts.value = Object.freeze(entries.filter((entry) => entry.state === 'visible').map(snapshot));
    }
    function announce(entry) {
        const text = [entry.title, entry.description]
            .filter((part) => Boolean(part?.trim()))
            .join(' ');
        if (!text)
            return;
        const region = entry.urgency === 'urgent' ? assertiveAnnouncement : politeAnnouncement;
        const previous = region.value;
        const batched = openBatches.has(region) && previous.text;
        region.value = {
            key: previous.key + 1,
            text: batched ? `${previous.text} ${text}` : text,
        };
        if (!openBatches.has(region)) {
            openBatches.add(region);
            void nextTick(() => {
                openBatches.delete(region);
            });
        }
    }
    function isCounting(entry) {
        return (entry.state === 'visible' &&
            viewportCount > 0 &&
            !pageHidden &&
            entry.pauses.size === 0 &&
            entry.remainingMs !== null);
    }
    /** Freezes the remaining budget and cancels the timer. */
    function stopTimer(entry) {
        if (entry.timer !== undefined) {
            clearTimeout(entry.timer);
            entry.timer = undefined;
        }
        if (entry.deadline !== null && entry.remainingMs !== null) {
            entry.remainingMs = Math.max(0, entry.deadline - now());
        }
        entry.deadline = null;
    }
    /** Starts or stops the countdown so it matches {@link isCounting}. */
    function syncTimer(entry) {
        const counting = isCounting(entry);
        if (!counting) {
            stopTimer(entry);
            return;
        }
        if (entry.deadline !== null)
            return;
        const remaining = entry.remainingMs ?? 0;
        const wait = Math.min(remaining, MAX_TIMER_DELAY);
        entry.deadline = now() + remaining;
        entry.timer = setTimeout(() => {
            entry.timer = undefined;
            entry.deadline = null;
            entry.remainingMs = remaining - wait;
            if (entry.remainingMs > 0)
                syncTimer(entry);
            else
                dismiss(entry.id);
        }, wait);
    }
    function warnWaiting() {
        if (process.env.NODE_ENV === 'production')
            return;
        const waiting = entries.filter((entry) => entry.state === 'queued').length;
        if (waiting > GHOST_TOAST_WAITING_WARNING_THRESHOLD) {
            // Once per crossing, so a runaway loop warns without flooding.
            if (!waitingWarned) {
                waitingWarned = true;
                logGhostCode('GHOST010', { count: String(waiting) });
            }
        }
        else {
            waitingWarned = false;
        }
    }
    /** Fills free visible slots from the waiting queue, oldest first. */
    function promote() {
        if (viewportCount === 0)
            return;
        const limit = resolveLimit(toValue(options.limit));
        let visible = entries.filter((entry) => entry.state === 'visible').length;
        for (const entry of entries) {
            if (visible >= limit)
                break;
            if (entry.state !== 'queued')
                continue;
            entry.state = 'visible';
            visible += 1;
            // Waiting time never consumes the auto-dismiss budget.
            entry.remainingMs = entry.durationMs;
            entry.deadline = null;
            announce(entry);
            syncTimer(entry);
        }
    }
    function settle() {
        promote();
        warnWaiting();
        commit();
    }
    function findEntry(id) {
        return entries.find((entry) => entry.id === id);
    }
    function hasTitle(value) {
        return typeof value === 'string' && value.trim().length > 0;
    }
    /** Takes over `action` and `duration`. An action never inherits a time. */
    function setActionAndDuration(entry, patch) {
        if ('action' in patch) {
            entry.action = patch.action;
            entry.actionDuration = undefined;
        }
        if ('duration' in patch) {
            entry.durationOption = patch.duration;
            if (!patch[durationIsDefault])
                entry.actionDuration = patch.duration;
        }
        validateDurationOption(entry, patch.duration);
    }
    function applyPatch(entry, patch, call) {
        const previousDuration = entry.durationMs;
        if ('title' in patch) {
            if (hasTitle(patch.title)) {
                entry.title = patch.title;
            }
            else if (process.env.NODE_ENV !== 'production') {
                logGhostCode('GHOST011', { call: `${call}() title` });
            }
        }
        if (patch.type !== undefined)
            entry.type = patch.type;
        if (patch.urgency !== undefined)
            entry.urgency = patch.urgency;
        if ('description' in patch)
            entry.description = patch.description;
        if ('onDismiss' in patch)
            entry.onDismiss = patch.onDismiss;
        setActionAndDuration(entry, patch);
        const nextDuration = resolveDuration(entry);
        if (nextDuration !== previousDuration) {
            // Recompute the budget from the new policy: a longer (or newly timed)
            // duration restarts the full interval; a shorter one keeps the elapsed
            // time and clamps to zero.
            stopTimer(entry);
            entry.durationMs = nextDuration;
            if (nextDuration === null) {
                entry.remainingMs = null;
            }
            else if (entry.state === 'queued' ||
                previousDuration === null ||
                nextDuration > previousDuration) {
                entry.remainingMs = nextDuration;
            }
            else {
                const elapsed = previousDuration - (entry.remainingMs ?? 0);
                entry.remainingMs = Math.max(0, nextDuration - elapsed);
            }
        }
        if (patch.announceUpdate === true && entry.state === 'visible') {
            announce(entry);
        }
        syncTimer(entry);
    }
    function toast(input) {
        const explicitId = input.id;
        if (explicitId !== undefined &&
            explicitId.startsWith(autoPrefix) &&
            process.env.NODE_ENV !== 'production') {
            logGhostCode('GHOST009', { id: explicitId, prefix: autoPrefix });
        }
        if (options.isServer) {
            if (process.env.NODE_ENV !== 'production')
                logGhostCode('GHOST006');
            return explicitId ?? `${autoPrefix}0`;
        }
        if (explicitId !== undefined) {
            const existing = findEntry(explicitId);
            if (existing) {
                // T4: a reused id merges in place and keeps its slot and position.
                // `id` is ignored by applyPatch; every other field merges.
                applyPatch(existing, input, 'toast');
                commit();
                return explicitId;
            }
            if (explicitId.startsWith(autoPrefix)) {
                // A masquerading id that matches no record would collide with a
                // future generated id, so it never creates a toast.
                return explicitId;
            }
        }
        if (!hasTitle(input.title)) {
            if (process.env.NODE_ENV !== 'production')
                logGhostCode('GHOST011', { call: 'toast()' });
            return explicitId ?? `${autoPrefix}0`;
        }
        if (disposed)
            return explicitId ?? `${autoPrefix}0`;
        const id = explicitId ?? `${autoPrefix}${String((autoCounter += 1))}`;
        const entry = {
            id,
            state: 'queued',
            type: input.type ?? 'default',
            urgency: input.urgency ?? 'default',
            title: input.title,
            description: input.description,
            action: undefined,
            durationOption: undefined,
            actionDuration: undefined,
            onDismiss: input.onDismiss,
            durationMs: null,
            remainingMs: null,
            deadline: null,
            timer: undefined,
            pauses: new Set(),
        };
        setActionAndDuration(entry, input);
        entry.durationMs = resolveDuration(entry);
        entry.remainingMs = entry.durationMs;
        entries = [...entries, entry];
        settle();
        return id;
    }
    function update(id, patch) {
        const entry = findEntry(id);
        if (!entry)
            return;
        applyPatch(entry, patch, 'update');
        commit();
    }
    function removeEntries(removed) {
        for (const entry of removed) {
            stopTimer(entry);
        }
        settle();
        // Callbacks run after the store settled so a callback that calls toast()
        // or dismiss() sees consistent state.
        for (const entry of removed) {
            entry.onDismiss?.();
        }
    }
    function dismiss(id) {
        const entry = findEntry(id);
        if (!entry)
            return;
        entries = entries.filter((candidate) => candidate !== entry);
        removeEntries([entry]);
    }
    function dismissAll() {
        const removed = entries;
        entries = [];
        removeEntries(removed);
    }
    function attachViewport() {
        viewportCount += 1;
        settle();
        for (const entry of entries)
            syncTimer(entry);
        let attached = true;
        return () => {
            if (!attached)
                return;
            attached = false;
            viewportCount -= 1;
            for (const entry of entries)
                syncTimer(entry);
            commit();
        };
    }
    function setPaused(id, reason, paused) {
        const entry = findEntry(id);
        if (!entry)
            return;
        if (paused === entry.pauses.has(reason))
            return;
        if (paused)
            entry.pauses.add(reason);
        else
            entry.pauses.delete(reason);
        syncTimer(entry);
        commit();
    }
    function setPageHidden(hidden) {
        if (pageHidden === hidden)
            return;
        pageHidden = hidden;
        for (const entry of entries)
            syncTimer(entry);
        commit();
    }
    function refresh() {
        for (const entry of entries) {
            const next = resolveDuration(entry);
            if (next === entry.durationMs)
                continue;
            applyPatch(entry, {}, 'update');
        }
        settle();
    }
    function dispose() {
        disposed = true;
        viewportCount = 0;
        dismissAll();
    }
    return {
        api: {
            toasts,
            toast,
            update,
            dismiss,
            dismissAll,
        },
        politeAnnouncement,
        assertiveAnnouncement,
        attachViewport,
        setPaused,
        setPageHidden,
        refresh,
        dispose,
    };
}
/**
 * Imperative toast API of the nearest {@link GhostToastProvider}. `options`
 * are defaults merged into every `toast()` call made through this instance; a
 * default `duration` does not time toasts that have an action.
 * The returned functions may be called outside `setup` (event handlers,
 * async callbacks).
 *
 * @throws When no `GhostToastProvider` is an ancestor.
 */
export function useGhostToast(options = {}) {
    const context = inject(ghostToastProviderContextKey, null);
    if (!context) {
        throw new Error('useGhostToast must be used inside GhostToastProvider. Render GhostToastProvider (with a GhostToastViewport) above the component that calls useGhostToast().');
    }
    const { api } = context;
    return {
        toasts: api.toasts,
        toast: (input) => {
            const merged = { ...options, ...input };
            if (!('duration' in input))
                merged[durationIsDefault] = true;
            return api.toast(merged);
        },
        update: api.update,
        dismiss: api.dismiss,
        dismissAll: api.dismissAll,
    };
}
