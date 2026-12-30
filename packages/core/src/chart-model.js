/*
 * What the chart layouts share: indexed data, value scales, ticks and paths
 * (docs/components/bar-chart-spec.md, "Composition"). The record types are the
 * line chart's; the bar chart's are aliases of them.
 */
/**
 * Indexed read for positions the caller has already bounded. A miss is a
 * programming error in this module, never a data problem.
 */
export function at(list, index) {
    const value = list[index];
    if (value === undefined)
        throw new RangeError(`No entry at ${String(index)}`);
    return value;
}
/**
 * Builds the dense value table. Duplicate series keys, point keys and values
 * are dropped first-wins; values whose point is unknown or whose value is not
 * finite are dropped and leave the slot missing. {@link findChartInputIssues}
 * lists them.
 */
export function indexChart(seriesInput, pointsInput) {
    const points = [];
    const pointPosition = new Map();
    for (const point of pointsInput) {
        if (pointPosition.has(point.key))
            continue;
        pointPosition.set(point.key, points.length);
        points.push(point);
    }
    const series = [];
    const seriesPosition = new Map();
    const values = [];
    for (const entry of seriesInput) {
        if (seriesPosition.has(entry.key))
            continue;
        seriesPosition.set(entry.key, series.length);
        series.push(entry);
        const row = new Array(points.length).fill(undefined);
        for (const { pointKey, value } of entry.values) {
            const position = pointPosition.get(pointKey);
            if (position === undefined ||
                row[position] !== undefined ||
                // Also false for a value that is not a number, such as untyped text.
                !Number.isFinite(value))
                continue;
            // Adding 0 turns -0, as in a negated count of 0, into 0.
            row[position] = value + 0;
        }
        values.push(row);
    }
    return { series, points, seriesPosition, pointPosition, values };
}
/**
 * What {@link indexChart} drops, in input order. Apart from it, so that only
 * an app that asks for the list pays for it: the components do in development.
 */
export function findChartInputIssues(series, points) {
    const issues = [];
    const pointKeys = new Set();
    for (const { key } of points) {
        if (pointKeys.has(key))
            issues.push({ kind: 'duplicate-point', key });
        pointKeys.add(key);
    }
    const seriesKeys = new Set();
    for (const { key: seriesKey, values } of series) {
        if (seriesKeys.has(seriesKey)) {
            issues.push({ kind: 'duplicate-series', key: seriesKey });
            continue;
        }
        seriesKeys.add(seriesKey);
        const measured = new Set();
        for (const { pointKey, value } of values) {
            if (!pointKeys.has(pointKey))
                issues.push({ kind: 'unknown-point', seriesKey, pointKey });
            else if (!Number.isFinite(value))
                issues.push({ kind: 'non-finite', seriesKey, pointKey, value });
            else if (measured.has(pointKey))
                issues.push({ kind: 'duplicate-value', seriesKey, pointKey });
            else
                measured.add(pointKey);
        }
    }
    return issues;
}
/** Builds the observation record for one slot of the index. */
export function observationAt(index, seriesIndex, pointIndex) {
    const series = at(index.series, seriesIndex);
    const point = at(index.points, pointIndex);
    return {
        seriesKey: series.key,
        pointKey: point.key,
        series,
        point,
        value: index.values[seriesIndex]?.[pointIndex],
        seriesIndex: index.positions?.[seriesIndex] ?? seriesIndex,
        pointIndex,
    };
}
/** The observation when it has a value. */
export function asMeasured(observation) {
    const { value } = observation;
    return value === undefined ? undefined : { ...observation, value };
}
/** One string per slot. Joined as JSON, so no two key pairs collide. */
export function slotKey(seriesKey, pointKey) {
    return JSON.stringify([seriesKey, pointKey]);
}
/** Whether a fixed domain can be used: finite, with its bottom below its top. */
export function isValidDomain(domain) {
    return (domain !== undefined &&
        Number.isFinite(domain[0]) &&
        Number.isFinite(domain[1]) &&
        domain[0] < domain[1]);
}
/** Smallest step of 1, 2 or 5 times a power of ten that is at least `raw`. */
export function niceStep(raw, integerOnly) {
    if (!(raw > 0) || !Number.isFinite(raw))
        return 1;
    const power = 10 ** Math.floor(Math.log10(raw));
    let step = 10 * power;
    for (const multiple of [1, 2, 5]) {
        // Tolerate floating-point noise such as 0.30000000000000004.
        if (multiple * power >= raw * (1 - 1e-9)) {
            step = multiple * power;
            break;
        }
    }
    return integerOnly ? Math.max(1, step) : step;
}
/*
 * Decimals that keep a multiple of `step` exact, relative to the step rather
 * than a fixed cap, so tiny finite measurements keep distinct ticks.
 * `toFixed` accepts at most 100.
 */
