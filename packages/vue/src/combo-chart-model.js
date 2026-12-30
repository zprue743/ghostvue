import { CELL_BOX, barSpan, isBarDomain, intervalsIn, niceStep, computeScale, ticksBetween, MARKER_BOX, Y_TICK_PIXELS, createBarChartRegion, } from '@ghostvue/core/chart-parts';
import { defaultBarChartMessages } from './bar-chart-model';
import { pointsText, readLengths, seriesText } from './chart-model';
const defaultGeometry = (textScale) => ({
    pointAxisSize: 28 * textScale,
    valueAxisSize: 40 * textScale,
    lineAxisSize: 40 * textScale,
    tickSpacing: 56 * textScale,
    barMaxSize: 48,
    readoutBandHeight: 40 * textScale,
    // This chart has no reference lines.
    referenceLabelSize: 0,
    textScale,
});
export const DEFAULT_COMBO_GEOMETRY = /* @__PURE__ */ defaultGeometry(1);
const GEOMETRY_PROPERTIES = {
    pointAxisSize: '--ghost-combo-chart-point-axis-size',
    valueAxisSize: '--ghost-combo-chart-value-axis-size',
    lineAxisSize: '--ghost-combo-chart-line-axis-size',
    tickSpacing: '--ghost-combo-chart-tick-spacing',
    barMaxSize: '--ghost-combo-chart-bar-max-size',
    readoutBandHeight: '--ghost-combo-chart-readout-band-height',
    referenceLabelSize: '',
};
/** Reads the geometry properties; see `readLengths`. */
export const readComboChartGeometry = (read, textScale, rem) => readLengths(GEOMETRY_PROPERTIES, defaultGeometry(textScale), read, rem);
/** The values that an axis covers: ends of stacks, values of lines, or both. */
export function comboExtent(stacks, bars, lines) {
    const measured = lines
        .flat()
        .filter((value) => value !== undefined);
    const ends = [...stacks.flatMap(({ low, high }) => [low, high]), ...measured];
    return {
        min: Math.min(0, ...ends),
        max: Math.max(0, ...ends),
        integers: [...bars.flat(), ...measured].every((value) => value === undefined || Number.isInteger(value)),
    };
}
/**
 * Scales of one axis, or of two with their zeros at the same height (spec O4).
 * Each axis starts from the domain it would have alone. Of that, the longer side
 * of zero counts as 1 and the shorter one as a share; both axes then get the
 * larger share on each side.
 */
export function comboScales(axes, length, textScale = 1) {
    const tickPixels = Y_TICK_PIXELS * textScale;
    const alone = axes.map(({ extent, domain }) => {
        const usable = isBarDomain(domain) ? domain : undefined;
        const scale = computeScale(extent, usable, length, tickPixels);
        const [low, high] = scale.domain;
        return {
            ...scale,
            integers: extent.integers,
            // Nothing to show: it follows the other axis.
            free: !usable && extent.min === 0 && extent.max === 0,
            longer: Math.max(-low, high),
        };
    });
    const leading = alone.filter(({ free }) => !free);
    const share = (end) => Math.max(...leading.map(({ domain, longer }) => Math.abs(domain[end]) / longer));
    return alone.map((scale) => {
        const [low, high] = scale.domain;
        if (leading.length === 0 || axes.length === 1)
            return { ...scale, extended: false };
        const longer = scale.free ? 1 : scale.longer;
        // An end that keeps its place keeps its exact value.
        const down = share(0) * longer;
        const up = share(1) * longer;
        const keepsLow = !scale.free && -low >= down * (1 - 1e-12);
        const keepsHigh = !scale.free && high >= up * (1 - 1e-12);
        const domain = [keepsLow ? low : 0 - down, keepsHigh ? high : up];
        const step = niceStep((domain[1] - domain[0]) / intervalsIn(length, tickPixels), scale.integers);
        return {
            domain,
            ticks: ticksBetween(domain[0], domain[1], step),
            fixed: scale.fixed,
            extended: scale.fixed && !(keepsLow && keepsHigh),
        };
    });
}
// ---- Frame -----------------------------------------------------------------------------
/** The plotting region: a second axis takes its room from the end side. */
export function createComboRegion(options, lineAxis) {
    const width = Math.max(0, options.width - lineAxis);
    const region = createBarChartRegion({ ...options, width });
    return options.dir === 'rtl'
        ? { ...region, left: region.left + options.width - width }
        : region;
}
export function layoutComboMarks(bars, segments, barCount, lines, lineValues) {
    const barMarks = Array.from({ length: barCount }, (_, seriesIndex) => segments.map((atPoint, pointIndex) => {
        const segment = atPoint[seriesIndex];
        return (segment && {
            kind: 'bar',
            cell: segment.cell,
            drawn: barSpan(bars, pointIndex, seriesIndex, segment.start, segment.length),
            clipped: segment.clipped,
        });
    }));
    const [low, high] = lines.domain;
    const lineMarks = lineValues.map((row) => row.map((value, pointIndex) => {
        if (value === undefined)
            return undefined;
        const cell = {
            valueStart: Math.max(0, Math.min(lines.valueLength - MARKER_BOX, lines.valueOffset(value) - MARKER_BOX / 2)),
            valueSize: MARKER_BOX,
            pointStart: lines.pointCenter(pointIndex) - MARKER_BOX / 2,
            pointSize: MARKER_BOX,
        };
        return {
            kind: 'line',
            cell,
            drawn: cell,
            clipped: value < low || value > high,
        };
    }));
    return [...barMarks, ...lineMarks];
}
/** How far a position is outside a box. 0 inside it. */
function distanceTo(box, { value, point }) {
    const outside = (at, start, size) => Math.max(0, start - at, at - start - size);
    return Math.hypot(outside(value, box.valueStart, box.valueSize), outside(point, box.pointStart, box.pointSize));
}
const centerDistance = (box, { value, point }) => Math.hypot(value - box.valueStart - box.valueSize / 2, point - box.pointStart - box.pointSize / 2);
/** The mark with the lowest score at a point. Ties go to the earlier series. */
function bestMark(marks, pointIndex, score) {
    let best;
    let lowest = Infinity;
    marks.forEach((row, seriesIndex) => {
        const mark = row[pointIndex];
        const value = mark ? score(mark) : Infinity;
        if (value >= lowest)
            return;
        best = seriesIndex;
        lowest = value;
    });
    return best;
}
/**
 * Inspection rule: the nearest column. There, a marker whose box holds the
 * pointer comes first, then the bar under it, then the nearest of both. A bar
 * without length in a stack is chosen only when there is nothing else.
 */
