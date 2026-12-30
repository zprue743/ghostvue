import { inject } from 'vue';
import { ghostCommandPaletteContextKey, } from './ghost-command-palette';
/**
 * Injects the palette context or throws a consumer-facing error naming the
 * part. Every `GhostCommandPalette*` part requires the root.
 */
export function injectCommandPaletteContext(partName) {
    const context = inject(ghostCommandPaletteContextKey, null);
    if (!context) {
        throw new Error(`${partName} must be used inside GhostCommandPalette`);
    }
    return context;
}
