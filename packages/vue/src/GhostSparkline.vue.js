import { isValidDomain } from '@ghostvue/core/chart-parts';
import { computed, onMounted, shallowRef, useTemplateRef, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { useConfigField, useConfigLocale, useConfigMessages, } from './ghost-config-provider';
import { SPARKLINE_HEIGHT, SPARKLINE_WIDTH, defaultSparklineSummary, measuredValue, sparklineRuns, summarizeSparkline, } from './sparkline-model';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    valueDomain: undefined,
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    messages: undefined,
});
const rootRef = useTemplateRef('root');
// Server markup is LTR unless a config provider says otherwise; the browser reads
// the computed direction after mount.
const measuredDir = shallowRef();
const configuredDir = useConfigField('dir');
onMounted(() => {
    if (!props.dir && rootRef.value) {
        measuredDir.value =
            getComputedStyle(rootRef.value).direction === 'rtl' ? 'rtl' : 'ltr';
    }
});
const rtl = computed(() => (props.dir ?? measuredDir.value ?? configuredDir.value) === 'rtl');
const locale = useConfigLocale(props);
const messages = useConfigMessages('sparkline', () => props.messages);
// `Array.from` also visits the holes of a sparse list, which `map` skips.
const measured = computed(() => Array.from(props.values, measuredValue));
const runs = computed(() => sparklineRuns(measured.value, props.valueDomain, rtl.value));
const summary = computed(() => {
    const format = props.formatValue ?? ((value) => value.toLocaleString(locale.value));
    return (messages.value?.summary ?? defaultSparklineSummary)(summarizeSparkline(props.label, measured.value, format));
});
if (process.env.NODE_ENV !== 'production') {
    watch(() => props.values.findIndex((value, i) => value != null && measured.value[i] === undefined), (position) => {
        if (position < 0)
            return;
        logGhostCode('GHOST257', {
            position: String(position),
            value: String(props.values[position]),
        });
    }, { immediate: true });
    watch(() => {
        const ends = props.valueDomain?.join(', ');
        return isValidDomain(props.valueDomain) ? undefined : ends;
    }, (domain) => {
        if (domain !== undefined)
            logGhostCode('GHOST258', { domain });
    }, { immediate: true });
}
const __VLS_defaults = {
    valueDomain: undefined,
    formatValue: undefined,
    locale: undefined,
    dir: undefined,
    messages: undefined,
};
void __VLS_defaults;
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
    __VLS_withDotValue(runs, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ref: "root",
        ...{ class: "ghost-sparkline" },
        'data-part': "root",
        'data-ghost-sparkline': true,
        role: "img",
        'aria-label': (__VLS_unwrap(summary, {})),
        'data-empty': (runs.value.length === 0 ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-sparkline']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        'data-part': "drawing",
        'aria-hidden': "true",
        focusable: "false",
        width: (__VLS_unwrap(SPARKLINE_WIDTH, {})),
        height: (__VLS_unwrap(SPARKLINE_HEIGHT, {})),
        viewBox: (`0 0 ${__VLS_unwrap(SPARKLINE_WIDTH, {})} ${__VLS_unwrap(SPARKLINE_HEIGHT, {})}`),
        preserveAspectRatio: "none",
        overflow: "visible",
        fill: "none",
        stroke: "currentColor",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
    });
    const __VLS_0 = __VLS_tryAsConstant((runs.value));
    for (const [run, index] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            key: (index),
            'data-part': (run.part),
            d: (run.d),
            'stroke-width': (run.part === 'line' ? 2 : 4),
            'vector-effect': "non-scaling-stroke",
        });
        // @ts-ignore
        [summary, runs, runs, SPARKLINE_WIDTH, SPARKLINE_WIDTH, SPARKLINE_HEIGHT, SPARKLINE_HEIGHT,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
