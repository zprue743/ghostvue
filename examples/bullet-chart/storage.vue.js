import '@ghostvue/themes/recipes/bullet-chart.css';
import { ref } from 'vue';
import { GhostBulletChart } from '@ghostvue/vue';
/*
 * A stacked meter. The capacity is the target, so the table can say "3 GB
 * over": `max` would only end the scale.
 */
const segments = [
    { key: 'images', label: 'Images', value: 61.4 },
    { key: 'video', label: 'Video', value: 28.9 },
    { key: 'documents', label: 'Documents', value: 9.7 },
    { key: 'other', label: 'Other', value: 3 },
];
// Without segments the chart shows its `empty` slot instead.
const emptied = ref(false);
const formatValue = (value) => `${value.toLocaleString('en-US')} GB`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(emptied, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "storage-demo ghost-themed-scope" },
    });
    /** @type {__VLS_StyleScopedClasses['storage-demo']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-themed-scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "checkbox",
    });
    (emptied.value);
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostBulletChart | typeof GhostBulletChart} */
    GhostBulletChart;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        label: "Storage by file type", segments: (emptied.value ? [] : __VLS_unwrap(segments, {})), target: ({ label: 'Capacity', value: 100 }), formatValue: (__VLS_unwrap(formatValue, {})), messages: ({ partColumn: 'File type', valueColumn: 'Used' }),
    }));
    const __VLS_2 = __VLS_1({
        label: "Storage by file type",
        segments: (emptied.value ? [] : __VLS_unwrap(segments, {})),
        target: ({ label: 'Capacity', value: 100 }),
        formatValue: (__VLS_unwrap(formatValue, {})),
        messages: ({ partColumn: 'File type', valueColumn: 'Used' }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { empty: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [emptied, emptied, segments, formatValue,];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
