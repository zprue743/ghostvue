import { computed, hasInjectionContext, inject, provide, toValue, useAttrs, } from 'vue';
const configKey = Symbol('ghostConfig');
const noConfig = {};
/**
 * `own` over `outer`, where an `undefined` member is not set and is left out, so
 * spreading the result over built-in strings keeps them. Returns one of the two
 * unchanged when it alone decides, so a family that a nested provider does not
 * mention keeps its identity and re-renders nothing.
 */
function mergeMembers(outer, own, merge = (_outer, value) => value) {
    if (!outer || !own) {
        const only = own ?? outer;
        if (!only || !Object.values(only).includes(undefined))
            return only;
    }
    const merged = {};
    for (const members of [outer, own]) {
        for (const [key, value] of Object.entries(members ?? {})) {
            if (value !== undefined)
                merged[key] = merge(merged[key], value);
        }
    }
    return merged;
}
function mergeConfig(outer, own) {
    return {
        locale: own.locale ?? outer.locale,
        dir: own.dir ?? outer.dir,
        // `null` is a value here: it renders overlays inline.
        portalTo: own.portalTo === undefined ? outer.portalTo : own.portalTo,
        messages: mergeMembers(outer.messages, own.messages, (family, strings) => mergeMembers(family, strings)),
        resolveLink: own.resolveLink ?? outer.resolveLink,
    };
}
/**
 * States {@link GhostConfigOptions} for every component below the caller, or for
 * a whole application when `app` is passed. A field left `undefined` keeps the
 * value of the next provider out. Pass a ref or a getter to change it later.
 *
 * @param options - Defaults for the components below.
 * @param app - Application to provide them for, outside a component's `setup`.
 */
export function provideGhostConfig(options, app) {
    if (app) {
        app.provide(configKey, computed(() => mergeConfig(noConfig, toValue(options))));
        return;
    }
    const outer = inject(configKey, undefined);
    provide(configKey, computed(() => mergeConfig(outer?.value ?? noConfig, toValue(options))));
}
/**
 * Options of the providers around the calling component, already merged. Holds
 * an empty object without a provider.
 */
export function useGhostConfig() {
    return inject(configKey, () => computed(() => noConfig), true);
}
/**
 * One field for a component that adopts it: its own prop, then the nearest
 * provider that sets the field. `undefined` means neither did, and the caller
 * applies its built-in default. Internal.
 *
 * A computed per field, so a change to another field re-renders nothing. The
 * guard is for composables that a test or an effect scope runs without an app.
 */
export function useConfigField(key, own) {
    const config = hasInjectionContext()
        ? inject(configKey, undefined)
        : undefined;
    return computed(() => {
        const value = own?.();
        return value === undefined ? config?.value[key] : value;
    });
}
/** `locale` for a component whose built-in default is `en-US`. Internal. */
export function useConfigLocale(props) {
    const locale = useConfigField('locale', () => props.locale);
    return computed(() => locale.value ?? 'en-US');
}
/**
 * The strings of one family: the root's own `messages`, then the providers',
 * member by member. `undefined` when neither is set. Internal.
 */
export function useConfigMessages(family, own) {
    const messages = useConfigField('messages');
    // Its own computed, so another family's change stops here.
    const provided = computed(() => messages.value?.[family]);
    return computed(() => mergeMembers(provided.value, own()));
}
/**
 * The `dir` attribute of a surface that teleports out of its place, where it
 * would otherwise take the direction of `<body>`. Empty when the surface stays
 * inline, no provider sets `dir`, or the consumer passes the attribute. Read it
 * during render. Internal.
 */
export function usePortalDirection(props) {
    const attrs = useAttrs();
    const dir = useConfigField('dir');
    const target = useConfigField('portalTo', () => props.portalTo);
    return () => dir.value !== undefined &&
        attrs['dir'] === undefined &&
        props.portal &&
        target.value !== null
        ? { dir: dir.value }
        : {};
}
