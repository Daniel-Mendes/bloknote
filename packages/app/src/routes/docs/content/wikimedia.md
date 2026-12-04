# Wikimedia Commons integration

Climbing topos and crag images are hosted on **Wikimedia Commons** and linked directly from OSM
elements using `wikimedia_commons` tags (e.g. `File:Example.jpg` or `Category:...`).

## Route line overlays

Route traces drawn in Bloknote's topo viewer are saved as normalized `0–1` coordinate paths in
`wikimedia_commons:path` (or `wikimedia_commons:N:path`) tags on the route feature,
keeping image files clean while rendering crisp interactive overlays directly in OSM data.

## Uploading photos

Bloknote uses Wikimedia Commons OAuth2 PKCE directly from your browser to upload photos with structured
`{{Information}}` templates and free-license declarations, then links the resulting
filename to the selected OSM climbing feature.
