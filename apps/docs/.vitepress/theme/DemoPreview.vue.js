import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, } from 'vue';
import { GhostButton } from '@ghostvue/themes';
import { useGhostClipboard } from '@ghostvue/vue';
import CopyCodeIcon from './CopyCodeIcon.vue';
import DemoXrayLayer from './DemoXrayLayer.vue';
import { DEMO_COPY_STATUS_MS, DEMO_PREVIEW_MIN_WIDTH, DEMO_PREVIEW_PRESETS, describePreviewWidth, resolvePreviewWidth, } from './demo-preview-controls';
const { defineProps, defineSlots, } = {};
const props = defineProps();
const slots = defineSlots();
const uid = useId();
const sourceRegionId = `ghost-example-source-${uid}`;
const sourceToggleId = `ghost-example-source-toggle-${uid}`;
const widthRegionId = `ghost-example-width-${uid}`;
const widthToggleId = `ghost-example-width-toggle-${uid}`;
const widthLegendId = `ghost-example-width-legend-${uid}`;
const widthReportId = `ghost-example-width-report-${uid}`;
const widthRadioName = `ghost-example-width-${uid}`;
const sourceRegion = useTemplateRef('sourceRegion');
const widthRegion = useTemplateRef('widthRegion');
const preview = useTemplateRef('preview');
const stage = useTemplateRef('stage');
/*
 * Collapsed by default so the live demo leads and the code stays secondary.
 * The state lives on the frame, not the demo, and the region uses `v-show`,
 * so toggling never remounts or resets the preview and the highlighted markup
 * stays in the SSR output.
 */
const sourceOpen = ref(false);
const widthOpen = ref(false);
/**
 * Hiding a region that holds focus would drop focus to `<body>`. Collapsing
 * from the keyboard means focus is already on the toggle, but a pointer click
 * in Safari does not move focus to the button, so focus can still be inside
 * the region (on Copy in the source strip, for example). Send it to the
 * toggle that collapsed the region.
 */
function collapseKeepingFocus(region, toggleId) {
    if (region?.contains(document.activeElement)) {
        document.getElementById(toggleId)?.focus();
    }
}
function toggleSource() {
    if (sourceOpen.value)
        collapseKeepingFocus(sourceRegion.value, sourceToggleId);
    sourceOpen.value = !sourceOpen.value;
}
function toggleWidth() {
    if (widthOpen.value)
        collapseKeepingFocus(widthRegion.value, widthToggleId);
    widthOpen.value = !widthOpen.value;
}
/*
 * X-ray: fade the demo and outline its `[data-part]` structure. Off on first
 * render (and in SSR), so the overlay and its observers only exist for frames
 * a reader switches on. The demo stays mounted and interactive either way.
 */
const xrayOn = ref(false);
/*
 * Preview width. This narrows the demo canvas only: it is not viewport or
 * device emulation, so media queries still see the real window. Demos that
 * want to react query a container of their own instead. The setting
 * persists while the band is collapsed so collapsing never moves the demo.
 */
const requestedWidth = ref('auto');
/** Canvas content width; `undefined` until measured on the client. */
const availableWidth = ref();
const appliedWidth = computed(() => resolvePreviewWidth(requestedWidth.value, availableWidth.value));
const widthReport = computed(() => describePreviewWidth(requestedWidth.value, availableWidth.value));
/*
 * The range tops out at the measured canvas so every stop is reachable. The
 * 1200 fallback only covers SSR and an unmeasured (hidden) frame; CSS `min()`
 * still caps whatever it requests.
 */
