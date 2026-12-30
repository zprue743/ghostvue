import { GhostDiff } from '@ghostvue/themes';
const before = `export function total(items) {
  let sum = 0
  for (const item of items) {
    sum += item.price
  }
  return sum
}
`;
const after = `export function total(items, currency = 'USD') {
  let sum = 0
  for (const item of items) {
    sum += item.price * item.quantity
  }
  return format(sum, currency)
}
`;
const PATTERN = /(?<keyword>\b(?:const|export|for|function|let|of|return)\b)|(?<string>'[^']*')/g;
function tokenize(code) {
    return code.split('\n').map((line) => {
        const tokens = [];
        let start = 0;
        for (const match of line.matchAll(PATTERN)) {
            tokens.push({ kind: 'plain', text: line.slice(start, match.index) });
            const kind = match.groups?.['keyword'] ? 'keyword' : 'string';
            tokens.push({ kind, text: match[0] });
            start = match.index + match[0].length;
        }
        tokens.push({ kind: 'plain', text: line.slice(start) });
        return tokens;
    });
}
const beforeTokens = tokenize(before);
const afterTokens = tokenize(after);
function tokensOf(line) {
    const tokens = line.afterLine === null
        ? beforeTokens[(line.beforeLine ?? 0) - 1]
        : afterTokens[line.afterLine - 1];
    return tokens ?? [{ kind: 'plain', text: line.text }];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "total.js",
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "total.js",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { line: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ line }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        const __VLS_7 = __VLS_tryAsConstant((tokensOf(line)));
        for (const [token, index] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (index),
                ...{ class: (`token-${token.kind}`) },
            });
            (token.text);
            // @ts-ignore
            [before, after,];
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
