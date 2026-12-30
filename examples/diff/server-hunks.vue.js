import { GhostDiff, GhostDiffWords, } from '@ghostvue/themes';
/*
 * Two changed parts of a price list with 48,210 lines. The server compared the
 * two versions and sent only these lines, each part with the number of its first
 * line in the old and in the new file. The markers follow from the numbers.
 */
const change = {
    newLineCount: 48_211,
    hunks: [
        {
            beforeStart: 1204,
            afterStart: 1204,
            lines: [
                { change: 'unchanged', text: 'SKU-1203,Desk lamp,49.00,in stock' },
                { change: 'removed', text: 'SKU-1204,Floor lamp,129.00,in stock' },
                { change: 'added', text: 'SKU-1204,Floor lamp,119.00,in stock' },
                { change: 'unchanged', text: 'SKU-1205,Wall lamp,79.00,sold out' },
            ],
        },
        {
            beforeStart: 30_517,
            afterStart: 30_517,
            lines: [
                { change: 'unchanged', text: 'SKU-7310,Oak shelf,210.00,in stock' },
                { change: 'added', text: 'SKU-7311,Ash shelf,190.00,in stock' },
                { change: 'unchanged', text: 'SKU-7312,Pine shelf,140.00,in stock' },
            ],
        },
    ],
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(change, {});
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        hunks: (change.value.hunks), afterLineCount: (change.value.newLineCount), title: "prices.csv",
    }));
    const __VLS_2 = __VLS_1({
        hunks: (change.value.hunks),
        afterLineCount: (change.value.newLineCount),
        title: "prices.csv",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { line: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ line }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        let __VLS_7;
        /** @ts-ignore @type { | typeof GhostDiffWords} */
        GhostDiffWords;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new __VLS_7({
            // @ts-ignore
            line: (line),
        }));
        const __VLS_9 = __VLS_8({
            line: (line),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        // @ts-ignore
        [change, change,];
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
