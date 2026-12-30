export const DIFF_SIDES = ['before', 'after'];
/**
 * Puts the rows of one column beside each other. In a run of changed lines, the
 * first removed line is beside the first added one, and so on, as in
 * `counterpart`. An unchanged line is on both sides.
 */
export function toDiffSides(rows, hunks) {
    const result = [];
    let removed = [];
    let added = [];
    for (const row of rows) {
        if (row.kind === 'gap') {
            result.push(row);
            continue;
        }
        const { key, line } = row;
        if (line.change === 'unchanged') {
            result.push({ kind: 'lines', key, before: line, after: line });
            continue;
        }
        ;
        (line.change === 'removed' ? removed : added).push(row);
        // Its last line ends a run. Two runs can meet without a line between them.
        const hunk = hunks.get(line);
        if (!hunk)
            continue;
        const count = Math.max(removed.length, added.length);
        for (let index = 0; index < count; index += 1) {
            const pair = [removed[index], added[index]];
            result.push({
                kind: 'lines',
                key: pair.map((side) => side?.key).join('/'),
                before: pair[0]?.line,
                after: pair[1]?.line,
                hunk: index === count - 1 ? hunk : undefined,
            });
        }
        removed = [];
        added = [];
    }
    return result;
}
/** Private: whether the text of a side can be selected, set on the table. */
export const selectVariable = (side) => `--_ghost-diff-select-${side}`;
/** Lets the table choose the side that a selection takes. */
export function sideSelection(side) {
    // Typed as the keyword it stands for: the types have no variables.
    const value = `var(${selectVariable(side)})`;
    return { '-webkit-user-select': value, userSelect: value };
}
