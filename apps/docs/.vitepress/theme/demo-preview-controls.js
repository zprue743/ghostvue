/**
 * Pure helpers behind the `DemoPreview` copy and preview-width controls, kept
 * out of the SFC so the width maths and clipboard fallbacks are unit-testable
 * without a browser.
 */
/**
 * Preset widths offered next to the range: a small phone, a large phone, and
 * a tablet. They narrow the demo canvas only; they are not device emulation.
 */
export const DEMO_PREVIEW_PRESETS = [
    'auto',
    320,
    480,
    768,
];
/** Narrowest width the range offers; below this most demos stop being useful. */
export const DEMO_PREVIEW_MIN_WIDTH = 200;
/** How long the "Copied" confirmation stays before the status clears. */
export const DEMO_COPY_STATUS_MS = 2000;
/**
 * Width actually applied to the canvas: the request capped at the available
 * content width. `undefined` means auto (fill the canvas). Before the client
 * has measured, the request is reported as-is and CSS `min()` does the cap.
 */
export function resolvePreviewWidth(requested, available) {
    if (requested === 'auto')
        return undefined;
    return available === undefined ? requested : Math.min(requested, available);
}
/** Human-readable applied size, naming the cap when the request did not fit. */
export function describePreviewWidth(requested, available) {
    if (requested === 'auto') {
        return available === undefined
            ? 'Auto (fills the canvas)'
            : `Auto: ${String(available)} px`;
    }
    const applied = resolvePreviewWidth(requested, available) ?? requested;
    return applied < requested
        ? `${String(applied)} px (capped from ${String(requested)} px to fit)`
        : `${String(applied)} px`;
}
