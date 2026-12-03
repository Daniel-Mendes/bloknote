/**
 * Latest known total climb count per sector slug, shared across the children table rows so the
 * mini difficulty charts can be sized relative to the busiest sector (issue #373).
 */
export const sectorTotals = $state<Record<string, number>>({});