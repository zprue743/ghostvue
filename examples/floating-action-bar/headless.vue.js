import { shallowRef } from 'vue';
import { GhostButton, GhostFloatingActionBar } from '@ghostvue/vue';
const plants = ['Basil', 'Fern', 'Ivy', 'Mint', 'Rosemary', 'Sage', 'Thyme'];
const selected = shallowRef(['Fern']);
const watered = shallowRef('');
function water() {
    watered.value = `Watered: ${selected.value.join(', ')}`;
    selected.value = [];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(selected, {});
    __VLS_withDotValue(watered, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['plants__bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "plants" },
        role: "region",
        'aria-label': "Plant care",
    });
    /** @type {__VLS_StyleScopedClasses['plants']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        ...{ class: "plants__list" },
    });
    /** @type {__VLS_StyleScopedClasses['plants__list']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(plants, {})));
    for (const [plant] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (plant),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "checkbox",
            value: (plant),
        });
        (selected.value);
        (plant);
        // @ts-ignore
        [plants, selected,];
    }
    let __VLS_1;
    /** @ts-ignore @type { | typeof GhostFloatingActionBar | typeof GhostFloatingActionBar} */
    GhostFloatingActionBar;
    // @ts-ignore
    const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
        // @ts-ignore
        ...{ class: "plants__bar" }, open: (selected.value.length > 0), label: "Plant actions",
    }));
    const __VLS_3 = __VLS_2({
        ...{ class: "plants__bar" },
        open: (selected.value.length > 0),
        label: "Plant actions",
    }, ...__VLS_functionalComponentArgsRest(__VLS_2));
    /** @type {__VLS_StyleScopedClasses['plants__bar']} */ ;
    var __VLS_4;
    const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
    {
        const { summary: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
        (selected.value.length);
        // @ts-ignore
        [selected, selected,];
    }
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} },
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (water),
    };
    void __VLS_14;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    // @ts-ignore
    [];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} },
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (...[$event]) => {
            void $event;
            return (selected.value = []);
            // @ts-ignore
            [selected,];
        },
    };
    void __VLS_22;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    if (watered.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (watered.value);
    }
    // @ts-ignore
    [watered, watered,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
