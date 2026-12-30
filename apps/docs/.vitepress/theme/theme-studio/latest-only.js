/**
 * Runs one job at a time and skips the inputs that a newer one has replaced
 * meanwhile. The last input always gets its turn. `use` can take its time as
 * well: the next job waits until it is done.
 */
export function latestOnly(run, use) {
    let running = false;
    let waiting;
    async function start(input) {
        running = true;
        try {
            await use(await run(input), input);
        }
        finally {
            running = false;
            if (waiting) {
                const next = waiting.input;
                waiting = undefined;
                void start(next);
            }
        }
    }
    return (input) => {
        if (running)
            waiting = { input };
        else
            void start(input);
    };
}
