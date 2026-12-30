/**
 * Reads hunks (docs/components/diff-spec.md, "Changes from a server") into the
 * lines, markers, counts and runs of changed lines that a diff shows. A whole
 * comparison is read too, as one hunk that starts at line 1 on both sides.
 *
 * `before` and `after` are the numbers of the next line on each side. The lines
 * skipped since the hunk before are the same on both sides, so one start is
 * enough: a side without lines is not read, and Git writes another number there
 * than most libraries. A hunk that cannot come from the same diff as the ones
 * before it is shown as well as possible, without a marker before it.
 */
export function readDiffHunks(source, afterLineCount, 
/** Known for a comparison only: hunks do not say how lines end. */
lineEndingChanges = 0) {
    /** Every given line, and a gap for the lines skipped between two hunks. */
    const rows = [];
    const lines = [];
    const counts = { added: 0, removed: 0, unchanged: 0 };
    /** Runs of changed lines, by the last line of each. */
    const hunks = new Map();
    /** Position of the first hunk that does not fit. */
    let invalidHunk;
    let before = 1;
    let after = 1;
    // The run of changed lines being read.
    let removed = [];
    let added = [];
    const endRun = () => {
        const last = lines.at(-1);
        if (last && removed.length + added.length > 0) {
            hunks.set(last, {
                index: hunks.size,
                beforeStart: before - removed.length,
                beforeCount: removed.length,
                afterStart: after - added.length,
                afterCount: added.length,
            });
        }
        removed = [];
        added = [];
    };
    const skip = (count) => {
        if (count > 0) {
            endRun();
            rows.push({ kind: 'gap', key: ['gap', before, after].join(':'), count });
        }
    };
    source.forEach((hunk, index) => {
        const nextBefore = before;
        const nextAfter = after;
        // Lines skipped on one side, or `undefined` for a side without lines.
        const skippedOn = (side, start, next) => hunk.lines.some(({ change }) => change === side || change === 'unchanged')
            ? start - next
            : undefined;
        const skippedBefore = skippedOn('removed', hunk.beforeStart, before);
        const skippedAfter = skippedOn('added', hunk.afterStart, after);
        const skipped = skippedBefore ?? skippedAfter ?? 0;
        const fits = skipped >= 0 && skipped === (skippedAfter ?? skipped);
        if (fits)
            skip(skipped);
        else {
            endRun();
            invalidHunk ??= index;
        }
        // A start below 1 or that is no number cannot be shown, so count from 1.
        before = Math.max(before + (skippedBefore ?? skipped), 1) || 1;
        after = Math.max(after + (skippedAfter ?? skipped), 1) || 1;
        for (const { change, text } of hunk.lines) {
            if (change === 'unchanged')
                endRun();
            const line = {
                change,
                text,
                beforeLine: change === 'added' ? null : before++,
                afterLine: change === 'removed' ? null : after++,
                counterpart: null,
            };
            counts[change] += 1;
            if (change !== 'unchanged') {
                const [own, other] = change === 'added' ? [added, removed] : [removed, added];
                const partner = other[own.push(line) - 1];
                if (partner) {
                    line.counterpart = partner.text;
                    partner.counterpart = text;
                }
            }
            lines.push(line);
            rows.push({
                kind: 'line',
                // Numbers can repeat once a hunk did not fit; keys must not.
                key: invalidHunk === undefined
                    ? [line.beforeLine, line.afterLine].join(':')
                    : String(rows.length),
                line,
            });
        }
        // A hunk that went back does not make the lines after it count twice. Its
        // own last run is numbered before the count moves on.
        if (!fits)
            endRun();
        before = Math.max(before, nextBefore);
        after = Math.max(after, nextAfter);
    });
    endRun();
    skip((afterLineCount ?? 0) + 1 - after);
    return { ...counts, rows, lines, hunks, invalidHunk, lineEndingChanges };
}
