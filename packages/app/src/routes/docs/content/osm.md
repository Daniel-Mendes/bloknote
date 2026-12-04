# OpenStreetMap integration

Bloknote queries and edits climbing features using standard OpenStreetMap tagging conventions (`sport=climbing`).

## Feature hierarchy

- `climbing=area` — Multi-sector climbing areas or regions containing crags or sub-areas.
- `climbing=crag` — Individual crags or cliffs containing routes (via `type=site` relations).
- `climbing=route_bottom` / `route_top` / `route` — Individual pitches or boulders.
- `leisure=sports_centre` + `sport=climbing` — Indoor climbing gyms.
- `highway=via_ferrata` — Via ferrata routes (fixed-cable alpine routes), shown as a dedicated route style.

## Editing & changesets

When signed in with OpenStreetMap (OAuth2), edits you make—renaming features, setting grades, normalizing
lengths, dragging route markers, reordering relation members, or dragging routes into sectors—are batched into
an undoable local changeset. If you drag loose routes into a crag mapped as a single node or way, Bloknote
automatically promotes it into a `type=site` relation so membership persists cleanly to OSM.
