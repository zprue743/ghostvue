import { computed, ref } from 'vue';
import { GhostButton, GhostReasoning } from '@ghostvue/themes';
const replies = ref([
    {
        id: 'invoice',
        seconds: 4,
        open: false,
        steps: ['Opened invoice INV-2041', 'Checked the tax rate for Austria'],
        text: 'The invoice uses the correct rate of 20%.',
    },
    {
        id: 'refund',
        seconds: 9,
        open: false,
        steps: [
            'Looked up the refund policy',
            'Matched the order date with the 30-day window',
        ],
        text: 'The order can still be refunded until Friday.',
    },
]);
const allOpen = computed(() => replies.value.every((reply) => reply.open));
function toggleAll() {
    const open = !allOpen.value;
    for (const reply of replies.value)
        reply.open = open;
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(allOpen, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['reasoning-history__steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['reasoning-history__text']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reasoning-history" },
    });
    /** @type {__VLS_StyleScopedClasses['reasoning-history']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral",
    }));
    const __VLS_2 = __VLS_1({
        ...{ 'onClick': {} },
        size: "sm",
        variant: "outline",
        tone: "neutral",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    let __VLS_5;
    const __VLS_6 = {
        /** @type {typeof __VLS_5.click} */
        onClick: (toggleAll),
    };
    void __VLS_6;
    var __VLS_3;
    var __VLS_4;
    const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
    (allOpen.value ? 'Collapse all' : 'Expand all');
    // @ts-ignore
    [allOpen,];
    const __VLS_8 = __VLS_tryAsConstant((__VLS_unwrap(replies, {})));
    for (const [reply] of __VLS_vFor(__VLS_nonNull(__VLS_8))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
            key: (reply.id),
        });
        let __VLS_9;
        /** @ts-ignore @type { | typeof GhostReasoning | typeof GhostReasoning} */
        GhostReasoning;
        // @ts-ignore
        const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
            // @ts-ignore
            open: (reply.open),
        }));
        const __VLS_11 = __VLS_10({
            open: (reply.open),
        }, ...__VLS_functionalComponentArgsRest(__VLS_10));
        var __VLS_12;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_12.slots);
        {
            const { label: __VLS_15 } = __VLS_nonNull(__VLS_12.slots);
            (reply.seconds);
            // @ts-ignore
            [replies,];
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "reasoning-history__steps" },
        });
        /** @type {__VLS_StyleScopedClasses['reasoning-history__steps']} */ ;
        const __VLS_16 = __VLS_tryAsConstant((reply.steps));
        for (const [step] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (step),
            });
            (step);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "reasoning-history__text" },
        });
        /** @type {__VLS_StyleScopedClasses['reasoning-history__text']} */ ;
        (reply.text);
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
