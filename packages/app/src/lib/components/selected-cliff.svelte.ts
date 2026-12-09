/**
 * Key of the cliff selected on the map (`cliff/n123` point, `cliff/w123` line or `rock/w-4`
 * boulder), shared between the map and the sidebar actions (issue #473 feedback)
 */
export const cliffSelection = $state.raw({ key: undefined as string | undefined });

export function setSelectedCliff(key: string | undefined) {
  cliffSelection.key = key;
}
