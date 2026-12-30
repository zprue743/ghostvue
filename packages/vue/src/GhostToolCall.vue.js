import { computed, nextTick, onMounted, shallowRef, useAttrs, useTemplateRef, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useConfigMessages } from './ghost-config-provider';
import GhostBadge from './GhostBadge.vue';
import GhostButton from './GhostButton.vue';
import GhostCollapsible from './GhostCollapsible.vue';
import GhostCollapsibleContent from './GhostCollapsibleContent.vue';
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue';
import { createHeldKeyGuard } from './held-key-guard';
import ToolCallFooter from './ToolCallFooter.vue';
import ToolCallPayload from './ToolCallPayload.vue';
import { escapeBidiControls, escapeInvisible, writePayload, } from './tool-call-text';
import { containsFocus, getActiveElement, useAutoDisclosure, } from './use-auto-disclosure';
import { visuallyHiddenStyle } from './use-ghost-visually-hidden';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
/*
 * One tool call: name and status, input and result in a disclosure, and one
 * decision per request for approval. The rules T1 to T10 cited below are in
 * docs/components/tool-call-spec.md.
 */
defineOptions({ inheritAttrs: false });
const props = withDefaults(defineProps(), {
    status: 'pending',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    messages: () => ({}),
});
const configMessages = useConfigMessages('toolCall', () => props.messages);
const emit = defineEmits();
const __VLS_slots = defineSlots();
void __VLS_slots;
/** A result with more lines than this is folded. */
const OUTPUT_FOLD_LINES = 20;
const STATUS_TEXT = {
    pending: 'Pending',
    'awaiting-approval': 'Needs approval',
    running: 'Running',
    complete: 'Complete',
    failed: 'Failed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
};
/** Tones of the themed badge. Neutral ones have none. */
const STATUS_TONE = {
    'awaiting-approval': 'warning',
    running: 'accent',
    complete: 'success',
    failed: 'danger',
};
const text = computed(() => ({
    status: (status) => STATUS_TEXT[status],
    input: 'Input',
    noInput: 'No input',
    output: 'Result',
    error: 'Error',
    unreadable: 'This value cannot be shown.',
    approve: 'Approve',
    reject: 'Reject',
    approvalLabel: (name) => `Approval for ${name}`,
    approveLabel: (name) => `Approve ${name}`,
    rejectLabel: (name) => `Reject ${name}`,
    payloadLabel: (section, name) => `${section} of ${name}`,
    code: {},
    ...configMessages.value,
}));
const attrs = useAttrs();
const root = useTemplateRef('root');
const approval = useTemplateRef('approval');
const trigger = useTemplateRef('trigger');
const content = useTemplateRef('content');
const awaiting = computed(() => props.status === 'awaiting-approval');
// ------------------------------------------------------------------ approval
let requestCount = 0;
/** One request for approval (T5). Its functions decide nothing but itself. */
function createRequest() {
    requestCount += 1;
    const id = requestCount;
    const decision = shallowRef();
    function decide(next) {
        const isCurrent = request.value.id === id && awaiting.value;
        if (!isCurrent || decision.value)
            return;
        decision.value = next;
        emit('decide', { callId: props.callId, decision: next, input: props.input });
    }
    return {
        /** Key of the approval group, so each request has its own buttons (T6). */
        id,
        decision,
        approve: () => {
            decide('approve');
        },
        reject: () => {
            decide('reject');
        },
    };
}
const request = shallowRef(createRequest());
// They stay in place and keep focus, so not the native `disabled`.
const settledAttrs = computed(() => request.value.decision.value
    ? { 'aria-disabled': 'true', 'data-state': 'disabled' }
    : {});
