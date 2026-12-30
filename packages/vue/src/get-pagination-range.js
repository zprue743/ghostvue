function finiteInt(value, fallback) {
    if (value == null || !Number.isFinite(value))
        return fallback;
    const floored = Math.floor(value);
    return floored < 0 ? fallback : floored;
}
/**
 * Pure pagination range with ellipsis markers. Used by {@link useGhostPagination}
 * and covered by unit tests so ellipsis placement stays stable.
 */
export function getPaginationRange(options) {
    const pageCount = Math.max(1, finiteInt(options.pageCount, 1));
    const siblingCount = finiteInt(options.siblingCount, 1);
    const boundaryCount = finiteInt(options.boundaryCount, 1);
    const page = Math.min(pageCount, Math.max(1, finiteInt(options.page, 1) || 1));
    const compactThreshold = siblingCount * 2 + 3 + boundaryCount * 2;
    if (pageCount <= compactThreshold) {
        const compact = [];
        for (let index = 1; index <= pageCount; index++) {
            compact.push({ type: 'page', page: index });
        }
        return compact;
    }
    const pages = new Set();
    for (let i = 1; i <= Math.min(boundaryCount, pageCount); i++) {
        pages.add(i);
    }
    for (let i = Math.max(pageCount - boundaryCount + 1, 1); i <= pageCount; i++) {
        pages.add(i);
    }
    for (let i = page - siblingCount; i <= page + siblingCount; i++) {
        if (i >= 1 && i <= pageCount)
            pages.add(i);
    }
    const sorted = [...pages].sort((a, b) => a - b);
    const result = [];
    for (let index = 0; index < sorted.length; index++) {
        const value = sorted[index];
        if (value === undefined)
            continue;
        const previous = sorted[index - 1];
        if (previous !== undefined && value - previous > 1) {
            // The current page and its siblings are always in `sorted`, so a gap
            // lies wholly before or after the current page. Placement follows that
            // side, not the gap's order: page 1 of 20 has one gap, and it is `end`.
            // At most one gap falls on each side, which keeps `placement` unique.
            const placement = value <= page ? 'start' : 'end';
            result.push({ type: 'ellipsis', placement });
        }
        result.push({ type: 'page', page: value });
    }
    return result;
}