const rangeMax = computed(() => Math.max(DEMO_PREVIEW_MIN_WIDTH, availableWidth.value ?? 1200));
const rangeValue = computed(() => appliedWidth.value ?? rangeMax.value);
function onRangeInput(event) {
    if (event.target instanceof HTMLInputElement) {
        requestedWidth.value = Number(event.target.value);
    }
}
let resizeObserver;
function measureAvailableWidth() {
    const element = preview.value;
    if (!element)
        return;
    const style = getComputedStyle(element);
    const width = Math.floor(element.clientWidth -
        (Number.parseFloat(style.paddingInlineStart) || 0) -
        (Number.parseFloat(style.paddingInlineEnd) || 0));
    // A frame inside a hidden ancestor (collapsed tab, `display: none`)
    // measures 0; treat that as unknown rather than reporting a 0px cap.
    availableWidth.value = width > 0 ? width : undefined;
}
onMounted(() => {
    measureAvailableWidth();
    // Absent in old browsers and jsdom; the CSS cap still applies without it.
    if (typeof ResizeObserver === 'function' && preview.value) {
        resizeObserver = new ResizeObserver(measureAvailableWidth);
        resizeObserver.observe(preview.value);
    }
});
/*
 * Copy lives in the source strip, the same place as a plain fence's copy
 * control, so it only copies code the reader can see. Success and failure go
 * through one polite live region so they are announced without moving focus.
 * The button label stays constant so its name does not change under the
 * pointer. useGhostClipboard owns the state, the timer, the keyed
 * announcement and the latest-request rule (a permission prompt can hold
 * one write back, and an older write that settles late must not replace a
 * newer result); this frame adds its own select-the-source fallback.
 */
const { state: copyState, announcement: copyAnnouncement, liveRegionProps: copyLiveRegionProps, copy: copyText, } = useGhostClipboard({
    copiedDuration: DEMO_COPY_STATUS_MS,
    messages: {
        copied: 'Copied',
        failed: 'Copy failed. The source is selected below; press Ctrl+C or ⌘C.',
    },
});
/**
 * The rendered code. Its text is the example file: Shiki only wraps it in
 * spans, and VitePress drops nothing but the trailing newline. Reading it here
 * means the page never downloads the source a second time, Copy works even
 * when the demo's own chunk did not load, and the text is ready inside the
 * click, which Safari requires for a clipboard write.
 */
function sourceCode() {
    return (sourceRegion.value?.querySelector('pre code') ??
        sourceRegion.value);
}
/** The example file, with the trailing newline that VitePress drops. */
function readSource() {
    return `${sourceCode()?.textContent ?? ''}\n`;
}
/**
 * Without a clipboard (insecure origin, denied permission, embedded frame),
 * select the source text so Ctrl/Cmd+C still works. Copy sits inside the
 * open source, so opening it is only a guard for a programmatic click.
 */
async function revealSourceForManualCopy() {
    sourceOpen.value = true;
    await nextTick();
    const target = sourceCode();
    const selection = window.getSelection();
    if (!target || !selection)
        return;
    const range = document.createRange();
    range.selectNodeContents(target);
    selection.removeAllRanges();
    selection.addRange(range);
}
/*
 * The clipboard state only says the latest write failed, not which one this
 * is, so the frame keeps its own request counter: an older failure that
 * settles after a newer write must not reopen the source or replace the
 * reader's selection.
 */
