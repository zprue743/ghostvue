/**
 * Lazy Vite glob of every example SFC. Keys are
 * `./<component>/<example>.vue`. Docs and the playground both import this
 * module so the file list cannot drift between those hosts.
 *
 * Keep it lazy, and do not add an eager `?raw` glob beside it: both hosts load
 * this module at startup, so every page would download every example's source.
 * Each docs page already carries the highlighted source of its own examples.
 */
export const exampleModules = import.meta.glob('./*/*.vue');
export function exampleFileKey(id) {
    return `./${id}.vue`;
}
export function exampleLoader(id) {
    return exampleModules[exampleFileKey(id)];
}
export function exampleIdsFromModules() {
    return Object.keys(exampleModules)
        .map((key) => key.replace(/^\.\//, '').replace(/\.vue$/, ''))
        .sort();
}
