import { computed, nextTick, reactive, shallowRef, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useDisabledFieldset } from './disabled-fieldset';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import GhostButton from './GhostButton.vue';
import GhostInput from './GhostInput.vue';
import GhostListbox from './GhostListbox.vue';
import GhostListboxOption from './GhostListboxOption.vue';
import { defaultGhostTransferMessages, } from './ghost-transfer';
import GhostVisuallyHidden from './GhostVisuallyHidden.vue';
import { isImeComposing } from './is-ime-composing';
import { dedupeValues, sameValues } from './listbox-selection';
import { useControllableState } from './use-controllable-state';
import { useGhostId } from './use-ghost-id';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        defaultValue: undefined,
        filterable: false,
        filter: undefined,
        disabled: false,
        invalid: false,
        name: undefined,
        form: undefined,
        messages: undefined,
    });
    const emit = defineEmits();
    const __VLS_slots = defineSlots();
    void __VLS_slots;
    const SIDES = ['source', 'target'];
    const root = useTemplateRef('root');
    const lists = {};
    let addButton = null;
    function setList(side, list) {
        if (list)
            lists[side] = list;
    }
    function setButton(from, button) {
        if (from === 'source')
            addButton = button;
    }
    const transferId = useGhostId('ghost-transfer');
    // Copied once, so later changes of the array do not move the reset baseline.
    const resetValue = dedupeValues(props.defaultValue ?? []);
    const model = useControllableState({
        prop: () => props.modelValue,
        defaultValue: resetValue,
        onChange: (next) => {
            emit('update:modelValue', [...next]);
        },
    });
    const isInDisabledFieldset = useDisabledFieldset(() => root.value);
    const isDisabled = computed(() => props.disabled || isInDisabledFieldset.value);
    const configMessages = useConfigMessages('transfer', () => props.messages);
    const text = computed(() => ({
        ...defaultGhostTransferMessages,
        ...configMessages.value,
    }));
    const label = (side) => side === 'source' ? props.sourceLabel : props.targetLabel;
    const uniqueItems = computed(() => {
        const byValue = new Map();
        for (const item of props.items) {
            if (!byValue.has(item.value))
                byValue.set(item.value, item);
            else if (process.env.NODE_ENV !== 'production')
                logGhostCode('GHOST194', { value: item.value });
        }
        return [...byValue.values()];
    });
    const assigned = computed(() => new Set(model.value));
    const sides = computed(() => ({
        source: uniqueItems.value.filter((item) => !assigned.value.has(item.value)),
        target: uniqueItems.value.filter((item) => assigned.value.has(item.value)),
    }));
    const queries = reactive({
        source: '',
        target: '',
    });
    const visible = computed(() => {
        const matches = props.filter ??
            ((item, query) => item.label.toLowerCase().includes(query.toLowerCase()));
        const show = (side) => {
            const query = props.filterable ? queries[side] : '';
            return query === ''
                ? sides.value[side]
                : sides.value[side].filter((item) => matches(item, query));
        };
        return { source: show('source'), target: show('target') };
    });
    /** Values that the next move takes, unless a filter hides them. */
    const marks = shallowRef({
        source: [],
        target: [],
    });
    /** Values per side that people can mark and move. */
    const enabled = computed(() => {
        const take = (side) => new Set(sides.value[side]
            .filter((item) => !item.disabled)
            .map((item) => item.value));
        return { source: take('source'), target: take('target') };
    });
    // An item that left its side or became disabled loses its mark. This also
    // unmarks what a move took.
    watch(enabled, (next) => {
        const keep = (side) => marks.value[side].filter((value) => next[side].has(value));
        marks.value = { source: keep('source'), target: keep('target') };
    });
    const marked = computed(() => ({
        source: new Set(marks.value.source),
        target: new Set(marks.value.target),
    }));
    const movable = computed(() => {
        const take = (side) => visible.value[side].filter((item) => marked.value[side].has(item.value));
        return { source: take('source'), target: take('target') };
    });
    const status = shallowRef('');
    /** Replaces the text of the live region, also with the same text again. */
    function announce(message) {
        status.value = '';
        void nextTick(() => {
            status.value = message;
        });
    }
    /** Moves values out of `side`, and announces only what the parent accepted. */
    async function move(side, values = movable.value[side].map((item) => item.value)) {
        if (isDisabled.value || values.length === 0)
            return;
        const moving = new Set(values);
        const current = dedupeValues(model.value);
        model.value =
            side === 'source'
                ? [...current, ...values]
                : current.filter((value) => !moving.has(value));
        await nextTick();
        const count = values.filter((value) => assigned.value.has(value) === (side === 'source')).length;
        if (count > 0)
            announce((side === 'source' ? text.value.added : text.value.removed)(count, props.targetLabel));
    }
    function handleListKeydown(event, side) {
        if (event.key !== 'Enter' || event.defaultPrevented || isImeComposing(event))
            return;
        event.preventDefault();
        if (event.repeat)
            return;
        const focused = event.target
            .closest('[role="option"]')
            ?.getAttribute('data-value');
        if (movable.value[side].length > 0)
            void move(side);
        else if (focused && enabled.value[side].has(focused))
            void move(side, [focused]);
    }
    function setQuery(side, query) {
        queries[side] = query;
        announce(text.value.filterResults(visible.value[side].length));
    }
    function handleFilterKeydown(event, side) {
        if (isImeComposing(event))
            return;
        if (event.key === 'Enter')
            event.preventDefault();
        else if (event.key === 'Escape' && queries[side] !== '') {
            event.preventDefault();
            setQuery(side, '');
        }
    }
    useNativeFormReset(
    // The button knows its form also when `form` names one elsewhere.
    () => addButton?.element ?? null, () => {
        marks.value = { source: [], target: [] };
        Object.assign(queries, { source: '', target: '' });
        if (!sameValues(model.value, resetValue))
            model.value = resetValue;
    });
    let __VLS_exposed;
    defineExpose({
        get element() {
            return root.value;
        },
        focus(options) {
            lists[sides.value.source.length > 0 ? 'source' : 'target']?.focus(options);
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        defaultValue: undefined,
        filterable: false,
        filter: undefined,
        disabled: false,
        invalid: false,
        name: undefined,
        form: undefined,
        messages: undefined,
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
        __VLS_withDotValue(isDisabled, {});
        __VLS_withDotValue(movable, {});
        __VLS_withDotValue(text, {});
        __VLS_withDotValue(marks, {});
        __VLS_withDotValue(sides, {});
        __VLS_withDotValue(queries, {});
        __VLS_withDotValue(visible, {});
        __VLS_withDotValue(marked, {});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "root",
            ...{ class: "ghost-transfer" },
            role: "group",
            'data-part': "root",
            'data-disabled': (isDisabled.value ? '' : undefined),
            'data-invalid': (__VLS_ctx.invalid ? '' : undefined),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-transfer']} */ ;
        const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(SIDES, {})));
        for (const [side] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.template)({
                key: (side),
            });
            if (side === 'target') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    'data-part': "actions",
                });
                const __VLS_1 = __VLS_tryAsConstant((__VLS_unwrap(SIDES, {})));
                for (const [from] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
                    const __VLS_2 = GhostButton || GhostButton;
                    // @ts-ignore
                    const __VLS_3 = __VLS_asFunctionalComponent1(__VLS_2, new __VLS_2({
                        // @ts-ignore
                        ...{ 'onClick': {} }, key: (from), ref: ((button) => setButton(from, button)), dataPart: (from === 'source' ? 'add' : 'remove'), dataVariant: "outline", dataTone: "neutral", dataSize: (__VLS_ctx.$attrs['data-size']), form: (__VLS_ctx.form), disabled: (isDisabled.value), 'aria-disabled': (movable.value[from].length === 0 ? 'true' : undefined),
                    }));
                    const __VLS_4 = __VLS_3({
                        ...{ 'onClick': {} },
                        key: (from),
                        ref: ((button) => setButton(from, button)),
                        dataPart: (from === 'source' ? 'add' : 'remove'),
                        dataVariant: "outline",
                        dataTone: "neutral",
                        dataSize: (__VLS_ctx.$attrs['data-size']),
                        form: (__VLS_ctx.form),
                        disabled: (isDisabled.value),
                        'aria-disabled': (movable.value[from].length === 0 ? 'true' : undefined),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_3));
                    let __VLS_7;
                    const __VLS_8 = {
                        /** @type {typeof __VLS_7.click} */
                        onClick: (...[$event]) => {
                            void $event;
                            if (!(side === 'target'))
                                throw 0;
                            return (move(from));
                            // @ts-ignore
                            [isDisabled, isDisabled, invalid, SIDES, SIDES, $attrs, form, movable,];
                        },
                    };
                    void __VLS_8;
                    var __VLS_5;
                    var __VLS_6;
                    const { default: __VLS_9 } = __VLS_nonNull(__VLS_5.slots);
                    ((from === 'source' ? text.value.add : text.value.remove)(movable.value[from].length));
                    // @ts-ignore
                    [movable, text, text,];
                    // @ts-ignore
                    [];
                }
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': (side),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                id: (`${__VLS_unwrap(transferId, {})}-${side}`),
                'data-part': "heading",
            });
            (__VLS_unwrap(label, {})(side));
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'data-part': "count",
            });
            (text.value.count(marks.value[side].length, sides.value[side].length));
            if (__VLS_ctx.filterable) {
                const __VLS_10 = GhostInput;
                // @ts-ignore
                const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new __VLS_10({
                    // @ts-ignore
                    ...{ 'onUpdate:modelValue': {} }, ...{ 'onKeydown': {} }, dataPart: "filter", type: "search", autocomplete: "off", form: "", dataSize: (__VLS_ctx.$attrs['data-size']), 'aria-label': (text.value.filterLabel(__VLS_unwrap(label, {})(side))), placeholder: (text.value.filterLabel(__VLS_unwrap(label, {})(side))), disabled: (isDisabled.value), modelValue: (queries.value[side]),
                }));
                const __VLS_12 = __VLS_11({
                    ...{ 'onUpdate:modelValue': {} },
                    ...{ 'onKeydown': {} },
                    dataPart: "filter",
                    type: "search",
                    autocomplete: "off",
                    form: "",
                    dataSize: (__VLS_ctx.$attrs['data-size']),
                    'aria-label': (text.value.filterLabel(__VLS_unwrap(label, {})(side))),
                    placeholder: (text.value.filterLabel(__VLS_unwrap(label, {})(side))),
                    disabled: (isDisabled.value),
                    modelValue: (queries.value[side]),
                }, ...__VLS_functionalComponentArgsRest(__VLS_11));
                let __VLS_15;
                const __VLS_16 = {
                    /** @type {typeof __VLS_15.'update:modelValue'} */
                    'onUpdate:modelValue': (...[$event]) => {
                        void $event;
                        if (!(__VLS_ctx.filterable))
                            throw 0;
                        return (setQuery(side, $event));
                        // @ts-ignore
                        [isDisabled, $attrs, text, text, text, transferId, label, label, label, marks, sides, filterable, queries,];
                    },
                };
                void __VLS_16;
                const __VLS_17 = {
                    /** @type {typeof __VLS_15.keydown} */
                    onKeydown: (...[$event]) => {
                        void $event;
                        if (!(__VLS_ctx.filterable))
                            throw 0;
                        return (handleFilterKeydown($event, side));
                        // @ts-ignore
                        [];
                    },
                };
                void __VLS_17;
                var __VLS_13;
                var __VLS_14;
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                'data-part': "list",
            });
            const __VLS_18 = GhostListbox || GhostListbox;
            // @ts-ignore
            const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new __VLS_18({
                // @ts-ignore
                ...{ 'onUpdate:modelValue': {} }, ...{ 'onKeydown': {} }, ref: ((list) => setList(side, list)), multiple: true, 'aria-labelledby': (`${__VLS_unwrap(transferId, {})}-${side}`), 'aria-describedby': (visible.value[side].length === 0 ? `${__VLS_unwrap(transferId, {})}-${side}-empty` : undefined), 'aria-invalid': (side === 'target' && __VLS_ctx.invalid ? 'true' : undefined), disabled: (isDisabled.value), modelValue: (marks.value[side]),
            }));
            const __VLS_20 = __VLS_19({
                ...{ 'onUpdate:modelValue': {} },
                ...{ 'onKeydown': {} },
                ref: ((list) => setList(side, list)),
                multiple: true,
                'aria-labelledby': (`${__VLS_unwrap(transferId, {})}-${side}`),
                'aria-describedby': (visible.value[side].length === 0
                    ? `${__VLS_unwrap(transferId, {})}-${side}-empty`
                    : undefined),
                'aria-invalid': (side === 'target' && __VLS_ctx.invalid ? 'true' : undefined),
                disabled: (isDisabled.value),
                modelValue: (marks.value[side]),
            }, ...__VLS_functionalComponentArgsRest(__VLS_19));
            let __VLS_23;
            const __VLS_24 = {
                /** @type {typeof __VLS_23.'update:modelValue'} */
                'onUpdate:modelValue': (...[$event]) => {
                    void $event;
                    return (marks.value = { ...marks.value, [side]: $event });
                    // @ts-ignore
                    [isDisabled, invalid, transferId, transferId, marks, marks, marks, visible,];
                },
            };
            void __VLS_24;
            const __VLS_25 = {
                /** @type {typeof __VLS_23.keydown} */
                onKeydown: (...[$event]) => {
                    void $event;
                    return (handleListKeydown($event, side));
                    // @ts-ignore
                    [];
                },
            };
            void __VLS_25;
            var __VLS_21;
            var __VLS_22;
            const { default: __VLS_26 } = __VLS_nonNull(__VLS_21.slots);
            const __VLS_27 = __VLS_tryAsConstant((visible.value[side]));
            for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
                const __VLS_28 = GhostListboxOption || GhostListboxOption;
                // @ts-ignore
                const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new __VLS_28({
                    // @ts-ignore
                    key: (item.value), value: (item.value), textValue: (item.label), disabled: (item.disabled ?? false),
                }));
                const __VLS_30 = __VLS_29({
                    key: (item.value),
                    value: (item.value),
                    textValue: (item.label),
                    disabled: (item.disabled ?? false),
                }, ...__VLS_functionalComponentArgsRest(__VLS_29));
                var __VLS_31;
                const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    'data-part': "item",
                });
                const __VLS_35 = __VLS_asFunctionalSlot(__VLS_slots.item);
                __VLS_35({
                    item: (item),
                    side: (side),
                    marked: (marked.value[side].has(item.value)),
                });
                (item.label);
                // @ts-ignore
                [visible, marked,];
                // @ts-ignore
                [];
            }
            // @ts-ignore
            [];
            if (visible.value[side].length === 0) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    id: (`${__VLS_unwrap(transferId, {})}-${side}-empty`),
                    'data-part': "empty",
                });
                (sides.value[side].length === 0 ? text.value.empty : text.value.noMatches);
            }
            // @ts-ignore
            [text, text, transferId, sides, visible,];
        }
        const __VLS_36 = GhostVisuallyHidden || GhostVisuallyHidden;
        // @ts-ignore
        const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new __VLS_36({
            // @ts-ignore
            role: "status",
        }));
        const __VLS_38 = __VLS_37({
            role: "status",
        }, ...__VLS_functionalComponentArgsRest(__VLS_37));
        var __VLS_39;
        const { default: __VLS_41 } = __VLS_nonNull(__VLS_39.slots);
        (__VLS_unwrap(status, {}));
        // @ts-ignore
        [status,];
        if (__VLS_ctx.name) {
            const __VLS_42 = __VLS_tryAsConstant((new Set(__VLS_unwrap(model, {}))));
            for (const [value] of __VLS_vFor(__VLS_nonNull(__VLS_42))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                    key: (value),
                    type: "hidden",
                    name: (__VLS_ctx.name),
                    form: (__VLS_ctx.form),
                    value: (value),
                    disabled: (isDisabled.value),
                });
                // @ts-ignore
                [isDisabled, form, name, name, model,];
            }
        }
        // @ts-ignore
        [];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
