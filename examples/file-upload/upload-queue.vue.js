import { computed, nextTick, onBeforeUnmount, reactive, shallowRef, watch, } from 'vue';
import { GhostButton, GhostFileUpload, GhostFileUploadItem, GhostFileUploadItemRemove, GhostFileUploadList, GhostFileUploadTrigger, GhostProgress, } from '@ghostvue/themes';
const MAX_PARALLEL = 2;
const files = shallowRef([
    new File(['logo'], 'logo.svg', { type: 'image/svg+xml' }),
    new File(['report'], 'report.pdf', { type: 'application/pdf' }),
    new File(['photo'], 'photo.png', { type: 'image/png' }),
]);
const earlier = ['done', 'failed', 'canceled'];
const uploads = reactive(new Map(files.value.map((file, index) => [
    file,
    { status: earlier[index] ?? 'waiting', percent: 0 },
])));
/**
 * Stands in for your request. It takes two seconds and fails when the browser is
 * offline. It has no way to stop, so it keeps reporting after a cancel, and the
 * queue has to ignore that. A real request also ends when `signal` aborts.
 */
function send(_file, _signal, onProgress) {
    return new Promise((resolve, reject) => {
        let percent = 0;
        const timer = setInterval(() => {
            percent += 10;
            onProgress(percent);
            if (percent < 100)
                return;
            clearInterval(timer);
            if (navigator.onLine)
                resolve();
            else
                reject(new Error('Offline'));
        }, 200);
    });
}
async function start(file, upload) {
    const stop = new AbortController();
    Object.assign(upload, { status: 'uploading', percent: 0, stop });
    let status = 'done';
    try {
        await send(file, stop.signal, (percent) => {
            if (!stop.signal.aborted)
                upload.percent = percent;
        });
    }
    catch {
        status = 'failed';
    }
    // Canceled, removed or tried again since: this answer is about an old try.
    if (stop.signal.aborted)
        return;
    const focused = document.activeElement;
    const item = focused?.closest('li');
    upload.status = status;
    startNext();
    await nextTick();
    // Cancel goes away when its file is done. If it had the focus, Remove gets it.
    if (focused && !focused.isConnected) {
        item?.querySelector('[data-part="item-remove"]')?.focus();
    }
}
function startNext() {
    const all = [...uploads];
    let running = all.filter(([, { status }]) => status === 'uploading').length;
    for (const [file, upload] of all) {
        if (running >= MAX_PARALLEL)
            return;
        if (upload.status !== 'waiting')
            continue;
        running += 1;
        void start(file, upload);
    }
}
function uploadOf(file) {
    return uploads.get(file) ?? { status: 'waiting', percent: 0 };
}
function canCancel(file) {
    return ['waiting', 'uploading'].includes(uploadOf(file).status);
}
function cancelOrRetry(file) {
    const upload = uploadOf(file);
    if (canCancel(file)) {
        upload.stop?.abort();
        upload.status = 'canceled';
    }
    else {
        upload.status = 'waiting';
    }
    startNext();
}
watch(files, (list) => {
    for (const [file, upload] of [...uploads]) {
        if (list.includes(file))
            continue;
        upload.stop?.abort();
        uploads.delete(file);
    }
    for (const file of list) {
        if (!uploads.has(file))
            uploads.set(file, { status: 'waiting', percent: 0 });
    }
    startNext();
});
onBeforeUnmount(() => {
    for (const upload of uploads.values())
        upload.stop?.abort();
});
const summary = computed(() => {
    const all = [...uploads];
    const done = all.filter(([, { status }]) => status === 'done').length;
    const failed = all.filter(([, { status }]) => status === 'failed');
    const names = failed.map(([file]) => file.name).join(', ');
    return `${String(done)} of ${String(all.length)} files uploaded.${names && ` Failed: ${names}.`}`;
});
function statusText(file) {
    const { status, percent } = uploadOf(file);
    return {
        waiting: 'Waiting',
        uploading: `Uploading, ${String(percent)}%`,
        done: 'Uploaded',
        failed: 'Failed. Check your connection.',
        canceled: 'Canceled',
    }[status];
}
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    let __VLS_0;
    /** @ts-ignore @type { | typeof GhostFileUpload | typeof GhostFileUpload} */
    GhostFileUpload;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new __VLS_0({
        // @ts-ignore
        modelValue: (__VLS_unwrap(files, {})), ...{ class: "upload-queue" },
    }));
    const __VLS_2 = __VLS_1({
        modelValue: (__VLS_unwrap(files, {})),
        ...{ class: "upload-queue" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['upload-queue']} */ ;
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ entries }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof GhostFileUploadTrigger | typeof GhostFileUploadTrigger} */
        GhostFileUploadTrigger;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new __VLS_6({
        // @ts-ignore
        }));
        const __VLS_8 = __VLS_7({}, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        // @ts-ignore
        [files,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "upload-queue__summary" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['upload-queue__summary']} */ ;
        (__VLS_unwrap(summary, {}));
        let __VLS_12;
        /** @ts-ignore @type { | typeof GhostFileUploadList | typeof GhostFileUploadList} */
        GhostFileUploadList;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new __VLS_12({
            // @ts-ignore
            'aria-label': "Uploads",
        }));
        const __VLS_14 = __VLS_13({
            'aria-label': "Uploads",
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        var __VLS_15;
        const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
        const __VLS_18 = __VLS_tryAsConstant((entries));
        for (const [{ id, file }] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
            let __VLS_19;
            /** @ts-ignore @type { | typeof GhostFileUploadItem | typeof GhostFileUploadItem} */
            GhostFileUploadItem;
            // @ts-ignore
            const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new __VLS_19({
                // @ts-ignore
                key: (id), file: (file), ...{ class: "upload-queue__item" },
            }));
            const __VLS_21 = __VLS_20({
                key: (id),
                file: (file),
                ...{ class: "upload-queue__item" },
            }, ...__VLS_functionalComponentArgsRest(__VLS_20));
            /** @type {__VLS_StyleScopedClasses['upload-queue__item']} */ ;
            var __VLS_22;
            const { default: __VLS_24 } = __VLS_nonNull(__VLS_22.slots);
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "upload-queue__file" },
            });
            /** @type {__VLS_StyleScopedClasses['upload-queue__file']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (file.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "upload-queue__status" },
            });
            /** @type {__VLS_StyleScopedClasses['upload-queue__status']} */ ;
            (statusText(file));
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "upload-queue__bar" },
            });
            /** @type {__VLS_StyleScopedClasses['upload-queue__bar']} */ ;
            if (uploadOf(file).status === 'uploading') {
                let __VLS_25;
                /** @ts-ignore @type { | typeof GhostProgress} */
                GhostProgress;
                // @ts-ignore
                const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new __VLS_25({
                    // @ts-ignore
                    size: "sm", label: (`Uploading ${file.name}`), value: (uploadOf(file).percent),
                }));
                const __VLS_27 = __VLS_26({
                    size: "sm",
                    label: (`Uploading ${file.name}`),
                    value: (uploadOf(file).percent),
                }, ...__VLS_functionalComponentArgsRest(__VLS_26));
            }
            if (uploadOf(file).status !== 'done') {
                let __VLS_30;
                /** @ts-ignore @type { | typeof GhostButton | typeof GhostButton} */
                GhostButton;
                // @ts-ignore
                const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new __VLS_30({
                    // @ts-ignore
                    ...{ 'onClick': {} }, size: "sm", variant: "outline", tone: "neutral", 'aria-label': (`${canCancel(file) ? 'Cancel' : 'Retry'} ${file.name}`),
                }));
                const __VLS_32 = __VLS_31({
                    ...{ 'onClick': {} },
                    size: "sm",
                    variant: "outline",
                    tone: "neutral",
                    'aria-label': (`${canCancel(file) ? 'Cancel' : 'Retry'} ${file.name}`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_31));
                let __VLS_35;
                const __VLS_36 = {
                    /** @type {typeof __VLS_35.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!(uploadOf(file).status !== 'done'))
                            throw 0;
                        return (cancelOrRetry(file));
                        // @ts-ignore
                        [summary,];
                    },
                };
                void __VLS_36;
                var __VLS_33;
                var __VLS_34;
                const { default: __VLS_37 } = __VLS_nonNull(__VLS_33.slots);
                (canCancel(file) ? 'Cancel' : 'Retry');
                // @ts-ignore
                [];
            }
            let __VLS_38;
            /** @ts-ignore @type { | typeof GhostFileUploadItemRemove | typeof GhostFileUploadItemRemove} */
            GhostFileUploadItemRemove;
            // @ts-ignore
            const __VLS_39 = __VLS_asFunctionalComponent1(__VLS_38, new __VLS_38({
            // @ts-ignore
            }));
            const __VLS_40 = __VLS_39({}, ...__VLS_functionalComponentArgsRest(__VLS_39));
            var __VLS_41;
            const { default: __VLS_43 } = __VLS_nonNull(__VLS_41.slots);
            // @ts-ignore
            [];
            // @ts-ignore
            [];
            // @ts-ignore
            [];
        }
        // @ts-ignore
        [];
        // @ts-ignore
        [];
    }
    // @ts-ignore
    [];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
