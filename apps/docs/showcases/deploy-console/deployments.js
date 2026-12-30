/**
 * Sample data for the Deploy console showcase. Names, channels, regions and
 * status words come from the Tideline demo world
 * (docs/contributing/demo-world.md). Nothing here talks to a network: every
 * action replaces records in memory.
 */
/**
 * Badge tone for each status, from the demo world's deployment table. Each
 * status keeps its own tone so Mono, where accent sits close to neutral, still
 * separates Queued from Building by the word itself.
 */
export const deploymentStatusTones = {
    Queued: 'neutral',
    Building: 'accent',
    Live: 'success',
    Failed: 'danger',
    'Rolled back': 'warning',
};
export const projects = [
    'checkout-api',
    'edge-gateway',
    'media-worker',
];
/** The workspace this console belongs to (the first demo-world customer). */
export const workspaceName = 'Northstar Studio';
/** Static settings per project, shown read-only on the Settings tab. */
export const projectSettings = {
    'checkout-api': {
        buildCommand: 'pnpm build',
        healthCheck: '/healthz',
        rollbackWindow: '24 hours',
    },
    'edge-gateway': {
        buildCommand: 'cargo build --release',
        healthCheck: '/status',
        rollbackWindow: '72 hours',
    },
    'media-worker': {
        buildCommand: 'go build ./cmd/worker',
        healthCheck: '/ready',
        rollbackWindow: '24 hours',
    },
};
function slotKey(project, channel, region) {
    return `${project}/${channel}/${region}`;
}
function deployment(fields) {
    return {
        ...fields,
        slot: slotKey(fields.project, fields.channel, fields.region),
        logs: fields.logs ?? [
            `Cloning ${fields.project} at ${fields.release.commit}`,
            `Building ${fields.release.version}`,
            `Starting ${fields.region} instances`,
            'Health check passed',
            `Serving ${fields.channel} traffic`,
        ],
    };
}
export const initialDeployments = [
    deployment({
        id: 'dep-3108',
        project: 'checkout-api',
        channel: 'production',
        region: 'us-east',
        release: { version: 'v2.14.0', commit: '8c41f2a' },
        previous: { version: 'v2.13.2', commit: '51d0e9b' },
        status: 'Live',
        author: 'Maya Okafor',
        started: 'Nov 18, 09:42',
    }),
    deployment({
        id: 'dep-3114',
        project: 'checkout-api',
        channel: 'staging',
        region: 'us-east',
        release: { version: 'v2.15.0', commit: 'c7e2a90' },
        status: 'Live',
        author: 'Daniel Reyes',
        started: 'Nov 18, 13:05',
    }),
    deployment({
        id: 'dep-3117',
        project: 'checkout-api',
        channel: 'preview',
        region: 'us-east',
        release: { version: 'v2.16.0-rc.1', commit: 'e13f4c2' },
        status: 'Failed',
        author: 'Priya Natarajan',
        started: 'Nov 18, 14:20',
        logs: [
            'Cloning checkout-api at e13f4c2',
            'Building v2.16.0-rc.1',
            'Starting us-east instances',
            'Health check failed: /healthz returned 503',
            'Deployment stopped',
        ],
    }),
    deployment({
        id: 'dep-3099',
        project: 'edge-gateway',
        channel: 'production',
        region: 'eu-west',
        release: { version: 'v1.8.3', commit: '4b9d7e1' },
        previous: { version: 'v1.8.2', commit: '2fa6c38' },
        status: 'Live',
        author: 'Tom Whitfield',
        started: 'Nov 17, 16:18',
    }),
    deployment({
        id: 'dep-3111',
        project: 'edge-gateway',
        channel: 'staging',
        region: 'eu-west',
        release: { version: 'v1.9.0', commit: '9e0b5d4' },
        status: 'Live',
        author: 'Elena Petrova',
        started: 'Nov 18, 10:31',
    }),
    deployment({
        id: 'dep-3102',
        project: 'media-worker',
        channel: 'production',
        region: 'us-east',
        release: { version: 'v0.9.4', commit: 'a1c8f05' },
        serving: { version: 'v0.9.3', commit: '7d2e6b1' },
        status: 'Rolled back',
        author: 'Sam Lindqvist',
        started: 'Nov 17, 18:02',
        logs: [
            'Cloning media-worker at a1c8f05',
            'Building v0.9.4',
            'Starting us-east instances',
            'Error rate above 2% for 5 minutes',
            'Rolled back to v0.9.3',
        ],
    }),
    deployment({
        id: 'dep-3118',
        project: 'media-worker',
        channel: 'staging',
        region: 'us-east',
        release: { version: 'v0.10.0', commit: 'f6a3d29' },
        status: 'Queued',
        author: 'Grace Liu',
        started: 'Nov 18, 14:35',
        logs: ['Waiting for a build runner'],
    }),
];
/** Next deployment id after the sample data, counting up like invoice ids. */
export function nextDeploymentId(deployments) {
    const highest = Math.max(...deployments.map((entry) => Number(entry.id.slice('dep-'.length))));
    return `dep-${String(highest + 1)}`;
}
/** Row and palette label: `production · us-east`. */
export function slotLabel(entry) {
    return `${entry.channel} · ${entry.region}`;
}
/** The staging slot a production slot is promoted from, in the same region. */
export function stagingFor(deployments, target) {
    return deployments.find((entry) => entry.project === target.project &&
        entry.channel === 'staging' &&
        entry.region === target.region);
}
/** The production slot a staging slot promotes to, in the same region. */
export function productionFor(deployments, source) {
    return deployments.find((entry) => entry.project === source.project &&
        entry.channel === 'production' &&
        entry.region === source.region);
}
/**
 * Whether `action` applies to `entry` now. Promote runs from a Live staging
 * slot whose release production does not already serve (a rolled-back
 * release can be promoted again); Roll back needs a
 * Live production slot with a previous release; Redeploy retries a Failed
 * deployment. Nothing runs while the slot is Building.
 */
export function canRun(deployments, entry, action) {
    if (entry.status === 'Building')
        return false;
    switch (action) {
        case 'promote': {
            if (entry.channel !== 'staging' || entry.status !== 'Live')
                return false;
            const target = productionFor(deployments, entry);
            return (target !== undefined &&
                target.status !== 'Building' &&
                // Compare with what production serves, not its latest record: after
                // a rollback the rolled-back release is still on the record but no
                // longer serving, so it can be promoted again.
                (target.serving ?? target.release).version !== entry.release.version);
        }
        case 'rollback':
            return (entry.channel === 'production' &&
                entry.status === 'Live' &&
                entry.previous !== undefined);
        case 'redeploy':
            return entry.status === 'Failed';
    }
}
