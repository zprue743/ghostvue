/** The version of `@ghostvue/themes` whose generator this docs build contains. */
export interface StudioVersion {
  /** Such as `0.10.0`, or `0.10.0 with unreleased changes`. */
  label: string
  /** The version in `package.json`, which npm has. */
  released: string
  unreleased: boolean
}

/** What the page gets: VitePress puts the result of `load` in its place. */
export const data: StudioVersion

declare const loader: { watch: string[]; load: () => StudioVersion }
export default loader
