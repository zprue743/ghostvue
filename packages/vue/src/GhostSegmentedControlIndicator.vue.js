import { computed, inject } from 'vue';
import { ghostSegmentedControlContextKey } from './ghost-segmented-control';
import { trackReactiveReads } from './track-reactive-reads';
const { defineProps, } = {};
const __VLS_props = defineProps();
const group = inject(ghostSegmentedControlContextKey);
if (!group) {
    throw new Error('GhostSegmentedControlIndicator must be used inside GhostSegmentedControl');
}
const indicatorAttrs = computed(() => {
    trackReactiveReads(group.registryVersion);
    const visible = group.selectedIndex.value >= 0;
    return {
        class: 'ghost-segmented-control-indicator',
        'data-part': 'indicator',
        'aria-hidden': true,
        'data-indicator-visible': visible ? 'true' : 'false',
        style: {
            '--ghost-segmented-item-count': String(Math.max(group.itemCount.value, 1)),
            '--ghost-segmented-selected-index': String(group.selectedIndex.value),
        },
    };
});
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_asFunctionalElement1(__VLS_intrinsics.div)({
        ...(__VLS_unwrap(indicatorAttrs, {})),
    });
    // @ts-ignore
    [indicatorAttrs,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
