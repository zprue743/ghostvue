/**
 * `unplugin-vue-components` resolver for themed GhostVue components and the
 * stylesheets they need, published as `@ghostvue/themes/resolver`.
 *
 * This entry runs in build tooling (a Vite, webpack or Rollup config), not in
 * the browser. It imports neither Vue nor the plugin: the returned object
 * matches the plugin's resolver contract structurally, so an application that
 * never auto-imports pays nothing for it.
 */
import { headlessComponentRecipes, themedComponentRecipes, } from './.registries/component-stylesheets.generated';
const OPTIONS = ['css'];
/** Names what is wrong with the options, so that a typo never passes. */
function assertOptions(options) {
    const unknown = Object.keys(options).filter((key) => !OPTIONS.includes(key));
    if (unknown.length > 0) {
        throw new TypeError(`[ghostvue] GhostVueThemesResolver does not know the option ${unknown
            .map((key) => `"${key}"`)
            .join(', ')}. Valid options: ${OPTIONS.join(', ')}.`);
    }
    if (options.css !== undefined && typeof options.css !== 'boolean') {
        throw new TypeError('[ghostvue] GhostVueThemesResolver needs a boolean for "css".');
    }
}
const own = (record, name) => (Object.hasOwn(record, name) ? record[name] : undefined);
/**
 * Creates an `unplugin-vue-components` resolver for every `Ghost*` component.
 *
 * A component with a theme comes from `@ghostvue/themes/components`, any other
 * one from `@ghostvue/vue`. Each brings `base.css` and its recipes, in the order
 * they have to load. Load a palette, such as `@ghostvue/themes/calm.css`,
 * yourself: the resolver cannot know which one the page uses.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import Components from 'unplugin-vue-components/vite'
 * import { GhostVueThemesResolver } from '@ghostvue/themes/resolver'
 *
 * export default defineConfig({
 *   plugins: [vue(), Components({ resolvers: [GhostVueThemesResolver()] })],
 * })
 * ```
 */
export function GhostVueThemesResolver(options = {}) {
    assertOptions(options);
    const css = options.css ?? true;
    return {
        type: 'component',
        resolve: (name) => {
            const themed = own(themedComponentRecipes, name);
            const recipes = themed ?? own(headlessComponentRecipes, name);
            if (!recipes)
                return undefined;
            return {
                name,
                from: themed ? '@ghostvue/themes/components' : '@ghostvue/vue',
                // A headless component without a recipe needs no `base.css` either.
                ...(css && (themed || recipes.length > 0)
                    ? {
                        sideEffects: [
                            '@ghostvue/themes/base.css',
                            ...recipes.map((slug) => `@ghostvue/themes/recipes/${slug}.css`),
                        ],
                    }
                    : {}),
            };
        },
    };
}
