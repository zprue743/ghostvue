import '@ghostvue/themes/recipes/gantt.css';
import { nextTick, shallowRef, useTemplateRef } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { CalendarDate, GhostGantt, useGhostGanttRowWindow, } from '@ghostvue/vue';
const first = new CalendarDate(2027, 1, 4);
const range = { start: first, finish: new CalendarDate(2027, 12, 31) };
const steps = [
    { title: 'Sign the lease', from: 0, days: 10 },
    { title: 'Fit out the shop', from: 10, days: 30 },
    { title: 'Hire the staff', from: 40, days: 14 },
    { title: 'Fill the shelves', from: 54, days: 6 },
];
/* 20 regions with 50 shops each: 1,000 shops, and 5,000 tasks to open them. */
const tasks = [];
const dependencies = [];
for (let region = 1; region <= 20; region += 1) {
    const regionId = `region-${String(region)}`;
    tasks.push({
        id: regionId,
        title: `Region ${String(region)}`,
        schedule: {
            kind: 'span',
            start: first.add({ days: region * 5 }),
            finish: first.add({ days: region * 5 + 49 * 4 + 60 }),
        },
    });
    for (let shop = 1; shop <= 50; shop += 1) {
        const id = `${regionId}-shop-${String(shop)}`;
        const start = first.add({ days: region * 5 + (shop - 1) * 4 });
        tasks.push({
            id,
            parentId: regionId,
            title: `Shop ${String((region - 1) * 50 + shop)}`,
            schedule: { kind: 'span', start, finish: start.add({ days: 60 }) },
        });
        const parts = steps.map(({ title, from, days }, at) => ({
            id: `${id}-${String(at)}`,
            parentId: id,
            title,
            schedule: {
                kind: 'span',
                start: start.add({ days: from }),
                finish: start.add({ days: from + days - 1 }),
            },
        }));
        const opening = {
            id: `${id}-open`,
            parentId: id,
            title: 'Open',
            schedule: {
                kind: 'milestone',
                date: start.add({ days: 60 }),
            },
        };
        tasks.push(...parts, opening);
        [...parts.slice(1), opening].forEach((task, at) => {
            dependencies.push({
                id: `${id}-link-${String(at)}`,
                type: 'finish-to-start',
                predecessorId: parts[at]?.id ?? '',
                successorId: task.id,
            });
        });
    }
}
const parents = [
    ...new Set(tasks.flatMap(({ parentId }) => (parentId ? [parentId] : []))),
];
const rowWindow = useGhostGanttRowWindow();
const expanded = shallowRef(['region-1', 'region-1-shop-1']);
const chart = useTemplateRef('chart');
function openAll() {
    expanded.value = parents;
}
/* The row may be in a closed region, and it does not have to be in the page. */
async function goToShop() {
    const shop = 'region-13-shop-40';
    expanded.value = [...new Set([...expanded.value, 'region-13', shop])];
    await nextTick();
    chart.value?.focusTask(shop);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['long-plan__chart']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "long-plan" },
    });
    /** @type {__VLS_StyleScopedClasses['long-plan']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "long-plan__actions" },
    });
    /** @type {__VLS_StyleScopedClasses['long-plan__actions']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (openAll),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline",
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (goToShop),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostGantt} */
    GhostGantt;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ref: "chart", expanded: (__VLS_unwrap(expanded, {})), ...{ class: "long-plan__chart" }, 'aria-label': "Shop openings", timeScale: "week", tasks: (__VLS_unwrap(tasks, {})), dependencies: (__VLS_unwrap(dependencies, {})), range: (__VLS_unwrap(range, {})), columns: ([]), rowWindow: (__VLS_unwrap(rowWindow, {})),
    }));
    const __VLS_18 = __VLS_17({
        ref: "chart",
        expanded: (__VLS_unwrap(expanded, {})),
        ...{ class: "long-plan__chart" },
        'aria-label': "Shop openings",
        timeScale: "week",
        tasks: (__VLS_unwrap(tasks, {})),
        dependencies: (__VLS_unwrap(dependencies, {})),
        range: (__VLS_unwrap(range, {})),
        columns: ([]),
        rowWindow: (__VLS_unwrap(rowWindow, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['long-plan__chart']} */ ;
    // @ts-ignore
    [expanded, tasks, dependencies, range, rowWindow,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
