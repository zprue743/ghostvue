import { computed, provide, useTemplateRef } from 'vue';
import { ghostMenubarContextKey, resolveMenubarHtmlElement, } from './ghost-menubar';
import { useGhostMenubar } from './use-ghost-menubar';
const { defineProps, defineExpose, withDefaults, } = {};
const props = withDefaults(defineProps(), {
    as: 'div',
    dir: undefined,
});
const hostRef = useTemplateRef({});
const element = computed(() => resolveMenubarHtmlElement(hostRef.value));
const menubarContext = useGhostMenubar(element);
provide(ghostMenubarContextKey, menubarContext);
let __VLS_exposed;
defineExpose({
    get element() {
        return resolveMenubarHtmlElement(hostRef.value);
    },
});
const __VLS_defaults = {
    as: 'div',
    dir: undefined,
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
    const __VLS_0 = (__VLS_ctx.as);
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ref: "host", ...{ class: "ghost-menubar" }, role: "menubar", dir: (props.dir), dataPart: "root", dataGhostMenubar: true,
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...{ class: "ghost-menubar" },
        role: "menubar",
        dir: (props.dir),
        dataPart: "root",
        dataGhostMenubar: true,
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_5;
    /** @type {__VLS_StyleScopedClasses['ghost-menubar']} */ ;
    var __VLS_3;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_8 = {};
    // @ts-ignore
    [as,];
    var __VLS_6 = __VLS_5, __VLS_9 = __VLS_8;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
        __VLS_TemplateRefs: {},
    };
};
void [__VLS_template, {}];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
