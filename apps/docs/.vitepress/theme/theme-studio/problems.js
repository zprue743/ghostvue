import { findControl } from './controls';
/** Turns what `defineTheme` found into messages for the controls. */
export function describeProblems(failures, settings) {
    return failures.map((failure) => {
        if (failure.kind === 'value') {
            const { input, key, mode, message } = failure;
            const control = findControl(key === undefined ? input : `${input}.${key}`);
            return {
                ids: control ? [control.id] : [],
                ...(mode && { mode }),
                message: control && 'accepts' in control ? control.accepts : message,
            };
        }
        const { token, against, mode, measured, needed } = failure;
        // Either color can be the one to change, if the person has set it.
        const controls = [token, against]
            .filter((name) => name in (settings.overrides ?? {}))
            .flatMap((name) => findControl(`overrides.${name}`) ?? []);
        return {
            ids: controls.map(({ id }) => id),
            mode,
            message: `${nameOf(token)} on ${nameOf(against)} has a contrast of ${floor(measured)}:1 in ${mode} mode. It needs ${String(needed)}:1.`,
        };
    });
}
function nameOf(token) {
    return findControl(`overrides.${token}`)?.label ?? token;
}
/** Rounded down, so that 4.496 does not read as the 4.5 that it misses. */
function floor(ratio) {
    return (Math.floor(ratio * 100) / 100).toFixed(2);
}
