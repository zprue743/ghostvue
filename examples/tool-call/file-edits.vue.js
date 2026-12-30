import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { GhostButton, GhostDiff, GhostToolCall, } from '@ghostvue/themes';
const proposed = [
    {
        id: 'edit-1',
        input: {
            path: 'config/export.json',
            before: '{\n  "schedule": "daily",\n  "retries": 0\n}\n',
            after: '{\n  "schedule": "daily",\n  "retries": 3\n}\n',
        },
    },
    {
        id: 'edit-2',
        input: {
            path: 'docs/exports.md',
            before: '# Exports\n\nExports run once a day.\nA failed run is reported by mail.\n',
            after: '# Exports\n\nExports run once a day.\nA failed run is tried three more times.\n',
        },
    },
];
const calls = ref(structuredClone(proposed));
const current = computed(() => calls.value.find((call) => !call.decision));
const decided = computed(() => calls.value.filter((call) => call.decision));
const request = useTemplateRef('request');
const list = useTemplateRef('list');
async function decide({ callId, decision, }) {
    const call = calls.value.find(({ id }) => id === callId);
    if (call)
        call.decision = decision;
    if (current.value)
        return;
    // The last call goes away, and the pressed button with it.
    await nextTick();
    list.value?.focus();
}
async function startAgain() {
    calls.value = structuredClone(proposed);
    await nextTick();
    request.value?.focus();
}
const isEdit = (input) => typeof input === 'object' && input !== null && 'after' in input;
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(current, {});
    __VLS_withDotValue(decided, {});
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tool-call-edits" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-edits']} */ ;
    if (current.value) {
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostToolCall | typeof GhostToolCall} */
        GhostToolCall;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onDecide': {} }, ref: "request", callId: (current.value.id), name: (`edit_file ${current.value.input.path}`), status: "awaiting-approval", input: (current.value.input),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onDecide': {} },
            ref: "request",
            callId: (current.value.id),
            name: (`edit_file ${current.value.input.path}`),
            status: "awaiting-approval",
            input: (current.value.input),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.decide} */
            onDecide: (decide),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        {
            const { input: __VLS_8 } = __VLS_nonNull(__VLS_3.slots);
            const [{ value, text }] = __VLS_vSlot(__VLS_nonNull(__VLS_8));
            if (__VLS_unwrap(isEdit, {})(value)) {
                let __VLS_9;
                /** @ts-ignore @type { | typeof GhostDiff} */
                GhostDiff;
                // @ts-ignore
                const __VLS_10 = __VLS_asFunctionalComponent1(__VLS_9, new __VLS_9({
                    // @ts-ignore
                    before: (value.before), after: (value.after), title: (value.path), wrap: true,
                }));
                const __VLS_11 = __VLS_10({
                    before: (value.before),
                    after: (value.after),
                    title: (value.path),
                    wrap: true,
                }, ...__VLS_functionalComponentArgsRest(__VLS_10));
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.pre, __VLS_intrinsics.pre)({});
                (text);
            }
            // @ts-ignore
            [current, current, current, current, isEdit,];
        }
        // @ts-ignore
        [];
    }
    if (decided.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ref: "list",
            ...{ class: "tool-call-edits__decided" },
            'aria-label': "Decided edits",
            tabindex: "-1",
        });
        /** @type {__VLS_StyleScopedClasses['tool-call-edits__decided']} */ ;
        const __VLS_14 = __VLS_tryAsConstant((decided.value));
        for (const [call] of __VLS_vFor(__VLS_nonNull(__VLS_14))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (call.id),
            });
            (call.input.path);
            (call.decision === 'approve' ? 'approved' : 'rejected');
            // @ts-ignore
            [decided, decided,];
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        role: "status",
        ...{ class: "tool-call-edits__status" },
    });
    /** @type {__VLS_StyleScopedClasses['tool-call-edits__status']} */ ;
    (current.value
        ? `Approval needed: ${current.value.input.path}`
        : 'All edits are decided.');
    if (!current.value) {
        let __VLS_15;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new __VLS_15({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ class: "tool-call-edits__start" }, size: "sm",
        }));
        const __VLS_17 = __VLS_16({
            ...{ 'onClick': {} },
            ...{ class: "tool-call-edits__start" },
            size: "sm",
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        let __VLS_20;
        const __VLS_21 = {
            /** @type {typeof __VLS_20.click} */
            onClick: (startAgain),
        };
        void __VLS_21;
        /** @type {__VLS_StyleScopedClasses['tool-call-edits__start']} */ ;
        var __VLS_18;
        var __VLS_19;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_18.slots);
        // @ts-ignore
        [current, current, current,];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
