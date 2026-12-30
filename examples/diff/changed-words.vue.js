import { GhostDiff, GhostDiffWords } from '@ghostvue/themes';
/*
 * An edited message where only a few words of each line changed. The word marks
 * are an import of their own, so a page that does not use them does not load
 * them.
 */
const before = `Hi Maya,

Your invoice INV-1048 is due on March 14. We will charge the card ending in 4242.
Reply to this email if you have questions.
`;
const after = `Hi Maya,

Your invoice INV-1048 is due on March 21. We will charge the card ending in 1881.
Reply to this email if you have a question about your invoice.
`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "invoice-reminder.txt", contextLines: (Infinity), wrap: true,
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "invoice-reminder.txt",
        contextLines: (Infinity),
        wrap: true,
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
        [before, after,];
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