function decimalsOf(step) {
    if (Number.isInteger(step))
        return 0;
    return Math.min(100, Math.max(0, -Math.floor(Math.log10(step)) + 1));
}
/* More ticks than any plot height asks for; bounds the loop below. */
const MAX_TICKS = 100;
function roundTo(value, decimals) {
    const rounded = Number(value.toFixed(decimals));
    return Object.is(rounded, -0) ? 0 : rounded;
}
/**
 * The multiples of `step` from `low` to `high`. The count is bounded and every
 * tick must be above the previous one: near the limits of floating point (a
 * domain such as [1, 1 + EPSILON], or an index beyond the safe integers) a step
 * can stop moving the value, and an unbounded loop would hang render or SSR.
 *
 * A short plot has steps so large that a domain can hold one multiple or none.
 * One tick gives no scale, so the end farthest from it is added, or both ends.
 */
export function ticksBetween(low, high, step) {
    const ticks = [];
    const decimals = decimalsOf(step);
    const first = Math.ceil(low / step - 1e-9);
    for (let i = 0; i < MAX_TICKS; i++) {
        const tick = roundTo((first + i) * step, decimals);
        if (tick > high + step * 1e-9 || tick <= (ticks[i - 1] ?? -Infinity))
            break;
        ticks.push(tick);
    }
    if (ticks.length > 1)
        return ticks;
    const [only = low] = ticks;
    return only - low > high - only ? [low, only] : [only, high];
}
/** Intervals between ticks that fit into `length` pixels. */
export const intervalsIn = (length, tickPixels) => Math.max(1, Math.floor(Math.max(0, length) / tickPixels));
/**
 * Value domain and ticks. Automatic: from `min(0, smallest)` to the first tick
 * at or above the largest value, so zero is always on the scale; no values, or
 * only zeros, give `[0, 1]`. Ticks use steps of 1, 2 or 5 times a power of
 * ten, about one per `tickPixels` of `length`, and are never fractional when
 * every value and the domain are integers. `include` replaces the zero; one of
 * the values makes the scale fit them.
 */
export function computeScale(extent, fixedDomain, length, tickPixels, include = 0) {
    let { integers } = extent;
    const fixed = isValidDomain(fixedDomain);
    let low;
    let high;
    if (fixed) {
        low = fixedDomain[0];
        high = fixedDomain[1];
        if (!Number.isInteger(low) || !Number.isInteger(high))
            integers = false;
    }
    else {
        // With no values the extent is infinite the other way, which leaves 0.
        low = Math.min(include, extent.min);
        high = Math.max(include, extent.max);
        if (high === low)
            high = low + 1;
    }
    const step = niceStep((high - low) / intervalsIn(length, tickPixels), integers);
    const decimals = decimalsOf(step);
    if (!fixed) {
        low = roundTo(Math.floor(low / step + 1e-9) * step, decimals);
        high = roundTo(Math.ceil(high / step - 1e-9) * step, decimals);
        if (high <= low)
            high = roundTo(low + step, decimals);
        // Rounding can still collapse a domain at the floating-point limit.
        if (high <= low)
            high = low + Math.max(step, Math.abs(low) * 1e-9, 1e-300);
    }
    return { domain: [low, high], ticks: ticksBetween(low, high, step), fixed };
}
/**
 * Indices of x ticks: every k-th point so that labels are at least
 * `minSpacing` apart, always including the first point.
 */
export function tickIndices(pointCount, step, minSpacing) {
    // Without a step there is one point at most, and only the first gets a tick.
    const every = step > 0 ? Math.max(1, Math.ceil(minSpacing / step - 1e-9)) : pointCount;
    const indices = [];
    for (let index = 0; index < pointCount; index += every)
        indices.push(index);
    return indices;
}
/** Rounds a coordinate for compact, stable markup. */
export function px(value) {
    return Math.round(value * 100) / 100;
}
/** A length as a percentage of the layout, for boxes that scale with it. */
export function percent(value, total) {
    return total > 0 ? `${String(px((value / total) * 100))}%` : '0%';
}
/** Joins path commands, rounding numbers. */
export function pathData(...parts) {
    return parts
        .map((part) => (typeof part === 'number' ? String(px(part)) : part))
        .join(' ');
}
/**
 * Each value as a share of the measured ones (docs/components/pie-chart-spec.md,
 * "Shares"). `undefined` when they have none: nothing adds up to more than 0, or
 * a value is negative.
 */
export function shareValues(values) {
    let sum = 0;
    for (const value of values) {
        if (value === undefined)
            continue;
        if (value < 0)
            return undefined;
        sum += value;
    }
    return sum > 0 && Number.isFinite(sum)
        ? values.map((value) => value && value / sum)
        : undefined;
}
