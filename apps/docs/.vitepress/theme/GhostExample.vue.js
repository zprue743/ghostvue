import { computed, ref } from 'vue';
import { exampleLoader } from '../../../../examples/load';
import { exampleSetup } from '../../../../examples/setup';
import { defineDemoPreview } from './demo-preview-async';
import { demoPlaygroundFor, } from './demo-playgrounds';
import DemoPlaygroundPanel from './DemoPlaygroundPanel.vue';
import DemoPreview from './DemoPreview.vue';
import ExampleSandbox from './ExampleSandbox.vue';
import ExampleSetup from './ExampleSetup.vue';
const { defineProps, defineSlots, } = {};
const props = defineProps();
const slots = defineSlots();
const title = computed(() => props.meta?.title ?? props.id);
/** File name for the source strip: `button/icon-only` → `icon-only.vue`. */
const sourceLabel = computed(() => `${props.id.split('/').pop() ?? props.id}.vue`);
const loader = exampleLoader(props.id);
if (!loader) {
    // Fail the docs build when a page points at an id that has no file.
    throw new Error(`Unknown example "${props.id}". Add ${props.id}.vue under examples/ and register it.`);
}
const Preview = defineDemoPreview(loader);
/*
 * Opt-in typed props playground (see `demo-playgrounds.ts`). Overrides are
 * bound to the demo as declared props, never as fallthrough attributes, and
 * an empty object leaves the SFC on its own declared defaults. Changing or
 * resetting them re-renders the same demo instance; nothing remounts.
 */
const playground = demoPlaygroundFor(props.id);
const overrides = ref({});
/**
 * How to run the copied file with the current settings; an unregistered
 * example has no known layer.
 */
const setup = computed(() => props.meta
    ? exampleSetup(props.id, props.meta.layer, overrides.value)
    : undefined);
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
    __VLS_withDotValue(playground, {});
    __VLS_withDotValue(setup, {});
    const __VLS_0 = DemoPreview || DemoPreview;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        dataExampleId: (__VLS_ctx.id), title: (__VLS_unwrap(title, {})), layer: (__VLS_ctx.meta?.layer), description: (__VLS_ctx.meta?.description), sourceLabel: (__VLS_unwrap(sourceLabel, {})),
    }));
    const __VLS_2 = __VLS_1({
        dataExampleId: (__VLS_ctx.id),
        title: (__VLS_unwrap(title, {})),
        layer: (__VLS_ctx.meta?.layer),
        description: (__VLS_ctx.meta?.description),
        sourceLabel: (__VLS_unwrap(sourceLabel, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof Preview} */
    Preview;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        ...(__VLS_unwrap(overrides, {})),
    }));
    const __VLS_8 = __VLS_7({
        ...(__VLS_unwrap(overrides, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    if (playground.value) {
        {
            const { controls: __VLS_11 } = __VLS_nonNull(__VLS_3.slots);
            const __VLS_12 = DemoPlaygroundPanel;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
                // @ts-ignore
                modelValue: (__VLS_unwrap(overrides, {})), title: (__VLS_unwrap(title, {})), playground: (playground.value),
            }));
            const __VLS_14 = __VLS_13({
                modelValue: (__VLS_unwrap(overrides, {})),
                title: (__VLS_unwrap(title, {})),
                playground: (playground.value),
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            // @ts-ignore
            [id, title, title, meta, meta, sourceLabel, overrides, overrides, playground, playground,];
        }
    }
    if (slots.default && (setup.value || playground.value)) {
        {
            const { 'source-note': __VLS_17 } = __VLS_nonNull(__VLS_3.slots);
            const [{ readSource }] = __VLS_vSlot(__VLS_nonNull(__VLS_17));
            if (setup.value) {
                const __VLS_18 = ExampleSetup;
                // @ts-ignore
                const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                    // @ts-ignore
                    title: (__VLS_unwrap(title, {})), setup: (setup.value),
                }));
                const __VLS_20 = __VLS_19({
                    title: (__VLS_unwrap(title, {})),
                    setup: (setup.value),
                }, ...__VLS_functionalComponentArgsRest(__VLS_19));
            }
            if (__VLS_ctx.meta) {
                const __VLS_23 = ExampleSandbox;
                // @ts-ignore
                const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new __VLS_23({
                    // @ts-ignore
                    id: (__VLS_ctx.id), title: (__VLS_unwrap(title, {})), layer: (__VLS_ctx.meta.layer), settings: (__VLS_unwrap(overrides, {})), readSource: (readSource),
                }));
                const __VLS_25 = __VLS_24({
                    id: (__VLS_ctx.id),
                    title: (__VLS_unwrap(title, {})),
                    layer: (__VLS_ctx.meta.layer),
                    settings: (__VLS_unwrap(overrides, {})),
                    readSource: (readSource),
                }, ...__VLS_functionalComponentArgsRest(__VLS_24));
            }
            if (playground.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "ghost-example__source-note" },
                    'data-testid': "ghost-example-source-note",
                });
                /** @type {__VLS_StyleScopedClasses['ghost-example__source-note']} */ ;
            }
            // @ts-ignore
            [id, title, title, meta, meta, overrides, playground, playground, setup, setup, setup,];
        }
    }
    if (slots.default) {
        {
            const { source: __VLS_28 } = __VLS_nonNull(__VLS_3.slots);
            const __VLS_30 = __VLS_asFunctionalSlot(slots['default']);
            __VLS_30({});
            // @ts-ignore
            [];
        }
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
});
const __VLS_export = {};
export default {};