const guardHeldKey = createHeldKeyGuard();
/** The second click of a double click was meant for what was there before (T6). */
function onlyFirstClick(event, decide) {
    if (event.detail <= 1)
        decide();
}
// ------------------------------------------------------------------- details
// Typed: `withDefaults` drops the `undefined` it was given.
const openProp = () => props.open;
const defaultOpen = () => props.defaultOpen;
const initialOpen = () => defaultOpen() ?? awaiting.value;
/** Whether the current request opened the details, which then close after it. */
let openedByRequest = awaiting.value && defaultOpen() === undefined;
const call = computed(() => ({ id: props.callId, awaiting: awaiting.value }));
const { isOpen, chosen, toggle, request: requestOpen, focusInside, } = useAutoDisclosure({
    open: openProp,
    initialOpen,
    onOpenChange: (open) => {
        emit('update:open', open);
    },
    contentElement: () => content.value?.element,
    signal: call,
    // Runs before the update is rendered, so the old call's elements are there.
    onSignal(next, previous) {
        const isNewCall = next.id !== previous.id;
        if (containsFocus(approval.value) ||
            (isNewCall && containsFocus(content.value?.element))) {
            void moveLostFocus();
        }
        if (next.awaiting)
            request.value = createRequest();
        if (isNewCall) {
            chosen.value = false;
            openedByRequest = next.awaiting && defaultOpen() === undefined;
            requestOpen(initialOpen());
        }
        else if (next.awaiting) {
            chosen.value = false;
            openedByRequest = !isOpen.value;
            requestOpen(true);
        }
        else if (openedByRequest && !chosen.value && !focusInside()) {
            requestOpen(false);
        }
    },
});
if (openProp() !== undefined) {
    openedByRequest = false;
    onMounted(() => {
        if (!isOpen.value && initialOpen() && awaiting.value) {
            openedByRequest = true;
            requestOpen(true);
        }
    });
}
/** The element with focus is about to go away (T7, T8). */
async function moveLostFocus() {
    await nextTick();
    if (!root.value)
        return;
    const active = getActiveElement(root.value);
    // The app may have moved it somewhere better by now.
    if (active === null || active === active.ownerDocument.body) {
        trigger.value?.focus();
    }
}
let hadDetails = false;
/** Whether to render the button. Once there, it stays, so focus on it does too. */
function hasDetails() {
    hadDetails ||=
        awaiting.value || props.input !== undefined || props.output !== undefined;
    return hadDetails;
}
// ------------------------------------------------------------------- payload
const shownName = computed(() => escapeInvisible(props.name));
const writtenInput = computed(() => write('input', escapeInvisible));
const writtenOutput = computed(() => write('output', escapeBidiControls));
function write(prop, escape) {
    const written = writePayload(props[prop]);
    if (written !== undefined)
        return escape(written);
    if (process.env.NODE_ENV !== 'production') {
        logGhostCode('GHOST181', { name: props.name, prop });
    }
    return text.value.unreadable;
}
/**
 * Reads while the details are open, and repeats the last answer while they
 * close and after. So text is made only for open details, and what is shown
 * does not change while it slides away. `undefined` until they first open.
 */
