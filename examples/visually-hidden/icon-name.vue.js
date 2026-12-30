import { nextTick, ref, useTemplateRef } from 'vue';
import { GhostVisuallyHidden } from '@ghostvue/vue';
const report = ref({ name: 'Q3 revenue' });
const result = useTemplateRef('result');
async function remove(name) {
    if (report.value?.name !== name)
        return;
    report.value = null;
    // The pressed button is gone, so focus moves to the text in its place.
    await nextTick();
    result.value?.focus();
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(report, {});
    if (report.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(report.value))
                        throw 0;
                    return (remove(report.value.name));
                    // @ts-ignore
                    [report, report,];
                } },
            type: "button",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            'aria-hidden': "true",
            viewBox: "0 0 16 16",
            width: "16",
            height: "16",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M4 5h8l-1 9H5L4 5zm2-2h4l.5 2h-5z",
            fill: "none",
            stroke: "currentColor",
            'stroke-width': "1.25",
        });
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostVisuallyHidden | typeof GhostVisuallyHidden} */
        GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        }));
        const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        (report.value.name);
        // @ts-ignore
        [report,];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ref: "result",
            tabindex: "-1",
        });
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