export function inspectComboAt(frame, marks, x, y) {
    const position = frame.locate(x, y);
    const pointIndex = Math.max(0, Math.min(frame.pointCount - 1, Math.floor(position.point / (frame.space || 1))));
    const seriesIndex = bestMark(marks, pointIndex, ({ kind, drawn }) => {
        const distance = distanceTo(drawn, position);
        if (kind === 'line')
            // Below 0 inside its box, and lowest at its center.
            return distance || -1 / (1 + centerDistance(drawn, position));
        return drawn.valueSize > 0 || frame.slots > 1 ? distance : 1e6 + distance;
    });
    return { seriesIndex: seriesIndex ?? 0, pointIndex };
}
/**
 * Press resolution, as in the bar chart: a mouse or pen takes the inspected
 * value. A tap also keeps the focused value inside its box, and reaches bars
 * shorter than a target through theirs. A focused missing value keeps a press at
 * its own point when nothing is measured there.
 */
export function resolveComboPress(frame, marks, x, y, focused, touch) {
    const position = frame.locate(x, y);
    const holds = (mark) => mark !== undefined && distanceTo(mark.cell, position) === 0;
    const markAt = (slot) => slot && marks[slot.seriesIndex]?.[slot.pointIndex];
    if (touch && focused && holds(markAt(focused)))
        return { ...focused, inside: true, onFocused: true };
    const inspected = inspectComboAt(frame, marks, x, y);
    const { pointIndex } = inspected;
    if (!markAt(inspected)) {
        const keeps = focused?.pointIndex === pointIndex;
        return { ...(keeps ? focused : inspected), inside: false, onFocused: keeps };
    }
    const onMarker = markAt(inspected)?.kind === 'line' && holds(markAt(inspected));
    const thin = touch && !onMarker
        ? bestMark(marks, pointIndex, (mark) => mark.drawn.valueSize > 0 &&
            mark.drawn.valueSize < CELL_BOX &&
            holds(mark)
            ? centerDistance(mark.drawn, position)
            : Infinity)
        : undefined;
    const slot = { pointIndex, seriesIndex: thin ?? inspected.seriesIndex };
    return {
        ...slot,
        inside: holds(markAt(slot)),
        // A tap inside the focused cell's box is answered above.
        onFocused: !touch &&
            focused?.seriesIndex === slot.seriesIndex &&
            focused.pointIndex === pointIndex,
    };
}
// ---- Messages --------------------------------------------------------------------------
export const defaultComboChartMessages = 
/* @__PURE__ */ Object.assign({}, defaultBarChartMessages, {
    summary: ({ bars, lines, points, }) => [
        'Combined chart.',
        bars.length > 0 && seriesText('bar series', bars),
        lines.length > 0 && seriesText('line series', lines),
        pointsText(points),
    ]
        .filter(Boolean)
        .join(' '),
    legendItem: (seriesLabel, axisLabel) => `${seriesLabel} (${axisLabel})`,
});
