import { at, indexChart, pathData, px } from './chart-model.js';
import { DASH_ARRAY, DIRECT_LABEL_LINE_HEIGHT, REFERENCE_LABEL_GAP, computeYScale, createLineChartFrame, defaultLineChartGeometry, isOpenMarker, keepReferenceBands, keepReferenceLines, layoutReferenceLines, layoutReferencePoints, linePath, markerPath, placeDirectLabels, pointRatios, seriesCues, seriesRuns, xTickIndices, } from './line-chart-model.js';
/* Room for the axis titles, added to the axis areas when a title is set. */
const TITLE_SIZE = 16;
/**
 * The whole layout of `GhostLineChart`, with the parts that its pointer rules
 * need besides the drawing.
 */
export function drawLineChart({ xLabel, yLabel, yDomain, curve, area }, { index, geometry, referenceLines, referenceBands, formatValue, ...input }) {
    const { textScale } = geometry;
    const { series, points, values } = index;
    const titleSize = TITLE_SIZE * textScale;
    const xAxisHeight = geometry.xAxisHeight + (xLabel ? titleSize : 0);
    const scale = computeYScale(values, yDomain, input.height - geometry.readoutBandHeight - xAxisHeight, [
        ...referenceLines,
        ...referenceBands.flatMap(({ from, to }) => [
            { value: from },
            { value: to },
        ]),
    ], textScale);
    const frame = createLineChartFrame({
        ...input,
        geometry: {
            ...geometry,
            yAxisWidth: geometry.yAxisWidth + (yLabel ? titleSize : 0),
            xAxisHeight,
        },
        pointCount: points.length,
        domain: scale.domain,
    });
    const { region, width, height, dir } = frame;
    const centers = values.map((row) => row.map((value, pointIndex) => value === undefined
        ? undefined
        : { x: frame.x(pointIndex), ...frame.y(value) }));
    const lineHeight = DIRECT_LABEL_LINE_HEIGHT * textScale;
    const titleInset = 10 * textScale;
    const rtl = dir === 'rtl';
    const regionRight = region.left + region.width;
    const regionBottom = region.top + region.height;
    const [low, high] = scale.domain;
    const hasZero = low <= 0 && high >= 0;
    const baselineY = px(frame.y(hasZero ? 0 : low).y);
    const labels = [];
    const drawn = series.map((entry, row) => {
        const { key, label } = entry;
        const seriesIndex = index.positions?.[row] ?? row;
        const cues = seriesCues(entry, seriesIndex);
        const lines = [];
        const areas = [];
        const isolated = new Set();
        for (const run of seriesRuns(values[row] ?? [])) {
            const ends = run.flatMap((pointIndex) => centers[row]?.[pointIndex] ?? []);
            const [first, second] = ends;
            if (!first || !second) {
                isolated.add(run[0]);
                continue;
            }
            const line = linePath(ends, curve === 'step');
            lines.push(line);
            // The line already ends at the last point: down to zero, and back.
            if (area && hasZero)
                areas.push(`${line} ${pathData('V', baselineY, 'H', first.x, 'Z')}`);
        }
        let last;
        const markers = points.flatMap((point, pointIndex) => {
            const center = centers[row]?.[pointIndex];
            if (!center)
                return [];
            last = center;
            return [
                {
                    key: point.key,
                    pointIndex,
                    d: markerPath(cues.marker, center.x, center.y),
                    isolated: isolated.has(pointIndex),
                    clipped: center.clipped,
                },
            ];
        });
        if (last && input.directLabels)
            labels.push({
                key,
                seriesIndex,
                ...cues,
                label,
                x: px(last.x + (rtl ? -8 : 8)),
                y: last.y,
            });
        return {
            key,
            seriesIndex,
            ...cues,
            dashArray: DASH_ARRAY[cues.dash],
            open: isOpenMarker(cues.marker),
            lines,
            areas,
            points: markers,
        };
    });
    placeDirectLabels(labels, lineHeight, region.top, regionBottom);
    const references = layoutReferenceLines(referenceLines, scale, frame, referenceBands, lineHeight);
    const drawing = {
        width,
        height,
        dir,
        viewBox: pathData(0, 0, width, height),
        region,
        regionRight,
        regionBottom,
        domain: scale.domain,
        yTickX: px(rtl ? regionRight + 6 : region.left - 6),
        yTickAnchor: rtl ? 'start' : 'end',
        yTicks: scale.ticks.map((value) => ({
            key: String(value),
            y: px(frame.y(value).y),
            text: formatValue(value),
        })),
        xTickY: px(regionBottom + lineHeight),
        xTicks: xTickIndices(frame, points.length, geometry.tickSpacing).map((pointIndex) => {
            const { key, label } = at(points, pointIndex);
            return { key, x: px(frame.x(pointIndex)), text: label };
        }),
        baselineY,
        yTitle: yLabel
            ? {
                x: px(rtl ? width - titleInset : titleInset),
                y: px(region.top + region.height / 2),
                rotate: rtl ? 90 : -90,
            }
            : undefined,
        xTitle: xLabel
            ? {
                x: px(region.left + region.width / 2),
                y: px(regionBottom + lineHeight + titleSize),
            }
            : undefined,
        labelAnchor: rtl ? 'end' : 'start',
        referenceLabelX: px(rtl
            ? regionRight - REFERENCE_LABEL_GAP
            : region.left + REFERENCE_LABEL_GAP),
        references: references.filter((entry) => !entry.band),
        bands: references.flatMap((entry) => entry.band ? [{ ...entry, ...entry.band }] : []),
        marks: layoutReferencePoints(input.marks, input.markWidths, frame, lineHeight),
        series: drawn,
        directLabels: labels,
    };
    return { drawing, frame, centers };
}
/** Marks whose point exists and that have text in their label. */
export function keepReferencePoints(marks, { points, pointPosition }) {
    return marks.flatMap((mark) => {
        const pointIndex = pointPosition.get(mark.pointKey) ?? -1;
        const point = points[pointIndex];
        return point && mark.label.trim()
            ? [{ mark, label: mark.label, point, pointIndex }]
            : [];
    });
}
/**
 * Positions and paths of a line chart, as `GhostLineChart` draws them. Plain
 * data in and out: it needs no page and keeps nothing.
 */
export function layoutLineChart(options) {
    const index = indexChart(options.series, options.points);
    const { pointPosition, geometry, measureText } = options;
    const marks = keepReferencePoints(options.referencePoints ?? [], index);
    return drawLineChart(options, {
        ...options,
        index,
        geometry: {
            ...defaultLineChartGeometry(geometry?.textScale ?? 1),
            ...geometry,
        },
        dir: options.dir ?? 'ltr',
        ratios: pointPosition && pointRatios(index.points, pointPosition).ratios,
        directLabels: options.directLabels ?? options.width >= 480,
        referenceLines: keepReferenceLines(options.referenceLines ?? []),
        referenceBands: keepReferenceBands(options.referenceBands ?? []),
        marks,
        markWidths: measureText ? marks.map(({ label }) => measureText(label)) : [],
    }).drawing;
}
