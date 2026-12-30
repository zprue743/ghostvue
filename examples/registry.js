import { ghostExamples as generatedGhostExamples } from './.registries/examples-catalog.generated';
export const ghostExamples = generatedGhostExamples;
export function isGhostExampleId(value) {
    return ghostExamples.some((example) => example.id === value);
}
export function ghostExampleById(id) {
    return ghostExamples.find((example) => example.id === id);
}
/** Relative path from the repository root. */
export function ghostExampleSourcePath(id) {
    return `examples/${id}.vue`;
}
