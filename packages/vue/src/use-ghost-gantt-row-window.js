import { onScopeDispose, toValue, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useVirtualList } from './use-virtual-list';
/** Rows in the server HTML and the first client render. */
const INITIAL_ROWS = 20;
/** More rows than fit on a screen, for the warning below. */
const TOO_MANY_ROWS = 200;
/** How long a stylesheet that limits the height may take before the warning. */
const WARNING_DELAY = 1000;
/**
 * Mounts only the rows of a {@link GhostGantt} that are near the visible ones,
 * for charts with hundreds of tasks or more. Pass the result to the `rowWindow`
 * prop and give the treegrid a limited height. Finding text in the page and
 * printing reach only the mounted rows.
 */
export function useGhostGanttRowWindow(options = {}) {
    const rowWindow = {
        connect(chart) {
            const list = useVirtualList({
                keys: chart.rows,
                enabled: () => true,
                overscan: () => toValue(options.overscan),
                active: chart.active,
                initialCount: options.initialRowCount ?? INITIAL_ROWS,
                getStandIn: chart.getStandIn,
                getInset: chart.getInset,
            });
            if (process.env.NODE_ENV !== 'production') {
                let warning;
                const stop = watch(list.rows, (rows) => {
                    clearTimeout(warning);
                    // Every row is mounted without a layout too, as in jsdom.
                    if (rows.length <= TOO_MANY_ROWS ||
                        document.documentElement.clientHeight === 0)
                        return;
                    warning = setTimeout(() => {
                        stop();
                        logGhostCode('GHOST085', { count: String(rows.length - 1) });
                    }, WARNING_DELAY);
                }, { flush: 'post' });
                onScopeDispose(() => {
                    clearTimeout(warning);
                });
            }
            return list;
        },
    };
    return rowWindow;
}