let copyRequest = 0;
function copySource() {
    const request = ++copyRequest;
    // No await before the write, so it stays inside the click.
    void copyText(readSource()).then(async (copied) => {
        if (!copied && request === copyRequest) {
            await revealSourceForManualCopy();
        }
    });
}
onBeforeUnmount(() => {
    resizeObserver?.disconnect();
});
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    __VLS_withDotValue(xrayOn, {});
    __VLS_withDotValue(sourceOpen, {});
    __VLS_withDotValue(widthOpen, {});
    __VLS_withDotValue(requestedWidth, {});
    __VLS_withDotValue(appliedWidth, {});
    __VLS_withDotValue(copyState, {});
    __VLS_withDotValue(copyAnnouncement, {});
    __VLS_asFunctionalElement1(__VLS_intrinsics.figure, __VLS_intrinsics.figure)({
        ...{ class: "ghost-example" },
        'data-example-layer': (props.layer),
        'data-xray': (xrayOn.value ? '' : undefined),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.figcaption, __VLS_intrinsics.figcaption)({
        ...{ class: "ghost-example__header" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__header']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__intro" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__intro']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__heading" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__heading']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "ghost-example__title" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__title']} */ ;
    (__VLS_ctx.title);
    if (__VLS_ctx.layer === 'headless') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ghost-example__badge" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__badge']} */ ;
    }
    if (__VLS_ctx.description) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "ghost-example__description" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__description']} */ ;
        (__VLS_ctx.description);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__toolbar" },
        role: "group",
        'aria-label': (`${__VLS_ctx.title} actions`),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__toolbar']} */ ;
    if (slots.source) {
        let __VLS_0;
        /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
        GhostButton;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
            // @ts-ignore
            ...{ 'onClick': {} }, id: (__VLS_unwrap(sourceToggleId, {})), ...{ class: "ghost-example__toggle" }, type: "button", size: "sm", variant: "ghost", tone: "neutral", 'aria-expanded': (sourceOpen.value ? 'true' : 'false'), 'aria-controls': (__VLS_unwrap(sourceRegionId, {})), 'aria-label': (`${__VLS_ctx.title} source code`),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onClick': {} },
            id: (__VLS_unwrap(sourceToggleId, {})),
            ...{ class: "ghost-example__toggle" },
            type: "button",
            size: "sm",
            variant: "ghost",
            tone: "neutral",
            'aria-expanded': (sourceOpen.value ? 'true' : 'false'),
            'aria-controls': (__VLS_unwrap(sourceRegionId, {})),
            'aria-label': (`${__VLS_ctx.title} source code`),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.click} */
            onClick: (toggleSource),
        };
        void __VLS_6;
        /** @type {__VLS_StyleScopedClasses['ghost-example__toggle']} */ ;
        var __VLS_3;
        var __VLS_4;
        const { default: __VLS_7 } = __VLS_nonNull(__VLS_3.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            ...{ class: "ghost-example__chevron" },
            'aria-hidden': "true",
            viewBox: "0 0 16 16",
            width: "12",
            height: "12",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__chevron']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M6 3.5 10.5 8 6 12.5",
            fill: "none",
            stroke: "currentColor",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
            'stroke-width': "1.75",
        });
        // @ts-ignore
        [xrayOn, title, title, title, layer, description, description, sourceToggleId, sourceOpen, sourceRegionId,];
    }
    let __VLS_8;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_9 = __VLS_asFunctionalComponent1(__VLS_8, new __VLS_8({
        // @ts-ignore
        ...{ 'onClick': {} }, ...{ class: "ghost-example__toggle ghost-example__xray-toggle" }, type: "button", size: "sm", variant: "ghost", tone: "neutral", 'aria-pressed': (xrayOn.value ? 'true' : 'false'), 'aria-label': (`${__VLS_ctx.title} X-ray`),
    }));
    const __VLS_10 = __VLS_9({
        ...{ 'onClick': {} },
        ...{ class: "ghost-example__toggle ghost-example__xray-toggle" },
        type: "button",
        size: "sm",
        variant: "ghost",
        tone: "neutral",
        'aria-pressed': (xrayOn.value ? 'true' : 'false'),
        'aria-label': (`${__VLS_ctx.title} X-ray`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_9));
    let __VLS_13;
    const __VLS_14 = {
        /** @type {typeof __VLS_13.click} */
        onClick: (...[$event]) => {
            void $event;
            return (xrayOn.value = !xrayOn.value);
            // @ts-ignore
            [xrayOn, xrayOn, xrayOn, title,];
        },
    };
    void __VLS_14;
    /** @type {__VLS_StyleScopedClasses['ghost-example__toggle']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost-example__xray-toggle']} */ ;
    var __VLS_11;
    var __VLS_12;
    const { default: __VLS_15 } = __VLS_nonNull(__VLS_11.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "ghost-example__xray-icon" },
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
        width: "12",
        height: "12",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__xray-icon']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: "2",
        y: "2",
        width: "12",
        height: "12",
        rx: "1.5",
        fill: "none",
        stroke: "currentColor",
        'stroke-dasharray': "2.5 2",
        'stroke-width': "1.5",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
        x: "5",
        y: "5",
        width: "6",
        height: "6",
        rx: "1",
        fill: "currentColor",
    });
    // @ts-ignore
    [];
    let __VLS_16;
    /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
    GhostButton;
    // @ts-ignore
    const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new __VLS_16({
        // @ts-ignore
        ...{ 'onClick': {} }, id: (__VLS_unwrap(widthToggleId, {})), ...{ class: "ghost-example__toggle" }, type: "button", size: "sm", variant: "ghost", tone: "neutral", 'aria-expanded': (widthOpen.value ? 'true' : 'false'), 'aria-controls': (__VLS_unwrap(widthRegionId, {})), 'aria-label': (`${__VLS_ctx.title} preview width`),
    }));
    const __VLS_18 = __VLS_17({
        ...{ 'onClick': {} },
        id: (__VLS_unwrap(widthToggleId, {})),
        ...{ class: "ghost-example__toggle" },
        type: "button",
        size: "sm",
        variant: "ghost",
        tone: "neutral",
        'aria-expanded': (widthOpen.value ? 'true' : 'false'),
        'aria-controls': (__VLS_unwrap(widthRegionId, {})),
        'aria-label': (`${__VLS_ctx.title} preview width`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_17));
    let __VLS_21;
    const __VLS_22 = {
        /** @type {typeof __VLS_21.click} */
        onClick: (toggleWidth),
    };
    void __VLS_22;
    /** @type {__VLS_StyleScopedClasses['ghost-example__toggle']} */ ;
    var __VLS_19;
    var __VLS_20;
    const { default: __VLS_23 } = __VLS_nonNull(__VLS_19.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "ghost-example__chevron" },
        'aria-hidden': "true",
        viewBox: "0 0 16 16",
        width: "12",
        height: "12",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__chevron']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
        d: "M6 3.5 10.5 8 6 12.5",
        fill: "none",
        stroke: "currentColor",
        'stroke-linecap': "round",
        'stroke-linejoin': "round",
        'stroke-width': "1.75",
    });
    // @ts-ignore
    [title, widthToggleId, widthOpen, widthRegionId,];
    const __VLS_25 = __VLS_asFunctionalSlot(slots.actions);
    __VLS_25({});
    if (slots.controls) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "ghost-example__controls" },
            role: "group",
            'aria-label': (`${__VLS_ctx.title} controls`),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__controls']} */ ;
        const __VLS_27 = __VLS_asFunctionalSlot(slots.controls);
        __VLS_27({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({
        id: (__VLS_unwrap(widthRegionId, {})),
        ref: "widthRegion",
        ...{ class: "ghost-example__width" },
        'data-testid': "ghost-example-width",
        'aria-labelledby': (__VLS_unwrap(widthLegendId, {})),
    });
    const __VLS_28 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_28(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (widthOpen.value), }, ...__VLS_directiveHookArgsRest(__VLS_28));
    /** @type {__VLS_StyleScopedClasses['ghost-example__width']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({
        id: (__VLS_unwrap(widthLegendId, {})),
        ...{ class: "ghost-example__width-legend" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__width-legend']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__width-presets" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__width-presets']} */ ;
    const __VLS_29 = __VLS_tryAsConstant((__VLS_unwrap(DEMO_PREVIEW_PRESETS, {})));
    for (const [preset] of __VLS_vFor(__VLS_nonNull(__VLS_29))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            key: (preset),
            ...{ class: "ghost-example__width-preset" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__width-preset']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ...{ onChange: (...[$event]) => {
                    void $event;
                    return (requestedWidth.value = preset);
                    // @ts-ignore
                    [title, widthOpen, widthRegionId, widthLegendId, widthLegendId, DEMO_PREVIEW_PRESETS, requestedWidth,];
                } },
            ...{ class: "ghost-example__width-radio" },
            type: "radio",
            name: (__VLS_unwrap(widthRadioName, {})),
            value: (preset),
            checked: (requestedWidth.value === preset),
            'aria-describedby': (__VLS_unwrap(widthReportId, {})),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__width-radio']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (preset === 'auto' ? 'Auto' : preset);
        // @ts-ignore
        [requestedWidth, widthRadioName, widthReportId,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...{ onInput: (onRangeInput) },
        ...{ class: "ghost-example__width-range" },
        type: "range",
        min: (__VLS_unwrap(DEMO_PREVIEW_MIN_WIDTH, {})),
        max: (__VLS_unwrap(rangeMax, {})),
        step: "1",
        value: (__VLS_unwrap(rangeValue, {})),
        'aria-labelledby': (__VLS_unwrap(widthLegendId, {})),
        'aria-valuetext': (`${String(__VLS_unwrap(rangeValue, {}))} pixels`),
        'aria-describedby': (__VLS_unwrap(widthReportId, {})),
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__width-range']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        id: (__VLS_unwrap(widthReportId, {})),
        ...{ class: "ghost-example__width-report" },
        'data-testid': "ghost-example-width-report",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__width-report']} */ ;
    (__VLS_unwrap(widthReport, {}));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "preview",
        ...{ class: "ghost-example__preview" },
        'data-testid': "ghost-example-preview",
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__preview']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "ghost-example__viewport" },
        'data-testid': "ghost-example-viewport",
        'data-constrained': (appliedWidth.value === undefined ? undefined : ''),
        ...{ style: (requestedWidth.value === 'auto'
                ? undefined
                : { '--_demo-preview-width': `${String(requestedWidth.value)}px` }) },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__viewport']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "stage",
        ...{ class: "ghost-example__stage" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost-example__stage']} */ ;
    const __VLS_31 = __VLS_asFunctionalSlot(slots['default']);
    __VLS_31({});
    if (xrayOn.value) {
        const __VLS_32 = DemoXrayLayer;
        // @ts-ignore
        const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new __VLS_32({
            // @ts-ignore
            target: (__VLS_unwrap(stage, {})),
        }));
        const __VLS_34 = __VLS_33({
            target: (__VLS_unwrap(stage, {})),
        }, ...__VLS_functionalComponentArgsRest(__VLS_33));
    }
    if (slots.source) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            id: (__VLS_unwrap(sourceRegionId, {})),
            ref: "sourceRegion",
            ...{ class: "ghost-example__source" },
            'data-testid': "ghost-example-source",
            role: "region",
            'aria-label': (`${__VLS_ctx.title} source`),
        });
        const __VLS_37 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
        __VLS_37(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (sourceOpen.value), }, ...__VLS_directiveHookArgsRest(__VLS_37));
        /** @type {__VLS_StyleScopedClasses['ghost-example__source']} */ ;
        const __VLS_39 = __VLS_asFunctionalSlot(slots['source-note']);
        __VLS_39({
            readSource: (readSource),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "ghost-example__source-strip" },
            'data-testid': "ghost-example-source-strip",
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__source-strip']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ghost-example__source-label" },
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__source-label']} */ ;
        (__VLS_ctx.sourceLabel ?? 'vue');
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (copySource) },
            ...{ class: "ghost-example__copy" },
            type: "button",
            'aria-label': (`Copy ${__VLS_ctx.title} source`),
            'data-copied': (copyState.value === 'copied' ? '' : undefined),
            'data-state': (copyState.value),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__copy']} */ ;
        const __VLS_40 = CopyCodeIcon;
        // @ts-ignore
        const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new __VLS_40({
        // @ts-ignore
        }));
        const __VLS_42 = __VLS_41({}, ...__VLS_functionalComponentArgsRest(__VLS_41));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "ghost-example__copy-status" },
            ...(__VLS_unwrap(copyLiveRegionProps, {})),
            'data-state': (copyState.value),
        });
        /** @type {__VLS_StyleScopedClasses['ghost-example__copy-status']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (copyAnnouncement.value.key),
        });
        (copyAnnouncement.value.text);
        const __VLS_46 = __VLS_asFunctionalSlot(slots.source);
        __VLS_46({});
    }
    // @ts-ignore
    [xrayOn, title, title, sourceOpen, sourceRegionId, widthLegendId, requestedWidth, requestedWidth, widthReportId, widthReportId, DEMO_PREVIEW_MIN_WIDTH, rangeMax, rangeValue, rangeValue, widthReport, appliedWidth, stage, sourceLabel, copyState, copyState, copyState, copyLiveRegionProps, copyAnnouncement, copyAnnouncement,];
    return {};
};
void [__VLS_template];
const __VLS_base = (await import('vue')).defineComponent({
    __typeProps: {},
});
const __VLS_export = {};
export default {};
