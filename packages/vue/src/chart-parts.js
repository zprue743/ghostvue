import { patternTile, roundSum, seriesPattern, } from '@ghostvue/core/chart-parts';
/** The first part of each key, in order. */
export function uniqueParts(parts) {
    const byKey = new Map();
    for (const part of parts) {
        if (!byKey.has(part.key))
            byKey.set(part.key, part);
    }
    return [...byKey.values()];
}
/** The measured value, or `undefined` for a missing or an invalid one. */
export function partValue({ value }) {
    // Adding 0 turns -0, as in a negated count of 0, into 0.
    return Number.isFinite(value) ? Number(value) + 0 : undefined;
}
/** The sum of the measured values, or `undefined` when nothing is measured. */
export function measuredTotal(values) {
    const measured = values.filter((value) => value !== undefined);
    return measured.length > 0
        ? roundSum(measured.reduce((sum, value) => sum + value, 0))
        : undefined;
}
/** The parts that a chart leaves out, for development warnings. */
export function partIssues(name, parts) {
    const keys = new Set();
    return parts.flatMap(({ key, value }, i) => {
        const item = `${name}[${String(i)}]`;
        if (keys.has(key)) {
            return [`${item}, because an earlier one has the key "${key}"`];
        }
        keys.add(key);
        return value == null || Number.isFinite(value)
            ? []
            : [
                `the value of ${item}, because ${String(value)} is not a finite number`,
            ];
    });
}
/** The fill of a part in the drawing and in its sample, which defines it. */
export function partFill(part, index, baseId) {
    const pattern = seriesPattern(part, index);
    const tile = patternTile(pattern);
    const patternId = `${baseId}-pattern-${String(index)}`;
    return {
        attrs: { 'data-series-index': index, 'data-pattern': pattern },
        tile,
        patternId,
        paint: tile ? `url(#${patternId})` : 'currentColor',
    };
}
