/*
 * Types of the query expression model
 * (docs/components/query-builder-spec.md §Field schema, §Expression, §Draft,
 * §Validation). They follow the approved spec verbatim.
 *
 * The serialized expression is a durable contract: apps persist it. Renaming
 * an operator, changing a value shape or changing the reference semantics is
 * a breaking change (spec §Compatibility and release impact).
 */
export {};
