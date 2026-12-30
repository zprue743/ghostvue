import { computed, inject, onUnmounted, shallowRef, useAttrs, useSlots, useTemplateRef, watch, } from 'vue';
import { countFieldPart } from './field-part-count';
import { ghostFieldContextKey, resolveFieldHtmlElement, } from './ghost-field';
import { fieldPartSlotHasRenderableContent, useFieldPartOwner, useGhostFieldPartContent, } from './use-ghost-field-part-content';
const { defineProps, defineExpose, withDefaults, defineOptions, } = {};
defineOptions({
    inheritAttrs: false,
});
const __VLS_props = withDefaults(defineProps(), {
    as: 'p',
});
const context = inject(ghostFieldContextKey);
if (!context) {
    throw new Error('GhostFieldDescription must be used inside GhostField');
}
if (process.env.NODE_ENV !== 'production')
    countFieldPart(context, 'description');
const attrs = useAttrs();
const slots = useSlots();
const hostRef = useTemplateRef('host');
const element = computed(() => resolveFieldHtmlElement(hostRef.value));
const visible = shallowRef(false);
const descriptionId = computed(() => {
    const customId = attrs['id'];
    return typeof customId === 'string' && customId.length > 0
        ? customId
        : context.defaultDescriptionId.value;
});
const idOwner = useFieldPartOwner(context, 'description-id');
const contentOwner = useFieldPartOwner(context, 'description-content');
watch(descriptionId, (id) => {
    idOwner.claim();
    context.setDescriptionId(id === context.defaultDescriptionId.value ? null : id);
}, { immediate: true });
onUnmounted(() => {
    if (idOwner.isOwner())
        context.setDescriptionId(null);
});
const seedVisible = useGhostFieldPartContent(element, (next) => {
    visible.value = next;
    if (next)
        contentOwner.claim();
    if (!contentOwner.isOwner())
        return;
    context.setDescriptionRegistered(next);
});
// Called from the template, not a computed: the slot may only run during
// render, and the first call registers the description so that a control after
// it is described in server markup.
function buildDescriptionAttrs() {
    seedVisible(() => fieldPartSlotHasRenderableContent(slots['default']?.() ?? []));
    const rest = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key !== 'id' && key !== 'hidden') {
            rest[key] = value;
        }
    }
    return {
        ...rest,
        id: descriptionId.value,
        'data-part': 'description',
        hidden: visible.value ? undefined : true,
    };
}
let __VLS_exposed;
defineExpose({
    get element() {
        return visible.value ? element.value : null;
    },
    focus(options) {
        element.value?.focus(options);
    },
    blur() {
        element.value?.blur();
    },
});
const __VLS_defaults = {
    as: 'p',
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
        ref: "host", ...(buildDescriptionAttrs()),
    }));
    const __VLS_2 = __VLS_1({
        ref: "host",
        ...(buildDescriptionAttrs()),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    var __VLS_6 = {};
    // @ts-ignore
    [as,];
    var __VLS_7 = __VLS_6;
    // @ts-ignore
    [];
    return {
        __VLS_Slots: {},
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
