import { GhostCodeBlock } from '@ghostvue/themes';
/*
 * The block shows `$` prompts so readers can tell commands from output, but
 * Copy writes `copyText`, which leaves them out. The prompts are also
 * `user-select: none`, so a manual selection skips them too. The copy slot
 * adds an icon in front of the constant "Copy" text; the button keeps its
 * accessible name, "Copy Terminal".
 */
const commands = ['pnpm add @ghostvue/vue @ghostvue/themes', 'pnpm dev'];
const code = commands.map((command) => `$ ${command}`).join('\n');
const copyText = commands.join('\n');
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(commands, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "shell-sample" },
    });
    /** @type {__VLS_StyleScopedClasses['shell-sample']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostCodeBlock | typeof GhostCodeBlock} */
    GhostCodeBlock;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        code: (__VLS_unwrap(code, {})), copyText: (__VLS_unwrap(copyText, {})), title: "Terminal", language: "sh",
    }));
    const __VLS_2 = __VLS_1({
        code: (__VLS_unwrap(code, {})),
        copyText: (__VLS_unwrap(copyText, {})),
        title: "Terminal",
        language: "sh",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    const __VLS_6 = __VLS_tryAsConstant((commands.value));
    for (const [command, index] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
            key: (command),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "shell-sample__prompt" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['shell-sample__prompt']} */ ;
        (command);
        (index < commands.value.length - 1 ? '\n' : '');
        // @ts-ignore
        [code, copyText, commands, commands,];
    }
    {
        const { copy: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "shell-sample__icon" },
            viewBox: "0 0 16 16",
            'aria-hidden': "true",
            focusable: "false",
        });
        /** @type {__VLS_StyleScopedClasses['shell-sample__icon']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
            x: "5",
            y: "5",
            width: "8",
            height: "9",
            rx: "1.5",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M3 10.5V3.5A1.5 1.5 0 0 1 4.5 2h6",
        });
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
