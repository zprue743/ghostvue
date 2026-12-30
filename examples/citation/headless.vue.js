import { GhostCitation } from '@ghostvue/vue';
const sources = [
    {
        index: 1,
        href: 'https://example.org/tides',
        title: 'Tide tables for the north coast',
        description: 'High and low water for every harbor, updated each morning.',
    },
    { index: 2, href: 'https://weather.example.net/today' },
];
// The marker shows the site, so the site is part of the link's name too.
const messages = {
    label: ({ index, title, host }) => `Source ${String(index)} ${host ?? ''}${title ? `: ${title}` : ''}`,
};
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['citation-headless__marker']} */ ;
    /** @type {__VLS_StyleScopedClasses['citation-headless__marker']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "citation-headless" },
    });
    /** @type {__VLS_StyleScopedClasses['citation-headless']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(sources, {})));
    for (const [source] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof GhostCitation | typeof GhostCitation} */
        GhostCitation;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new __VLS_1({
            // @ts-ignore
            key: (source.index), ...{ class: "citation-headless__marker" }, messages: (__VLS_unwrap(messages, {})), ...(source),
        }));
        const __VLS_3 = __VLS_2({
            key: (source.index),
            ...{ class: "citation-headless__marker" },
            messages: (__VLS_unwrap(messages, {})),
            ...(source),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        /** @type {__VLS_StyleScopedClasses['citation-headless__marker']} */ ;
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        {
            const { default: __VLS_7 } = __VLS_nonNull(__VLS_4.slots);
            const [{ index, host }] = __VLS_vSlot(__VLS_nonNull(__VLS_7));
            (index);
            (host);
            // @ts-ignore
            [sources, messages,];
        }
        // @ts-ignore
        [];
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
