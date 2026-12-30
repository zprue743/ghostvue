import { findControl, fitsControl, settingIds } from './controls';
import { readSetting, startingPoints, writeSetting, } from './settings';
const STORAGE_KEY = 'ghost-theme-studio';
export function loadWork() {
    try {
        return parseWork(window.localStorage.getItem(STORAGE_KEY));
    }
    catch {
        // The browser blocks storage. The Studio works, but forgets.
        return undefined;
    }
}
export function saveWork(work) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(work));
    }
    catch {
        // Blocked or full, as above.
    }
}
/**
 * Reads saved work. It can be from another version of the Studio or changed by
 * hand, so only values that a control can show are taken over. Whether they
 * make a theme is for `defineTheme` to say.
 */
export function parseWork(text) {
    if (text === null)
        return undefined;
    let work;
    try {
        work = JSON.parse(text);
    }
    catch {
        return undefined;
    }
    if (!isRecord(work) || !isRecord(work['state']))
        return undefined;
    const { start } = work['state'];
    if (typeof start !== 'string' || !Object.hasOwn(startingPoints, start)) {
        return undefined;
    }
    const settings = readSettings(work['state']['settings']);
    if (!settings)
        return undefined;
    const shown = readSettings(work['shown']);
    return {
        state: { start: start, settings },
        ...(shown && { shown }),
    };
}
function readSettings(value) {
    if (!isRecord(value))
        return undefined;
    const source = value;
    const { name, primary } = startingPoints.default.settings;
    const fits = (id) => {
        const control = findControl(id);
        return (control !== undefined && fitsControl(control, readSetting(source, id)));
    };
    // `defineTheme` has no theme without these two.
    if (!fits('name') || !fits('primary'))
        return undefined;
    return settingIds.reduce((settings, id) => fits(id) && Object.hasOwn(value, id.split('.')[0] ?? id)
        ? writeSetting(settings, id, readSetting(source, id))
        : settings, { name, primary });
}
function isRecord(value) {
    return typeof value === 'object' && value !== null;
}
