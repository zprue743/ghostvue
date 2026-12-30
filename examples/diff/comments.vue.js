import { computed, nextTick, reactive, ref, useId } from 'vue';
import { GhostButton, GhostDiff, GhostTextarea, } from '@ghostvue/themes';
/*
 * Comments below the lines they are about. The app owns the threads; the
 * `belowLine` slot gives them a place.
 *
 * A thread keeps the side and the number of its line. A replaced line can then
 * have one thread on the old and one on the new text, and showing more lines
 * moves neither.
 */
const before = `export const limits = {
  requestsPerMinute: 600,
  burst: 50,
  timeoutMs: 30_000,
}

export function retryAfter(attempt: number): number {
  return attempt * 1000
}
`;
const after = `export const limits = {
  requestsPerMinute: 1200,
  burst: 50,
  timeoutMs: 30_000,
}

export function retryAfter(attempt: number): number {
  return Math.min(2 ** attempt * 250, 30_000)
}
`;
const threads = reactive(new Map([
    [
        'before:2',
        [{ author: 'Priya Natarajan', text: 'Was 600 ever reached?' }],
    ],
    [
        'after:2',
        [
            { author: 'Tom Whitfield', text: 'Can the database take 1200?' },
            { author: 'Priya Natarajan', text: 'Yes, load tested on staging.' },
        ],
    ],
]));
function keyOf(line) {
    return line.afterLine === null
        ? `before:${String(line.beforeLine)}`
        : `after:${String(line.afterLine)}`;
}
function nameOf(line) {
    return line.afterLine === null
        ? `old line ${String(line.beforeLine)}`
        : `new line ${String(line.afterLine)}`;
}
// A thread can be on a line that is far from any change, so every line shows
// while there are threads.
const contextLines = computed(() => (threads.size > 0 ? Infinity : 3));
const writingAt = ref();
const draft = ref('');
const id = useId();
const buttonId = (key) => `${id}-comment-${key}`;
async function write(key) {
    writingAt.value = key;
    draft.value = '';
    await nextTick();
    document.getElementById(`${id}-text`)?.focus();
}
/** Closes the form. Its button comes back, and takes the focus. */
async function close(key) {
    writingAt.value = undefined;
    await nextTick();
    document.getElementById(buttonId(key))?.focus();
}
function submit(key) {
    const text = draft.value.trim();
    if (!text)
        return;
    threads.set(key, [...(threads.get(key) ?? []), { author: 'You', text }]);
    void close(key);
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(threads, {});
    __VLS_withDotValue(writingAt, {});
    void {};
    /** @type {__VLS_StyleScopedClasses['diff-comments__thread']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
    GhostDiff;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "src/limits.ts", contextLines: (__VLS_unwrap(contextLines, {})),
    }));
    const __VLS_2 = __VLS_1({
        before: (__VLS_unwrap(before, {})),
        after: (__VLS_unwrap(after, {})),
        title: "src/limits.ts",
        contextLines: (__VLS_unwrap(contextLines, {})),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    {
        const { belowLine: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
        const [{ line, hunk }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
        if (hunk || threads.value.has(keyOf(line))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "diff-comments" },
            });
            /** @type {__VLS_StyleScopedClasses['diff-comments']} */ ;
            if (threads.value.has(keyOf(line))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                    ...{ class: "diff-comments__thread" },
                    'aria-label': (`Comments on ${nameOf(line)}`),
                });
                /** @type {__VLS_StyleScopedClasses['diff-comments__thread']} */ ;
                const __VLS_7 = __VLS_tryAsConstant((threads.value.get(keyOf(line))));
                for (const [comment, index] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                        key: (index),
                    });
                    __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                    (comment.author);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                    (comment.text);
                    // @ts-ignore
                    [before, after, contextLines, threads, threads, threads,];
                }
            }
            if (hunk) {
                if (writingAt.value === keyOf(line)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
                        ...{ onSubmit: (...[$event]) => {
                                void $event;
                                if (!(hunk || threads.value.has(keyOf(line))))
                                    throw 0;
                                if (!(hunk))
                                    throw 0;
                                if (!(writingAt.value === keyOf(line)))
                                    throw 0;
                                return (submit(keyOf(line)));
                                // @ts-ignore
                                [writingAt,];
                            } },
                        ...{ onKeydown: (...[$event]) => {
                                void $event;
                                if (!(hunk || threads.value.has(keyOf(line))))
                                    throw 0;
                                if (!(hunk))
                                    throw 0;
                                if (!(writingAt.value === keyOf(line)))
                                    throw 0;
                                return (close(keyOf(line)));
                                // @ts-ignore
                                [];
                            } },
                        ...{ class: "diff-comments__form" },
                    });
                    /** @type {__VLS_StyleScopedClasses['diff-comments__form']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                        for: (`${__VLS_unwrap(id, {})}-text`),
                    });
                    (nameOf(line));
                    let __VLS_8;
                    /** @ts-ignore @type { | typeof GhostTextarea} */
                    GhostTextarea;
                    // @ts-ignore
                    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                        // @ts-ignore
                        id: (`${__VLS_unwrap(id, {})}-text`), modelValue: (__VLS_unwrap(draft, {})), rows: (2),
                    }));
                    const __VLS_10 = __VLS_9({
                        id: (`${__VLS_unwrap(id, {})}-text`),
                        modelValue: (__VLS_unwrap(draft, {})),
                        rows: (2),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ...{ class: "diff-comments__actions" },
                    });
                    /** @type {__VLS_StyleScopedClasses['diff-comments__actions']} */ ;
                    let __VLS_13;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new __VLS_13({
                        // @ts-ignore
                        size: "sm", type: "submit",
                    }));
                    const __VLS_15 = __VLS_14({
                        size: "sm",
                        type: "submit",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_14));
                    var __VLS_16;
                    const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
                    // @ts-ignore
                    [id, id, draft,];
                    let __VLS_19;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                        // @ts-ignore
                        ...{ 'onClick': {} }, size: "sm", variant: "ghost",
                    }));
                    const __VLS_21 = __VLS_20({
                        ...{ 'onClick': {} },
                        size: "sm",
                        variant: "ghost",
                    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
                    let __VLS_24;
                    const __VLS_25 = {
                        /** @type {typeof __VLS_24.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(hunk || threads.value.has(keyOf(line))))
                                throw 0;
                            if (!(hunk))
                                throw 0;
                            if (!(writingAt.value === keyOf(line)))
                                throw 0;
                            return (close(keyOf(line)));
                            // @ts-ignore
                            [];
                        },
                    };
                    void __VLS_25;
                    var __VLS_22;
                    var __VLS_23;
                    const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
                    // @ts-ignore
                    [];
                }
                else {
                    let __VLS_27;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new __VLS_27({
                        // @ts-ignore
                        ...{ 'onClick': {} }, id: (__VLS_unwrap(buttonId, {})(keyOf(line))), size: "sm", variant: "outline", 'aria-label': (`Comment on ${nameOf(line)}`),
                    }));
                    const __VLS_29 = __VLS_28({
                        ...{ 'onClick': {} },
                        id: (__VLS_unwrap(buttonId, {})(keyOf(line))),
                        size: "sm",
                        variant: "outline",
                        'aria-label': (`Comment on ${nameOf(line)}`),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_28));
                    let __VLS_32;
                    const __VLS_33 = {
                        /** @type {typeof __VLS_32.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(hunk || threads.value.has(keyOf(line))))
                                throw 0;
                            if (!(hunk))
                                throw 0;
                            if (!!(writingAt.value === keyOf(line)))
                                throw 0;
                            return (write(keyOf(line)));
                            // @ts-ignore
                            [buttonId,];
                        },
                    };
                    void __VLS_33;
                    var __VLS_30;
                    var __VLS_31;
                    const { default: __VLS_34 } = __VLS_nonNull(__VLS_30.slots);
                    // @ts-ignore
                    [];
                }
            }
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
