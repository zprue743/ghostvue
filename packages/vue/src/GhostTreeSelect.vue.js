import { computed, onBeforeUpdate, provide, shallowReactive, shallowRef, triggerRef, useTemplateRef, watch, } from 'vue';
import { logGhostCode } from './dev-codes';
import { useNativeFormReset } from './form-reset';
import { useConfigMessages } from './ghost-config-provider';
import { defaultGhostTreeSelectMessages, ghostTreeSelectContextKey, } from './ghost-tree-select';
import { warnRenderlessRootAttrs } from './renderless-root-attrs';
import { browseTreeSelect, indexTreeSelectItems, searchTreeSelect, walkTreeSelectRows, } from './tree-select-view';
import { useControllableState } from './use-controllable-state';
import { useGhostSelect } from './use-ghost-select';
const { defineProps, defineEmits, defineSlots, defineExpose, withDefaults, defineOptions, } = {};
const __VLS_export = ((__VLS_props, __VLS_ctx, __VLS_exposed, __VLS_setup = (async () => {
    // Renders its slot and a hidden form input, so attributes have nowhere to go.
    defineOptions({ inheritAttrs: false });
    if (process.env.NODE_ENV !== 'production') {
        warnRenderlessRootAttrs('GhostTreeSelect', 'GhostTreeSelectTrigger or GhostTreeSelectContent');
    }
    const props = withDefaults(defineProps(), {
        modelValue: undefined,
        open: undefined,
        defaultOpen: false,
        expanded: undefined,
        defaultExpanded: () => [],
        search: undefined,
        defaultSearch: '',
        searchable: true,
        filter: undefined,
        leafOnly: false,
        loading: false,
        placeholder: undefined,
        disabled: false,
        required: false,
        invalid: false,
        name: undefined,
        form: undefined,
        messages: undefined,
    });
    const emit = defineEmits();
    const slots = defineSlots();
    const configMessages = useConfigMessages('treeSelect', () => props.messages);
    const allMessages = computed(() => ({
        ...defaultGhostTreeSelectMessages,
        ...configMessages.value,
    }));
    const formInput = useTemplateRef('formInput');
    const select = useGhostSelect({
        modelValue: () => props.modelValue,
        defaultValue: () => props.defaultValue,
        open: () => props.open,
        defaultOpen: () => props.defaultOpen,
        disabled: () => props.disabled,
        required: () => props.required,
        invalid: () => props.invalid,
        name: () => props.name,
        form: () => props.form,
        messages: () => ({ required: allMessages.value.required }),
        onValueChange: (value) => {
            // Sound: only a form reset writes `undefined`, and it restores
            // `defaultValue`, so with a string `Seed` it writes a string.
            // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint does not resolve the generic type.
            emit('update:modelValue', value);
        },
        onOpenChange: (open) => {
            emit('update:open', open);
        },
        getFormInput: () => formInput.value,
    });
    const { selectedValue: value, isOpen, formInputProps } = select;
    const expanded = useControllableState({
        prop: () => props.expanded,
        defaultValue: () => [...props.defaultExpanded],
        onChange: (next) => {
            emit('update:expanded', [...next]);
        },
    });
    const search = useControllableState({
        prop: () => props.search,
        defaultValue: () => props.defaultSearch,
        onChange: (next) => {
            emit('update:search', next);
        },
    });
    const index = computed(() => indexTreeSelectItems(props.items, (repeated) => {
        if (process.env.NODE_ENV !== 'production') {
            logGhostCode('GHOST196', { value: repeated });
        }
    }));
    const chosen = computed(() => value.value === undefined ? undefined : index.value.byValue.get(value.value));
    // Labels of values that were chosen here, for when their items go away.
    const knownLabels = shallowReactive(new Map());
    watch([value, index, () => chosen.value?.item.label], ([current, next], [, previous]) => {
        if (current === undefined)
            return;
        const node = next.byValue.get(current) ?? previous?.byValue.get(current);
        if (node)
            knownLabels.set(current, node.item.label);
    }, { immediate: true });
    const chosenLabel = computed(() => value.value === undefined
        ? undefined
        : (chosen.value?.item.label ?? knownLabels.get(value.value) ?? value.value));
    const typedQuery = computed(() => (props.searchable ? search.value.trim() : ''));
    // Waits while results load, so that a server search does not first filter, or
    // open, items that are about to be replaced.
    const query = shallowRef(props.loading ? '' : typedQuery.value);
    /** Branches the user opened or closed in the current search view. */
    const toggled = shallowReactive(new Map());
    watch([typedQuery, () => props.loading], ([typed, loading]) => {
        if (typed !== query.value && (!loading || typed === '')) {
            query.value = typed;
            toggled.clear();
        }
    });
    const view = computed(() => {
        if (query.value === '') {
            const open = new Set(expanded.value);
            return {
                rows: browseTreeSelect(index.value.roots, (branch) => open.has(branch)),
                matchCount: 0,
            };
        }
        const text = query.value;
        // Every indexed item comes from `items` or its descendants.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion -- ESLint does not resolve the generic type.
        const filter = props.filter;
        return searchTreeSelect(index.value, (item) => filter
            ? filter(item, text)
            : item.label.toLowerCase().includes(text.toLowerCase()), toggled);
    });
    function onToggle(payload) {
        if (query.value !== '') {
            toggled.set(payload.value, payload.expanded);
        }
        emit('toggle', payload);
    }
    function setExpanded(next) {
        // A search has its own open branches and leaves these as they are.
        if (query.value === '') {
            expanded.value = next;
        }
    }
    const openBranches = computed(() => {
        const open = [];
        for (const row of walkTreeSelectRows(view.value.rows)) {
            if (row.expanded)
                open.push(row.node.item.value);
        }
        return open;
    });
    function activate(target) {
        const node = index.value.byValue.get(target);
        if (!node || node.item.disabled || props.disabled)
            return;
        if (!props.leafOnly || !node.branch) {
            // Choosing the current item again only closes.
            if (target === value.value)
                select.close();
            else
                select.select(target);
            return;
        }
        const wasOpen = openBranches.value.includes(target);
        setExpanded(wasOpen
            ? expanded.value.filter((branch) => branch !== target)
            : [...expanded.value, target]);
        onToggle({ value: target, expanded: !wasOpen });
    }
    watch(isOpen, (open, wasOpen) => {
        if (open) {
            const hidden = [];
            for (let node = chosen.value?.parent; node; node = node.parent) {
                if (!expanded.value.includes(node.item.value)) {
                    hidden.push(node.item.value);
                }
            }
            if (hidden.length > 0)
                expanded.value = [...expanded.value, ...hidden];
        }
        else if (wasOpen && search.value !== '') {
            search.value = '';
        }
    }, { immediate: true });
    useNativeFormReset(() => formInput.value ?? triggerElement.value, select.applyFormReset);
    watch(formInput, select.syncFormValidity, { flush: 'post' });
    function onFormInputInvalid(event) {
        select.handleFormInputInvalid();
        triggerElement.value?.focus();
        event.preventDefault();
    }
    const triggerElement = shallowRef(null);
    // The parts render these slots, so they must render again with this component.
    // They pass the items of this component back to its own slots.
    const currentSlots = shallowRef(slots);
    onBeforeUpdate(() => {
        triggerRef(currentSlots);
    });
    provide(ghostTreeSelectContextKey, {
        isOpen,
        open: select.open,
        close: select.close,
        disabled: select.disabled,
        required: select.required,
        invalid: select.invalid,
        defaultTriggerId: select.triggerId,
        defaultContentId: select.contentId,
        contentId: shallowRef(null),
        triggerElement,
        triggerLabel: shallowRef({}),
        focusContent: shallowRef(null),
        value,
        chosen,
        chosenLabel,
        placeholder: computed(() => props.placeholder),
        messages: allMessages,
        searchable: computed(() => props.searchable),
        search,
        query: computed(() => query.value),
        loading: computed(() => props.loading),
        rows: computed(() => view.value.rows),
        matchCount: computed(() => view.value.matchCount),
        openBranches,
        setExpanded,
        onToggle,
        activate,
        slots: () => currentSlots.value,
    });
    let __VLS_exposed;
    defineExpose({
        focus(options) {
            triggerElement.value?.focus(options);
        },
    });
    const __VLS_defaults = {
        modelValue: undefined,
        open: undefined,
        defaultOpen: false,
        expanded: undefined,
        defaultExpanded: () => [],
        search: undefined,
        defaultSearch: '',
        searchable: true,
        filter: undefined,
        leafOnly: false,
        loading: false,
        placeholder: undefined,
        disabled: false,
        required: false,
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
        __VLS_withDotValue(formInputProps, {});
        const __VLS_1 = __VLS_asFunctionalSlot(slots['default']);
        __VLS_1({});
        if (formInputProps.value.name !== undefined) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onKeydown: () => { } },
                ...{ onBeforeinput: () => { } },
                ...{ onPaste: () => { } },
                ...{ onInvalid: (onFormInputInvalid) },
                ref: "formInput",
                ...(formInputProps.value),
            });
        }
        // @ts-ignore
        [formInputProps, formInputProps,];
        return {};
    };
    void [__VLS_template];
    return {};
})()) => ({}));
export default {};
