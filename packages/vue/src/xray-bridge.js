import { getCurrentInstance } from 'vue';
/*
 * What the library tells Ghost X-Ray (docs/plans/x-ray.md). `xray.ts` is a
 * bundle of its own and cannot read the module variables of the library, so
 * both sides meet in one record on `globalThis`.
 *
 * The library may write only in branches that a production build drops.
 */
/** Warnings that are kept, for a page that logs them without end. */
export const XRAY_DIAGNOSTIC_LIMIT = 100;
/** `undefined` on a server, where a list would mix the pages of all users. */
export function xrayBridge() {
    if (typeof document === 'undefined')
        return undefined;
    const key = Symbol.for('ghostvue.xray');
    const host = globalThis;
    return (host[key] ??= {
        diagnostics: [],
        focusTraps: new Set(),
        listeners: new Set(),
    });
}
/** Development only. */
export function recordXrayDiagnostic(diagnostic) {
    const bridge = xrayBridge();
    if (!bridge)
        return;
    const instance = getCurrentInstance();
    bridge.diagnostics.push({
        diagnostic,
        instance: instance ? new WeakRef(instance) : undefined,
    });
    if (bridge.diagnostics.length > XRAY_DIAGNOSTIC_LIMIT) {
        bridge.diagnostics.shift();
    }
    for (const listener of bridge.listeners)
        listener();
}
/** Development only. `stack` stays shared, so one call per stack is enough. */
export function shareXrayFocusTraps(stack) {
    xrayBridge()?.focusTraps.add(stack);
}
