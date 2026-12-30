import { computed, useAttrs, watch } from 'vue';
import { logGhostCode } from './dev-codes';
import { normalizeSwatchColor, } from './ghost-color-swatch';
const { defineProps, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
const props = defineProps();
const attrs = useAttrs();
const fill = computed(() => normalizeSwatchColor(props.color));
const fillStyle = computed(() => fill.value === null
    ? undefined
    : { '--ghost-color-swatch-color': fill.value });
const filled = (value) => typeof value === 'string' && value.trim() ? value : undefined;
// Named swatches are images and unnamed ones are hidden, never both or neither.
// Read in the template, because attrs are not a reactive dependency of computed.
function naming() {
    const label = filled(attrs['aria-label']);
    const labelledby = filled(attrs['aria-labelledby']);
    const named = label !== undefined || labelledby !== undefined;
    return {
        role: named ? 'img' : undefined,
        'aria-label': label,
        'aria-labelledby': labelledby,
        'aria-hidden': named ? undefined : 'true',
    };
}
if (process.env.NODE_ENV !== 'production') {
    watch(() => props.color, (color) => {
        if (fill.value === null)
            logGhostCode('GHOST191', { color: JSON.stringify(color) });
    }, { immediate: true });
}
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...({ ...__VLS_ctx.$attrs, ...naming() }),
        ...{ class: "ghost-color-swatch" },
        'data-part': "root",
        ...{ style: (__VLS_unwrap(fillStyle, {})) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-color-swatch']} */ ;
    // @ts-ignore
    [$attrs, fillStyle,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
