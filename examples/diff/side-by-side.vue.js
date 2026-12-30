import { nextTick, ref, useId } from 'vue';
import { GhostButton, GhostDiff, GhostDiffSideBySide, GhostDiffWords, } from '@ghostvue/themes';
/*
 * Both components take the same props and slots, so one button in the header
 * changes the view. An app also remembers the choice.
 *
 * Two sides from 560 pixels instead of 720, because these lines are short.
 */
const before = `# Returns

You can return any item within 14 days of delivery.
Items must be unused and in their original packaging.
We refund the purchase price to your original payment method.
Shipping costs are not refunded.

To start a return, write to our support team.
Sale items cannot be returned.
`;
const after = `# Returns

You can return any item within 30 days of delivery.
Items must be unused.
We refund the purchase price to your original payment method.

To start a return, open the order in your account.
Choose the items, then print the label we send you.
Sale items cannot be returned.
`;
const sideBySide = ref(true);
const reviewed = ref([]);
const switchId = useId();
/** The other component renders a new header, so its button takes the focus. */
async function switchView() {
    sideBySide.value = !sideBySide.value;
    await nextTick();
    document.getElementById(switchId)?.focus();
}
function toggle(change) {
    reviewed.value = reviewed.value.includes(change)
        ? reviewed.value.filter((index) => index !== change)
        : [...reviewed.value, change];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(sideBySide, {});
    __VLS_withDotValue(reviewed, {});
    const __VLS_0 = (sideBySide.value ? __VLS_unwrap(GhostDiffSideBySide, {}) : __VLS_unwrap(GhostDiff, {}));
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "returns.md", ...(sideBySide.value ? { minWidth: 560 } : { wrap: true }),
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "returns.md",
        ...(sideBySide.value ? { minWidth: 560 } : { wrap: true }),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { actions: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            ...{ 'onClick': {} }, id: (__VLS_unwrap(switchId, {})), size: "sm", variant: "outline", 'aria-pressed': (sideBySide.value),
        }));
        const __VLS_9 = __VLS_8({
            ...{ 'onClick': {} },
            id: (__VLS_unwrap(switchId, {})),
            size: "sm",
            variant: "outline",
            'aria-pressed': (sideBySide.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        let __VLS_12;
        const __VLS_13 = {
            /** @type {typeof __VLS_12.click} */
            onClick: (switchView),
        };
        void __VLS_13;
        var __VLS_10;
        var __VLS_11;
        const { default: __VLS_14 } = __VLS_nonNull(__VLS_10.slots);
        // @ts-ignore
        [sideBySide, sideBySide, sideBySide, GhostDiffSideBySide, GhostDiff, before, after, switchId,];
        // @ts-ignore
        [];
    }
    {
        const { line: __VLS_15 } = __VLS_nonNull(__VLS_3.slots);
        const [{ line }] = __VLS_vSlot(__VLS_nonNull(__VLS_15));
        let __VLS_16;
        /** @ts-ignore @type { | typeof GhostDiffWords} */
        GhostDiffWords;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
            // @ts-ignore
            line: (line),
        }));
        const __VLS_18 = __VLS_17({
            line: (line),
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        // @ts-ignore
        [];
    }
    {
        const { belowLine: __VLS_21 } = __VLS_nonNull(__VLS_3.slots);
        const [{ hunk }] = __VLS_vSlot(__VLS_nonNull(__VLS_21));
        if (hunk) {
            let __VLS_22;
            /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
            GhostButton;
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new __VLS_22({
                // @ts-ignore
                ...{ 'onClick': {} }, size: "sm", variant: "outline", 'aria-pressed': (reviewed.value.includes(hunk.index)), 'aria-label': (`Reviewed change ${hunk.index + 1}`),
            }));
            const __VLS_24 = __VLS_23({
                ...{ 'onClick': {} },
                size: "sm",
                variant: "outline",
                'aria-pressed': (reviewed.value.includes(hunk.index)),
                'aria-label': (`Reviewed change ${hunk.index + 1}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_23));
            let __VLS_27;
            const __VLS_28 = {
                /** @type {typeof __VLS_27.click} */
                onClick: (...[$event]) => {
                    void $event;
                    if (!(hunk))
                        throw 0;
                    return (toggle(hunk.index));
                    // @ts-ignore
                    [reviewed,];
                },
            };
            void __VLS_28;
            var __VLS_25;
            var __VLS_26;
            const { default: __VLS_29 } = __VLS_nonNull(__VLS_25.slots);
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
