import { provideGhostConfig, } from './ghost-config-provider';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
const { defineProps, defineSlots, withDefaults, defineOptions, } = {};
defineOptions({ inheritAttrs: false });
if (process.env.NODE_ENV !== 'production') {
    warnRenderlessRootAttrs('GhostConfigProvider', 'an element inside it');
}
const props = withDefaults(defineProps(), {
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    messages: undefined,
    resolveLink: undefined,
});
const __VLS_slots = defineSlots();
void __VLS_slots;
provideGhostConfig(props);
const __VLS_defaults = {
    locale: undefined,
    dir: undefined,
    portalTo: undefined,
    messages: undefined,
    resolveLink: undefined,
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
    const __VLS_1 = __VLS_asFunctionalSlot(__VLS_slots['default']);
    __VLS_1({});
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
