import { computed } from 'vue';
import { GhostButton, GhostInlineAlert } from '@ghostvue/themes';
import { data as version } from './studio-version.data';
const { defineProps, } = {};
const props = defineProps();
const { opened, linkProblem } = props.studio;
/** Names of unknown settings come from outside, and can be long or many. */
const NAMES = 8;
const NAME_LENGTH = 40;
const leftOut = computed(() => {
    const names = opened.value?.leftOut ?? [];
    const shown = names
        .slice(0, NAMES)
        .map((name) => name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH)}…` : name);
    const more = names.length - shown.length;
    return [...shown, ...(more > 0 ? [`${String(more)} more`] : [])].join(', ');
});
const otherVersion = computed(() => {
    const made = opened.value?.version;
    return made === version.label ? undefined : made;
});
const visible = computed(() => linkProblem.value !== '' ||
    (opened.value !== undefined &&
        (opened.value.fromLink ||
            leftOut.value !== '' ||
            otherVersion.value !== undefined)));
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
    __VLS_withDotValue(visible, {});
    __VLS_withDotValue(linkProblem, {});
    __VLS_withDotValue(leftOut, {});
    __VLS_withDotValue(opened, {});
    __VLS_withDotValue(otherVersion, {});
    __VLS_withDotValue(version, {});
    if (visible.value) {
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostInlineAlert | typeof GhostInlineAlert} */
        GhostInlineAlert;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            tone: (linkProblem.value ? 'danger' : leftOut.value ? 'warning' : 'neutral'), headingLevel: (2),
        }));
        const __VLS_2 = __VLS_1({
            tone: (linkProblem.value ? 'danger' : leftOut.value ? 'warning' : 'neutral'),
            headingLevel: (2),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        {
            const { title: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
            (linkProblem.value ? 'The link did not open' : `${opened.value?.settings.name} is open`);
            // @ts-ignore
            [visible, linkProblem, linkProblem, leftOut, opened,];
        }
        {
            const { message: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
            if (linkProblem.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                (linkProblem.value);
            }
            else {
                if (opened.value?.fromLink) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                }
                if (leftOut.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                    (leftOut.value);
                }
                if (otherVersion.value) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                    (otherVersion.value);
                    (version.value.label);
                }
            }
            // @ts-ignore
            [linkProblem, linkProblem, leftOut, leftOut, opened, otherVersion, otherVersion, version,];
        }
        {
            const { actions: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
            let __VLS_9;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                // @ts-ignore
                ...{ 'onClick': {} }, variant: "outline", tone: "neutral", size: "sm",
            }));
            const __VLS_11 = __VLS_10({
                ...{ 'onClick': {} },
                variant: "outline",
                tone: "neutral",
                size: "sm",
            }, ...__VLS_functionalComponentArgsRest(__VLS_10));
            let __VLS_14;
            const __VLS_15 = {
                /** @type {typeof __VLS_14.click} */
                onClick: (__VLS_ctx.studio.dismissOpened),
            };
            void __VLS_15;
            var __VLS_12;
            var __VLS_13;
            const { default: __VLS_16 } = __VLS_nonNull(__VLS_12.slots);
            // @ts-ignore
            [studio,];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
