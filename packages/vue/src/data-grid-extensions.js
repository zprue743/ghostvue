import { toRaw } from 'vue';
/*
 * How a grid meets the composables that an app passes to it. Each composable
 * registers here what the grid needs from it, so its public result does not show
 * these members, and a grid without it does not load its code. Not exported from
 * the package.
 */
/** A control in a cell or header. A `label` passes its press on to one. */
export const CONTROL = 'a[href],button,input:not([type=hidden]),select,textarea,label,[tabindex]';
const extensions = new WeakMap();
export function registerDataGridExtension(extension, hooks) {
    extensions.set(extension, hooks);
}
export function getDataGridExtension(extension) {
    return extension && extensions.get(toRaw(extension));
}
