const NEW_THEME_NAME = 'my-theme';
/**
 * The built-in themes as settings. `calm`, `vibrant` and `mono` are the inputs
 * they are generated from; a test compares them. `default` is written by hand,
 * so its entry is only the nearest theme that `defineTheme` makes.
 */
export const startingPoints = {
    default: {
        label: 'Close to Default',
        settings: {
            name: NEW_THEME_NAME,
            primary: '#1d4ed8',
            neutralTint: '#334155',
        },
    },
    calm: {
        label: 'Calm',
        settings: {
            name: NEW_THEME_NAME,
            primary: 215,
            neutralTint: 215,
            roundness: 0.5,
            density: 'compact',
            motionIntensity: 0.6,
            elevation: 'subtle',
            gradient: 'none',
            interactivity: 'subtle',
        },
    },
    vibrant: {
        label: 'Vibrant',
        settings: {
            name: NEW_THEME_NAME,
            primary: 292,
            neutralTint: 280,
            roundness: 1,
            density: 'comfortable',
            motionIntensity: 1,
            elevation: 'dramatic',
            gradient: 'aurora',
            interactivity: 'expressive',
        },
    },
    mono: {
        label: 'Mono',
        settings: {
            name: NEW_THEME_NAME,
            primary: '#171717',
            neutralTint: 'none',
            roundness: 0,
            density: 'comfortable',
            motionIntensity: 0.45,
            elevation: 'subtle',
            gradient: 'none',
            interactivity: 'subtle',
        },
    },
};
/** What `defineTheme` uses for a setting that is left out. A test compares them. */
const defaults = {
    roundness: 1,
    density: 'comfortable',
    motionIntensity: 1,
    elevation: 'standard',
    gradient: 'subtle',
    interactivity: 'subtle',
    ink: 'fixed',
    print: 'mode',
};
/** `overrides.text.muted` is the entry `text.muted` of `overrides`. */
function locate(id) {
    const dot = id.indexOf('.');
    return dot === -1 ? [id] : [id.slice(0, dot), id.slice(dot + 1)];
}
function storedValue(settings, id) {
    const [input, entry] = locate(id);
    const value = settings[input];
    return (entry === undefined
        ? value
        : value?.[entry]);
}
/** The value that applies: the one that is set, or the default. */
export function readSetting(settings, id) {
    return storedValue(settings, id) ?? defaults[id];
}
/** Returns new settings. An input whose last entry is removed goes too. */
export function writeSetting(settings, id, value) {
    const [input, entry] = locate(id);
    const current = { ...settings };
    if (entry === undefined) {
        current[input] = value;
    }
    else {
        const entries = {
            ...current[input],
            [entry]: value,
        };
        if (value === undefined)
            Reflect.deleteProperty(entries, entry);
        current[input] = Object.keys(entries).length > 0 ? entries : undefined;
    }
    if (current[input] === undefined)
        Reflect.deleteProperty(current, input);
    return current;
}
export function sameValue(left, right) {
    if (typeof left !== 'object' || typeof right !== 'object') {
        return left === right;
    }
    return left.light === right.light && left.dark === right.dark;
}
/** The settings, of the ones asked about, that differ between two themes. */
export function differingSettings(ids, left, right) {
    return ids.filter((id) => !sameValue(readSetting(left, id), readSetting(right, id)));
}
export function resetSetting(state, id) {
    // What the starting point leaves out is left out again, not set to the default.
    const value = storedValue(startingPoints[state.start].settings, id);
    return { ...state, settings: writeSetting(state.settings, id, value) };
}
/**
 * Goes on from another starting point. Settings that were changed stay, so a
 * brand color can be tried on each of them.
 */
export function changeStart(ids, state, start) {
    const changed = differingSettings(ids, state.settings, startingPoints[state.start].settings);
    return {
        start,
        settings: changed.reduce((settings, id) => writeSetting(settings, id, readSetting(state.settings, id)), startingPoints[start].settings),
    };
}
/**
 * The starting point that settings differ least from. A file does not say which
 * one it was made from, because `defineTheme` does not know them.
 */
export function nearestStart(ids, settings) {
    const distance = (start) => differingSettings(ids, settings, startingPoints[start].settings).length;
    return Object.keys(startingPoints).reduce((nearest, start) => distance(start) < distance(nearest) ? start : nearest);
}
