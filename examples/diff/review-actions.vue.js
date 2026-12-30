import { computed, ref, shallowReactive, useTemplateRef, watch } from 'vue';
import { GhostButton, GhostCheckbox, GhostDiff, } from '@ghostvue/themes';
/** Lines with their line endings. A lone `\r` ends a line, as in the diff. */
function linesOf(text) {
    return text.match(/[^\r\n]*(?:\r\n|\n|\r)|[^\r\n]+$/g) ?? [];
}
/**
 * The text after a review. Pass one decision for every hunk of the diff.
 *
 * Unchanged lines come from `before` with its line endings, or from `after`
 * with `useNewLineEndings`. Accepted lines come from `after`, rejected ones
 * from `before`. Accepting nothing gives `before`; accepting everything with
 * the new line endings gives `after`.
 */
export function applyReview(before, after, decisions, useNewLineEndings = false) {
    const old = linesOf(before);
    const next = linesOf(after);
    const result = [];
    let x = 0;
    let y = 0;
    const keepUnchanged = (end) => {
        const count = end - x;
        result.push(...(useNewLineEndings ? next.slice(y, y + count) : old.slice(x, end)));
        x += count;
        y += count;
    };
    for (const { hunk, accepted } of [...decisions].sort((a, b) => a.hunk.index - b.hunk.index)) {
        keepUnchanged(hunk.beforeStart - 1);
        result.push(...(accepted
            ? next.slice(y, y + hunk.afterCount)
            : old.slice(x, x + hunk.beforeCount)));
        x += hunk.beforeCount;
        y += hunk.afterCount;
    }
    keepUnchanged(old.length);
    // The last line of a text can lack a line ending. When a line follows it
    // now, it needs one, or the two would become one line.
    const ending = /\r\n|\n|\r/.exec(before + after)?.[0] ?? '\n';
    return result
        .map((line, index) => index < result.length - 1 && !/[\r\n]$/.test(line) ? line + ending : line)
        .join('');
}
export default {};
const __VLS_export = await (async () => {
    /*
     * Accept or reject each change of a file on its own. The texts stay as they are
     * until the review is submitted, so nothing moves under the reader and the
     * focus stays on the pressed button. Every change waits for the server by
     * itself.
     */
    const proposed = {
        before: [
            'service: checkout-api',
            'region: us-east',
            'replicas: 2',
            'healthCheck: /health',
            'timeout: 30s',
            'rollback: manual',
            'owner: payments',
            'notify: none',
            '',
        ].join('\r\n'),
        after: [
            'service: checkout-api',
            'region: us-east',
            'replicas: 4',
            'healthCheck: /health',
            'timeout: 30s',
            'rollback: automatic',
            'rollbackWindow: 15m',
            'owner: payments',
            '',
        ].join('\n'),
    };
    const before = ref(proposed.before);
    const after = ref(proposed.after);
    const diff = useTemplateRef('diff');
    const decisions = shallowReactive(new Map());
    const pending = shallowReactive(new Map());
    const useNewLineEndings = ref(false);
    const refuseNext = ref(false);
    const status = ref('');
    const isSubmitted = computed(() => before.value === after.value);
    // With other texts, the same number can mean another change.
    watch([before, after], () => {
        decisions.clear();
        pending.clear();
        useNewLineEndings.value = false;
    });
    /** Names a change by its first line, and says which text the number is from. */
    function nameOf(hunk) {
        return hunk.afterCount > 0
            ? `new line ${String(hunk.afterStart)}`
            : `old line ${String(hunk.beforeStart)}`;
    }
    /** Stands in for the request that stores one decision. `false`: refused. */
    async function save() {
        const refused = refuseNext.value;
        refuseNext.value = false;
        await new Promise((resolve) => setTimeout(resolve, 600));
        return !refused;
    }
    async function decide(hunk, accepted) {
        if (pending.has(hunk.index))
            return;
        const decision = { hunk, accepted };
        pending.set(hunk.index, decision);
        // Without an answer, the decision can be made again too.
        const saved = await save().catch(() => false);
        // The review was submitted or the texts changed in the meantime.
        if (pending.get(hunk.index) !== decision)
            return;
        pending.delete(hunk.index);
        if (saved)
            decisions.set(hunk.index, decision);
        status.value = saved
            ? `Change at ${nameOf(hunk)} ${accepted ? 'accepted' : 'rejected'}.`
            : `Change at ${nameOf(hunk)} was not saved. Try again.`;
    }
    function isPressed(hunk, accepted) {
        return decisions.get(hunk.index)?.accepted === accepted;
    }
    function isPending(hunk, accepted) {
        return pending.get(hunk.index)?.accepted === accepted;
    }
    /** Whether the decisions cover every added and removed line. */
    const isComplete = computed(() => {
        if (!diff.value || pending.size > 0)
            return false;
        let { added, removed } = diff.value;
        for (const { hunk } of decisions.values()) {
            added -= hunk.afterCount;
            removed -= hunk.beforeCount;
        }
        return added === 0 && removed === 0;
    });
    const result = computed(() => isComplete.value
        ? applyReview(before.value, after.value, [...decisions.values()], useNewLineEndings.value)
        : undefined);
    /*
     * A line whose ending is all that changed belongs to no hunk, so it is one
     * choice for the whole file. Accepting every change with the old line endings
     * gives `after`, unless line endings changed too.
     */
    const lineEndingsDiffer = computed(() => isComplete.value &&
        applyReview(before.value, after.value, [...decisions.values()].map(({ hunk }) => ({ hunk, accepted: true }))) !== after.value);
    function submit() {
        // Read once: the first assignment changes the texts that `result` reads.
        const reviewed = result.value;
        if (reviewed === undefined)
            return;
        before.value = reviewed;
        after.value = reviewed;
        status.value = 'Review submitted.';
    }
    function startAgain() {
        before.value = proposed.before;
        after.value = proposed.after;
        status.value = '';
    }
    const __VLS_ctx = {};
    let __VLS_components;
    let __VLS_intrinsics;
    let __VLS_directives;
    void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
    const __VLS_template = () => {
        __VLS_withDotValue(lineEndingsDiffer, {});
        __VLS_withDotValue(isSubmitted, {});
        __VLS_withDotValue(isComplete, {});
        void {};
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "diff-review" },
        });
        /** @type {__VLS_StyleScopedClasses['diff-review']} */ ;
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostDiff | typeof GhostDiff} */
        GhostDiff;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ref: "diff", before: (__VLS_unwrap(before, {})), after: (__VLS_unwrap(after, {})), title: "deploy.yml", contextLines: (Infinity),
        }));
        const __VLS_2 = __VLS_1({
            ref: "diff",
            before: (__VLS_unwrap(before, {})),
            after: (__VLS_unwrap(after, {})),
            title: "deploy.yml",
            contextLines: (Infinity),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        {
            const { belowLine: __VLS_6 } = __VLS_nonNull(__VLS_3.slots);
            const [{ hunk }] = __VLS_vSlot(__VLS_nonNull(__VLS_6));
            if (hunk) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "diff-review__actions" },
                });
                /** @type {__VLS_StyleScopedClasses['diff-review__actions']} */ ;
                const __VLS_7 = __VLS_tryAsConstant(([true, false]));
                for (const [accepted] of __VLS_vFor(__VLS_nonNull(__VLS_7))) {
                    let __VLS_8;
                    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                    GhostButton;
                    // @ts-ignore
                    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
                        // @ts-ignore
                        ...{ 'onClick': {} }, key: (String(accepted)), size: "sm", variant: (isPressed(hunk, accepted) ? 'soft' : 'outline'), 'aria-pressed': (isPressed(hunk, accepted)), 'aria-label': (`${accepted ? 'Accept' : 'Reject'} change at ${nameOf(hunk)}`), loading: (isPending(hunk, accepted)),
                    }));
                    const __VLS_10 = __VLS_9({
                        ...{ 'onClick': {} },
                        key: (String(accepted)),
                        size: "sm",
                        variant: (isPressed(hunk, accepted) ? 'soft' : 'outline'),
                        'aria-pressed': (isPressed(hunk, accepted)),
                        'aria-label': (`${accepted ? 'Accept' : 'Reject'} change at ${nameOf(hunk)}`),
                        loading: (isPending(hunk, accepted)),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
                    let __VLS_13;
                    const __VLS_14 = {
                        /** @type {typeof __VLS_13.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(hunk))
                                throw 0;
                            return (decide(hunk, accepted));
                            // @ts-ignore
                            [before, after,];
                        },
                    };
                    void __VLS_14;
                    var __VLS_11;
                    var __VLS_12;
                    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
                    (accepted ? 'Accept' : 'Reject');
                    // @ts-ignore
                    [];
                    // @ts-ignore
                    [];
                }
            }
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        if (lineEndingsDiffer.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "diff-review__choice" },
            });
            /** @type {__VLS_StyleScopedClasses['diff-review__choice']} */ ;
            let __VLS_16;
            /** @ts-ignore @type { | typeof GhostCheckbox} */
            GhostCheckbox;
            // @ts-ignore
            const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
                // @ts-ignore
                modelValue: (__VLS_unwrap(useNewLineEndings, {})),
            }));
            const __VLS_18 = __VLS_17({
                modelValue: (__VLS_unwrap(useNewLineEndings, {})),
            }, ...__VLS_functionalComponentArgsRest(__VLS_17));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "diff-review__actions" },
        });
        /** @type {__VLS_StyleScopedClasses['diff-review__actions']} */ ;
        let __VLS_21;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_22 = __VLS_asFunctionalComponent1(__VLS_21, new __VLS_21({
            // @ts-ignore
            ...{ 'onClick': {} }, 'aria-disabled': (!isSubmitted.value && !isComplete.value ? 'true' : undefined),
        }));
        const __VLS_23 = __VLS_22({
            ...{ 'onClick': {} },
            'aria-disabled': (!isSubmitted.value && !isComplete.value ? 'true' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_22));
        let __VLS_26;
        const __VLS_27 = {
            /** @type {typeof __VLS_26.click} */
            onClick: (...[$event]) => {
                void $event;
                return (isSubmitted.value ? startAgain() : submit());
                // @ts-ignore
                [lineEndingsDiffer, useNewLineEndings, isSubmitted, isSubmitted, isComplete,];
            },
        };
        void __VLS_27;
        var __VLS_24;
        var __VLS_25;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_24.slots);
        (isSubmitted.value ? 'Start again' : 'Submit review');
        // @ts-ignore
        [isSubmitted,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "diff-review__choice" },
        });
        /** @type {__VLS_StyleScopedClasses['diff-review__choice']} */ ;
        let __VLS_29;
        /** @ts-ignore @type { | typeof GhostCheckbox} */
        GhostCheckbox;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new __VLS_29({
            // @ts-ignore
            modelValue: (__VLS_unwrap(refuseNext, {})),
        }));
        const __VLS_31 = __VLS_30({
            modelValue: (__VLS_unwrap(refuseNext, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            role: "status",
            ...{ class: "diff-review__status" },
        });
        /** @type {__VLS_StyleScopedClasses['diff-review__status']} */ ;
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [refuseNext, status,];
        return {};
    };
    void [__VLS_template];
    return (await import('vue')).defineComponent({});
})();
