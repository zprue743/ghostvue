/** Starts the generator, which the browser downloads now. */
export function startThemeWorker() {
    const worker = new Worker(new URL('./theme.worker.ts', import.meta.url), {
        type: 'module',
    });
    // An answer does not say which question it is for, but they keep their order.
    const waiting = [];
    let broken;
    worker.onmessage = ({ data }) => {
        waiting.shift()?.(data);
    };
    worker.onerror = () => {
        const message = 'The theme generator did not start. Check your connection and reload the page. Your settings are saved.';
        broken = { failures: [{ kind: 'value', input: '', message }] };
        for (const resolve of waiting.splice(0))
            resolve(broken);
    };
    return {
        generate: (settings) => new Promise((resolve) => {
            if (broken) {
                resolve(broken);
                return;
            }
            waiting.push(resolve);
            worker.postMessage(settings);
        }),
        stop: () => {
            worker.terminate();
        },
    };
}
