import { at, slotKey, } from '@ghostvue/core/chart-parts';
/*
 * What the charts share besides their layout, which is in
 * `@ghostvue/core/chart-parts`: sizes from a stylesheet, the Tab stop, keys and
 * texts. Internal: no chart exports it.
 */
// ---- Geometry --------------------------------------------------------------------------
/** Label font size, in pixels, that every default length is set for. */
export const LABEL_SIZE = 12;
/**
 * Reads lengths from computed style values, in pixels, plain numbers or
 * `rem`. A missing or unparseable value keeps its default, so a page without
 * the variables lays out exactly as the server did.
 *
 * A custom property's computed value is the text the author wrote, so `rem` is
 * converted here, by `rem` pixels.
 */
export function readLengths(properties, defaults, read, rem) {
    const lengths = { ...defaults };
    for (const name of Object.keys(properties)) {
        const match = /^(\d*\.?\d+)(px|rem)?$/.exec(read(properties[name]).trim());
        if (match)
            lengths[name] = Number(match[1]) * (match[2] === 'rem' ? rem : 1);
    }
    return lengths;
}
/** Press tolerance: pointer down and up within this many CSS pixels. */
export const PRESS_SLOP = 4;
export function refKey(ref) {
    return ref && slotKey(ref.seriesKey, ref.pointKey);
}
/**
 * Repairs the Tab stop against a new index (spec "Data changes"): a removed
 * series moves to the series now at the same index, clamped; a removed point
 * to the point now at the same index, clamped. `undefined` when nothing is
 * charted.
 */
export function repairTabStop(stop, index) {
    if (index.series.length === 0 || index.points.length === 0)
        return undefined;
    if (!stop)
        return slotStop(index, 0, 0);
    const seriesIndex = index.seriesPosition.get(stop.seriesKey) ??
        Math.min(stop.seriesIndex, index.series.length - 1);
    const pointIndex = index.pointPosition.get(stop.pointKey) ??
        Math.min(stop.pointIndex, index.points.length - 1);
    return slotStop(index, seriesIndex, pointIndex);
}
export function slotStop(index, seriesIndex, pointIndex) {
    return {
        seriesKey: at(index.series, seriesIndex).key,
        pointKey: at(index.points, pointIndex).key,
        seriesIndex,
        pointIndex,
    };
}
/** Logical move for a key, or `undefined` when the key is not handled. */
export function moveForKey(key, ctrlKey, dir) {
    const right = dir === 'rtl' ? -1 : 1;
    switch (key) {
        case 'ArrowRight':
            return [0, right];
        case 'ArrowLeft':
            return [0, -right];
        case 'ArrowDown':
            return [1, 0];
        case 'ArrowUp':
            return [-1, 0];
        case 'Home':
            return [ctrlKey ? -Infinity : 0, -Infinity];
        case 'End':
            return [ctrlKey ? Infinity : 0, Infinity];
        default:
            return undefined;
    }
}
/** Applies a move; stops at edges. */
export function applyMove(slot, [seriesStep, pointStep], seriesCount, pointCount) {
    const stop = (index, count) => Math.max(0, Math.min(count - 1, index));
    return {
        seriesIndex: stop(slot.seriesIndex + seriesStep, seriesCount),
        pointIndex: stop(slot.pointIndex + pointStep, pointCount),
    };
}
// ---- Messages --------------------------------------------------------------------------
function pointText(point) {
    return point.description
        ? `${point.label}, ${point.description}`
        : point.label;
}
/** "2 series: Platform, Design." */
export const seriesText = (kind, series) => `${String(series.length)} ${kind}: ${series.map(({ label }) => label).join(', ')}.`;
/** The range of points, and how to read them. */
export function pointsText(points) {
    const first = points[0];
    const last = points[points.length - 1];
    const range = points.length === 1 && first
        ? `1 point: ${first.label}.`
        : first && last
            ? `${String(points.length)} points from ${first.label} to ${last.label}.`
            : '0 points.';
    return `${range} Use the arrow keys to inspect values.`;
}
/** Summary sentence: kind, series names and the range of points. */
export const summaryText = (kind, series, points) => `${kind}, ${seriesText('series', series)} ${pointsText(points)}`;
/** A share as a whole percent that never reads as nothing or as all of it. */
export function shareText(share, format) {
    const percents = Math.round(share * 100);
    if (percents === 0 && share > 0)
        return `<${format(0.01)}`;
    if (percents === 100 && share < 1)
        return `>${format(0.99)}`;
    return format(percents / 100);
}
/** "Reference lines: Capacity at 8, Minimum at 2." */
export const listText = (kind, entries) => `${kind}${entries.length > 1 ? 's' : ''}: ${entries.join(', ')}.`;
/** English defaults about one value, the same in every chart. */
export const cellMessages = {
    noData: 'No data',
    cellName: (observation, valueText) => `${observation.series.label}, ${pointText(observation.point)}: ${valueText}`,
    activateHint: 'Press Enter to open a value.',
    noDataToOpen: (observation) => `No data for ${observation.series.label}, ${observation.point.label}. There is nothing to open.`,
    // Reads labels only, so a chart with other records can use it.
    notOpenable: (observation) => `${observation.series.label}, ${observation.point.label} cannot be opened.`,
    empty: 'No data to chart',
};
/** The other English defaults of the charts with a values table. */
const tableMessages = {
    showTable: 'Show exact values',
    hideTable: 'Hide exact values',
    tableCaption: (label) => `${label}, exact values`,
    referenceLineSummary: (lines) => listText('Reference line', lines.map(({ line, valueText }) => `${line.label} at ${valueText}`)),
    referenceBandSummary: (bands) => listText('Reference band', bands.map(({ band, fromText, toText }) => `${band.label} from ${fromText} to ${toText}`)),
    pointColumn: 'Point',
    tableButtonContext: (observation) => `, ${observation.series.label}, ${observation.point.label}`,
    legendLabel: 'Series',
    // Reads labels only, as `notOpenable`.
    hiddenSummary: (hidden) => `Hidden: ${hidden.map(({ label }) => label).join(', ')}.`,
    allHidden: 'No series shown',
};
/**
 * One chart's defaults over the shared ones. Annotate module-level calls as
 * pure: bundlers keep a top-level object spread, and with it this module, in
 * every app that imports anything from the package.
 */
export function extendSharedMessages(own) {
    return { ...cellMessages, ...tableMessages, ...own };
}
