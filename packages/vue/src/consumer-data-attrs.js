/**
 * Reads what an application adds to a row or item it does not render itself:
 * `class`, and `data-*` names the component does not use. Shared by
 * GhostScheduler's `eventAttrs` and GhostGantt's `taskAttrs`, so both follow
 * the same rules (scheduler specification, "Protected attributes").
 *
 * `true` becomes a present attribute, strings and numbers become text, and
 * any other value leaves the attribute out. Names are compared and stored in
 * ASCII lower case, as HTML stores them. A read that throws adds nothing.
 */
export function readConsumerDataAttrs(read, 
/** The component's own `data-*` names, in lower case. */
ownNames, reports) {
    const accepted = {};
    let supplied;
    try {
        supplied = read();
    }
    catch (error) {
        reports?.threw(error);
    }
    for (const [name, value] of Object.entries(supplied ?? {})) {
        const stored = name.toLowerCase();
        if (name === 'class')
            accepted[name] = value;
        else if (!stored.startsWith('data-') || ownNames.test(stored))
            reports?.dropped(name, stored);
        else if (value === true)
            accepted[stored] = '';
        else if (typeof value === 'string' || typeof value === 'number')
            accepted[stored] = String(value);
    }
    return accepted;
}
