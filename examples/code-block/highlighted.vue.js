import { GhostCodeBlock } from '@ghostvue/themes';
const k = (text) => ({ kind: 'keyword', text });
const s = (text) => ({ kind: 'string', text });
const f = (text) => ({ kind: 'function', text });
const c = (text) => ({ kind: 'comment', text });
const p = (text) => ({ kind: 'plain', text });
const lines = [
    [k('import'), p(' { computed, ref } '), k('from'), p(' '), s("'vue'")],
    [],
    [c('// Totals stay in cents so rounding happens once, at display time.')],
    [
        k('export function'),
        p(' '),
        f('useCart'),
        p('(currency = '),
        s("'USD'"),
        p(', locale = '),
        s("'en-US'"),
        p(', taxRate = 0.0825, freeShippingThreshold = 5_000) {'),
    ],
    [p('  '), k('const'), p(' items = '), f('ref'), p('<CartItem[]>([])')],
    [p('  '), k('const'), p(' subtotal = '), f('computed'), p('(() =>')],
    [
        p('    items.value.'),
        f('reduce'),
        p('((sum, item) => sum + item.cents * item.quantity, 0),'),
    ],
    [p('  )')],
    [
        p('  '),
        k('const'),
        p(' format = '),
        k('new'),
        p(' Intl.'),
        f('NumberFormat'),
        p('(locale, { style: '),
        s("'currency'"),
        p(', currency })'),
    ],
    [
        p('  '),
        k('const'),
        p(' total = '),
        f('computed'),
        p('(() => format.'),
        f('format'),
        p('((subtotal.value * (1 + taxRate)) / 100))'),
    ],
    [],
    [p('  '), k('return'), p(' { items, subtotal, total }')],
    [p('}')],
];
const code = `${lines
    .map((line) => line.map((token) => token.text).join(''))
    .join('\n')}\n`;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(lines, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "cart-sample" },
    });
    /** @type {__VLS_StyleScopedClasses['cart-sample']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        code: (__VLS_unwrap(code, {})), title: "useCart.ts", language: "ts", foldLines: (8),
    }));
    const __VLS_2 = __VLS_1({
        code: (__VLS_unwrap(code, {})),
        title: "useCart.ts",
        language: "ts",
        foldLines: (8),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((lines.value));
    for (const [line, index] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (index),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "cart-sample__line" },
        });
        /** @type {__VLS_StyleScopedClasses['cart-sample__line']} */ ;
        const __VLS_7 = __VLS_tryAsConstant((line));
        for (const [token, position] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (position),
                ...{ class: (`cart-sample__token--${token.kind}`) },
            });
            (token.text);
            // @ts-ignore
            [code, lines,];
        }
        (index < lines.value.length - 1 ? '\n' : '');
        // @ts-ignore
        [lines,];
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
