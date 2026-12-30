import { GhostCodeBlock, GhostCodeLines } from '@ghostvue/themes';
const k = (content) => ({ kind: 'keyword', content });
const s = (content) => ({ kind: 'string', content });
const f = (content) => ({ kind: 'function', content });
const c = (content) => ({ kind: 'comment', content });
const p = (content) => ({ kind: 'plain', content });
const startLine = 40;
const highlightedLines = [47, 48, 49];
const tokens = [
    [k('export async function'), p(' '), f('fetchWithRetry'), p('(')],
    [p('  url: string,')],
    [p('  { attempts = 4, baseDelayMs = 250, maxDelayMs = 4_000 } = {},')],
    [p('): Promise<Response> {')],
    [p('  '), k('for'), p(' ('), k('let'), p(' attempt = 1; ; attempt++) {')],
    [
        p('    '),
        k('const'),
        p(' response = '),
        k('await'),
        p(' '),
        f('fetch'),
        p('(url)'),
    ],
    [
        p('    '),
        k('if'),
        p(' (response.ok || attempt === attempts) '),
        k('return'),
        p(' response'),
    ],
    [
        p('    '),
        c('// Double the wait after each failure, but never past maxDelayMs, so a long outage does not stall the queue.'),
    ],
    [
        p('    '),
        k('const'),
        p(' delay = Math.'),
        f('min'),
        p('(baseDelayMs * 2 ** (attempt - 1), maxDelayMs)'),
    ],
    [
        p('    '),
        k('await new'),
        p(' Promise(('),
        f('resolve'),
        p(') => '),
        f('setTimeout'),
        p('(resolve, delay))'),
    ],
    [p('  }')],
    [p('}')],
    [],
    [k('export const'), p(' DEFAULT_ENDPOINT = '), s("'/api/reports'")],
];
const lastLine = startLine + tokens.length - 1;
const code = `${tokens
    .map((line) => line.map((token) => token.content).join(''))
    .join('\n')}\n`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(tokens, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "line-quote" },
    });
    /** @type {__VLS_StyleScopedClasses['line-quote']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        code: (__VLS_unwrap(code, {})), title: (`retry.ts, lines ${String(__VLS_unwrap(startLine, {}))} to ${String(__VLS_unwrap(lastLine, {}))}`), language: "ts", foldLines: (11),
    }));
    const __VLS_2 = __VLS_1({
        code: (__VLS_unwrap(code, {})),
        title: (`retry.ts, lines ${String(__VLS_unwrap(startLine, {}))} to ${String(__VLS_unwrap(lastLine, {}))}`),
        language: "ts",
        foldLines: (11),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    let __VLS_6;
    /** @ts-ignore @type { | typeof GhostCodeLines | typeof GhostCodeLines} */
    GhostCodeLines;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        startLine: (__VLS_unwrap(startLine, {})), highlightedLines: (__VLS_unwrap(highlightedLines, {})),
    }));
    const __VLS_8 = __VLS_7({
        startLine: (__VLS_unwrap(startLine, {})),
        highlightedLines: (__VLS_unwrap(highlightedLines, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    var __VLS_9;
    const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
    {
        const { line: __VLS_12 } = __VLS_nonNull(__VLS_9.slots);
        const [{ line }] = __VLS_vSlot(__VLS_nonNull(__VLS_12));
        const __VLS_13 = __VLS_tryAsConstant((tokens.value[line.index]));
        for (const [token, position] of __VLS_vFor(__VLS_nonNull(__VLS_13))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (position),
                ...{ class: (`line-quote__token--${token.kind}`) },
            });
            (token.content);
            // @ts-ignore
            [code, startLine, startLine, lastLine, highlightedLines, tokens,];
        }
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    // @ts-ignore
    [];
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "line-quote__caption" },
    });
    /** @type {__VLS_StyleScopedClasses['line-quote__caption']} */ ;
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
