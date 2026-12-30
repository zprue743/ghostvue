import { MARKER_BOX, defaultLineChartGeometry, } from '@ghostvue/core/chart-parts';
import { extendSharedMessages, listText, readLengths, summaryText, } from './chart-model';
/*
 * What GhostLineChart needs besides its layout
 * (docs/components/line-chart-spec.md): the sizes that a stylesheet sets, the
 * pointer rules and the texts. The layout is in `@ghostvue/core/chart`. Pointer
 * inspection reads its marker positions, and computes none.
 */
export const GEOMETRY_PROPERTIES = {
    yAxisWidth: '--ghost-line-chart-y-axis-width',
    xAxisHeight: '--ghost-line-chart-x-axis-height',
    directLabelWidth: '--ghost-line-chart-direct-label-width',
    tickSpacing: '--ghost-line-chart-tick-spacing',
    readoutBandHeight: '--ghost-line-chart-readout-band-height',
};
/** Reads the geometry properties; see `readLengths`. */
export function readGeometry(read, textScale, rem) {
    return readLengths(GEOMETRY_PROPERTIES, defaultLineChartGeometry(textScale), read, rem);
}
/** Whether (x, y) is inside the 24×24 box centered on a measured slot's marker. */
export function insideMarkerBox(centers, slot, x, y) {
    const center = centers[slot.seriesIndex]?.[slot.pointIndex];
    if (!center)
        return false;
    return (Math.abs(x - center.x) <= MARKER_BOX / 2 &&
        Math.abs(y - center.y) <= MARKER_BOX / 2);
}
/**
 * Inspection rule: the nearest point by x; among series measured there, the
 * one whose marker is nearest vertically, ties to the earlier series; the
 * first series when nothing is measured there.
 */
export function inspectAt(frame, centers, x, y) {
    const pointIndex = frame.nearestPoint(x);
    let best = 0;
    let bestDistance = Infinity;
    centers.forEach((row, seriesIndex) => {
        const center = row[pointIndex];
        if (!center)
            return;
        const distance = Math.abs(center.y - y);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = seriesIndex;
        }
    });
    return { seriesIndex: best, pointIndex };
}
/**
 * Press resolution (spec L15): the focused measured observation keeps a
 * press inside its marker box; a focused missing observation keeps a press
 * at its own point when no series is measured there; otherwise inspection
 * decides.
 */
export function resolvePress(frame, centers, x, y, focused) {
    if (focused) {
        const center = centers[focused.seriesIndex]?.[focused.pointIndex];
        if (center) {
            if (insideMarkerBox(centers, focused, x, y))
                return { ...focused, rule: 1 };
        }
        else if (focused.seriesIndex < centers.length) {
            const pointIndex = frame.nearestPoint(x);
            if (pointIndex === focused.pointIndex &&
                centers.every((row) => row[pointIndex] === undefined)) {
                return { ...focused, rule: 2 };
            }
        }
    }
    return { ...inspectAt(frame, centers, x, y), rule: 3 };
}
// ---- Messages --------------------------------------------------------------------------
export const defaultLineChartMessages = 
/* @__PURE__ */ extendSharedMessages({
    summary: ({ series, points }) => summaryText('Line chart', series, points),
    referencePointSummary: (marks) => listText('Marked point', marks.map(({ mark, point }) => `${mark.label} at ${point.label}`)),
});
/** Merges overrides over the English defaults; `undefined` members keep the default. */
export function resolveLineChartMessages(overrides) {
    // exactOptionalPropertyTypes keeps explicit `undefined` members out.
    return overrides
        ? { ...defaultLineChartMessages, ...overrides }
        : defaultLineChartMessages;
}