function whileOpen(read) {
    let last;
    return () => {
        if (isOpen.value)
            last = read();
        return last;
    };
}
const shownSections = whileOpen(() => ({
    input: props.input !== undefined,
    output: props.output !== undefined,
}));
const shownInput = whileOpen(() => writtenInput.value);
const shownOutput = whileOpen(() => writtenOutput.value);
const outputTitle = computed(() => props.status === 'failed' ? text.value.error : text.value.output);
// Slots get the text through a getter, so it is made only if they read it.
const inputSlotProps = {
    get value() {
        return props.input;
    },
    get text() {
        return writtenInput.value;
    },
};
const outputSlotProps = {
    get value() {
        return props.output;
    },
    get text() {
        return writtenOutput.value;
    },
    get status() {
        return props.status;
    },
};
// -------------------------------------------------------------------- render
// The themed wrapper marks the root. The parts need the mark too: it turns on
// the animated panel.
const partAttrs = computed(() => 'data-themed' in attrs ? { 'data-themed': '' } : {});
let __VLS_exposed;
defineExpose({
    get element() {
        return root.value;
    },
    focus(options) {
        trigger.value?.focus(options);
    },
    blur() {
        trigger.value?.blur();
    },
});
const __VLS_defaults = {
    status: 'pending',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    messages: () => ({}),
};
void __VLS_defaults;
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(attrs, {});
    __VLS_withDotValue(isOpen, {});
    __VLS_withDotValue(STATUS_TONE, {});
    __VLS_withDotValue(text, {});
    __VLS_withDotValue(awaiting, {});
    __VLS_withDotValue(request, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...({ ...attrs.value, class: ['ghost-tool-call', attrs.value.class] }),
        ref: "root",
        'data-part': "root",
        'data-status': (__VLS_ctx.status),
        'data-state': (hasDetails() ? (isOpen.value ? 'open' : 'closed') : undefined),
    });
    if (hasDetails()) {
        const __VLS_0 = GhostCollapsible || GhostCollapsible;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onUpdate:open': {} }, open: (isOpen.value),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onUpdate:open': {} },
            open: (isOpen.value),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.'update:open'} */
            'onUpdate:open': (__VLS_unwrap(toggle, {})),
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        const __VLS_8 = GhostCollapsibleTrigger || GhostCollapsibleTrigger;
        // @ts-ignore
        const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
            // @ts-ignore
            ...{ 'onKeydown': {} }, ref: "trigger", ...(__VLS_unwrap(partAttrs, {})),
        }));
        const __VLS_10 = __VLS_9({
            ...{ 'onKeydown': {} },
            ref: "trigger",
            ...(__VLS_unwrap(partAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_9));
        let __VLS_13;
        const __VLS_14 = {
            /** @type {typeof __VLS_13.keydown} */
            onKeydown: (__VLS_unwrap(guardHeldKey, {})),
        };
        void __VLS_14;
        var __VLS_11;
        var __VLS_12;
        const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "name",
        });
        const __VLS_17 = __VLS_asFunctionalSlot(__VLS_slots.label);
        __VLS_17({
            ...({ name: __VLS_unwrap(shownName, {}), status: __VLS_ctx.status, open: isOpen.value }),
        });
        (__VLS_unwrap(shownName, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        });
        const __VLS_18 = GhostBadge || GhostBadge;
        // @ts-ignore
        const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
            // @ts-ignore
            dataPart: "status", dataTone: (STATUS_TONE.value[__VLS_ctx.status]),
        }));
        const __VLS_20 = __VLS_19({
            dataPart: "status",
            dataTone: (STATUS_TONE.value[__VLS_ctx.status]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_19));
        var __VLS_21;
        const { default: __VLS_23 } = __VLS_nonNull(__VLS_21.slots);
        (text.value.status(__VLS_ctx.status));
        // @ts-ignore
        [attrs, attrs, status, status, status, status, isOpen, isOpen, isOpen, toggle, partAttrs, guardHeldKey, shownName, shownName, visuallyHiddenStyle, STATUS_TONE, text,];
        // @ts-ignore
        [];
        const __VLS_24 = GhostCollapsibleContent || GhostCollapsibleContent;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new __VLS_24({
            // @ts-ignore
            ref: "content", dataVariant: "plain", ...(__VLS_unwrap(partAttrs, {})),
        }));
        const __VLS_26 = __VLS_25({
            ref: "content",
            dataVariant: "plain",
            ...(__VLS_unwrap(partAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        if (__VLS_unwrap(shownSections, {})()) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                key: (__VLS_ctx.callId),
                'data-part': "payload",
            });
            if (__VLS_unwrap(shownSections, {})()?.input) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "input",
                });
                const __VLS_31 = __VLS_asFunctionalSlot(__VLS_slots.input);
                __VLS_31({
                    ...(__VLS_unwrap(inputSlotProps, {})),
                });
                const __VLS_32 = ToolCallPayload;
                // @ts-ignore
                const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
                    // @ts-ignore
                    code: (__VLS_unwrap(shownInput, {})() ?? ''), title: (text.value.input), label: (text.value.payloadLabel(text.value.input, __VLS_unwrap(shownName, {}))), messages: (text.value.code),
                }));
                const __VLS_34 = __VLS_33({
                    code: (__VLS_unwrap(shownInput, {})() ?? ''),
                    title: (text.value.input),
                    label: (text.value.payloadLabel(text.value.input, __VLS_unwrap(shownName, {}))),
                    messages: (text.value.code),
                }, ...__VLS_functionalComponentArgsRest(__VLS_33));
            }
            if (__VLS_unwrap(shownSections, {})()?.output) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "output",
                });
                const __VLS_38 = __VLS_asFunctionalSlot(__VLS_slots.output);
                __VLS_38({
                    ...(__VLS_unwrap(outputSlotProps, {})),
                });
                const __VLS_39 = ToolCallPayload;
                // @ts-ignore
                const __VLS_40 = __VLS_asFunctionalComponent1(__VLS_39, new __VLS_39({
                    // @ts-ignore
                    code: (__VLS_unwrap(shownOutput, {})() ?? ''), title: (__VLS_unwrap(outputTitle, {})), label: (text.value.payloadLabel(__VLS_unwrap(outputTitle, {}), __VLS_unwrap(shownName, {}))), messages: (text.value.code), foldLines: (__VLS_unwrap(OUTPUT_FOLD_LINES, {})),
                }));
                const __VLS_41 = __VLS_40({
                    code: (__VLS_unwrap(shownOutput, {})() ?? ''),
                    title: (__VLS_unwrap(outputTitle, {})),
                    label: (text.value.payloadLabel(__VLS_unwrap(outputTitle, {}), __VLS_unwrap(shownName, {}))),
                    messages: (text.value.code),
                    foldLines: (__VLS_unwrap(OUTPUT_FOLD_LINES, {})),
                }, ...__VLS_functionalComponentArgsRest(__VLS_40));
            }
            if (!__VLS_unwrap(shownSections, {})()?.input && !__VLS_unwrap(shownSections, {})()?.output) {
                (text.value.noInput);
            }
        }
        // @ts-ignore
        [partAttrs, shownName, shownName, text, text, text, text, text, text, text, shownSections, shownSections, shownSections, shownSections, shownSections, callId, inputSlotProps, shownInput, outputSlotProps, shownOutput, outputTitle, outputTitle, OUTPUT_FOLD_LINES,];
        // @ts-ignore
        [];
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            'data-part': "label",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'data-part': "name",
        });
        const __VLS_45 = __VLS_asFunctionalSlot(__VLS_slots.label);
        __VLS_45({
            ...({ name: __VLS_unwrap(shownName, {}), status: __VLS_ctx.status, open: false }),
        });
        (__VLS_unwrap(shownName, {}));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ style: (__VLS_unwrap(visuallyHiddenStyle, {})) },
        });
        const __VLS_46 = GhostBadge || GhostBadge;
        // @ts-ignore
        const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new __VLS_46({
            // @ts-ignore
            dataPart: "status", dataTone: (STATUS_TONE.value[__VLS_ctx.status]),
        }));
        const __VLS_48 = __VLS_47({
            dataPart: "status",
            dataTone: (STATUS_TONE.value[__VLS_ctx.status]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_47));
        var __VLS_49;
        const { default: __VLS_51 } = __VLS_nonNull(__VLS_49.slots);
        (text.value.status(__VLS_ctx.status));
        // @ts-ignore
        [status, status, status, shownName, shownName, visuallyHiddenStyle, STATUS_TONE, text,];
    }
    if (awaiting.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (request.value.id),
            ref: "approval",
            'data-part': "approval",
            role: "group",
            'aria-label': (text.value.approvalLabel(__VLS_unwrap(shownName, {}))),
            'data-decision': (request.value.decision.value),
        });
        const __VLS_53 = __VLS_asFunctionalSlot(__VLS_slots.approval);
        __VLS_53({
            approve: (request.value.approve),
            reject: (request.value.reject),
            decided: (request.value.decision.value !== undefined),
        });
        const __VLS_54 = GhostButton || GhostButton;
        // @ts-ignore
        const __VLS_55 = __VLS_asFunctionalComponent1(__VLS_54, new __VLS_54({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, dataPart: "approve", dataSize: "sm", 'aria-label': (text.value.approveLabel(__VLS_unwrap(shownName, {}))), ...(__VLS_unwrap(settledAttrs, {})),
        }));
        const __VLS_56 = __VLS_55({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            dataPart: "approve",
            dataSize: "sm",
            'aria-label': (text.value.approveLabel(__VLS_unwrap(shownName, {}))),
            ...(__VLS_unwrap(settledAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_55));
        let __VLS_59;
        const __VLS_60 = {
            /** @type {typeof __VLS_59.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(awaiting.value))
                    throw 0;
                return (onlyFirstClick($event, request.value.approve));
                // @ts-ignore
                [shownName, shownName, text, text, awaiting, request, request, request, request, request, request, settledAttrs,];
            },
        };
        void __VLS_60;
        const __VLS_61 = {
            /** @type {typeof __VLS_59.keydown} */
            onKeydown: (__VLS_unwrap(guardHeldKey, {})),
        };
        void __VLS_61;
        var __VLS_57;
        var __VLS_58;
        const { default: __VLS_62 } = __VLS_nonNull(__VLS_57.slots);
        (text.value.approve);
        // @ts-ignore
        [guardHeldKey, text,];
        const __VLS_63 = GhostButton || GhostButton;
        // @ts-ignore
        const __VLS_64 = __VLS_asFunctionalComponent1(__VLS_63, new __VLS_63({
            // @ts-ignore
            ...{ 'onClick': {} }, ...{ 'onKeydown': {} }, dataPart: "reject", dataSize: "sm", dataTone: "neutral", 'aria-label': (text.value.rejectLabel(__VLS_unwrap(shownName, {}))), ...(__VLS_unwrap(settledAttrs, {})),
        }));
        const __VLS_65 = __VLS_64({
            ...{ 'onClick': {} },
            ...{ 'onKeydown': {} },
            dataPart: "reject",
            dataSize: "sm",
            dataTone: "neutral",
            'aria-label': (text.value.rejectLabel(__VLS_unwrap(shownName, {}))),
            ...(__VLS_unwrap(settledAttrs, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_64));
        let __VLS_68;
        const __VLS_69 = {
            /** @type {typeof __VLS_68.click} */
            onClick: (...[$event]) => {
                void $event;
                if (!(awaiting.value))
                    throw 0;
                return (onlyFirstClick($event, request.value.reject));
                // @ts-ignore
                [shownName, text, request, settledAttrs,];
            },
        };
        void __VLS_69;
        const __VLS_70 = {
            /** @type {typeof __VLS_68.keydown} */
            onKeydown: (__VLS_unwrap(guardHeldKey, {})),
        };
        void __VLS_70;
        var __VLS_66;
        var __VLS_67;
        const { default: __VLS_71 } = __VLS_nonNull(__VLS_66.slots);
        (text.value.reject);
        // @ts-ignore
        [guardHeldKey, text,];
    }
    const __VLS_72 = ToolCallFooter || ToolCallFooter;
    // @ts-ignore
    const __VLS_73 = __VLS_asFunctionalComponent1(__VLS_72, new __VLS_72({
    // @ts-ignore
    }));
    const __VLS_74 = __VLS_73({}, ...__VLS_functionalComponentArgsRest(__VLS_73));
    var __VLS_75;
    const { default: __VLS_77 } = __VLS_nonNull(__VLS_75.slots);
    const __VLS_79 = __VLS_asFunctionalSlot(__VLS_slots.footer);
    __VLS_79({
        status: (__VLS_ctx.status),
    });
    // @ts-ignore
    [status,];
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    setup: () => __VLS_exposed,
    __typeEmits: {},
    __typeProps: {},
    props: {},
});
const __VLS_export = {};
export default {};
