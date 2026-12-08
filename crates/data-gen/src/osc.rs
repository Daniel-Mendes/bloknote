//! OSM change file (.osc) parsing and application (osc.ts). Only what the replication updater
//! needs is kept: type, id, version and tags of created/modified elements, plus deletion markers.

use std::collections::{BTreeMap, HashMap};

use quick_xml::events::Event;
use quick_xml::Reader;

use crate::types::{el_key, el_version, key_of, Obj};

/// One element of an OSM change file: a full new version (create/modify) or a deletion marker.
#[derive(Clone)]
pub struct OscElement {
    pub kind: String,
    pub id: i64,
    pub version: i64,
    pub tags: BTreeMap<String, String>,
}

#[derive(Clone, Default)]
pub struct OscChanges {
    pub create: Vec<OscElement>,
    pub modify: Vec<OscElement>,
    pub remove: Vec<OscElement>,
}

fn push(changes: &mut OscChanges, action: &str, el: OscElement) {
    match action {
        "delete" => changes.remove.push(el),
        "modify" => changes.modify.push(el),
        _ => changes.create.push(el),
    }
}

/// Single-pass entity decoding of the five machine-generated entities, like the TS scanner.
fn unescape(value: &[u8]) -> String {
    let raw = String::from_utf8_lossy(value);
    if !raw.contains('&') {
        return raw.into_owned();
    }
    let mut out = String::with_capacity(raw.len());
    let mut rest: &str = &raw;
    loop {
        let Some(i) = rest.find('&') else {
            break;
        };
        out.push_str(&rest[..i]);
        let tail = &rest[i..];
        let (entity, len) = if tail.starts_with("&quot;") {
            ("\"", 6)
        } else if tail.starts_with("&apos;") {
            ("'", 6)
        } else if tail.starts_with("&lt;") {
            ("<", 4)
        } else if tail.starts_with("&gt;") {
            (">", 4)
        } else if tail.starts_with("&amp;") {
            ("&", 5)
        } else {
            ("&", 1)
        };
        out.push_str(entity);
        rest = &tail[len..];
    }
    out.push_str(rest);
    out
}

fn attr(e: &quick_xml::events::BytesStart<'_>, name: &[u8]) -> Option<String> {
    e.attributes()
        .flatten()
        .find(|a| a.key.as_ref() == name)
        .map(|a| unescape(&a.value))
}

/// Streaming variant: the daily planet diffs decompress to more than 2 GB, so they are parsed
/// straight from the gzip stream instead of materializing the XML in memory. Deleted elements
/// carry no children.
pub fn parse_osc_reader(reader: impl std::io::Read) -> OscChanges {
    let mut xml_reader = Reader::from_reader(std::io::BufReader::new(reader));
    let mut changes = OscChanges::default();
    let mut action: Option<String> = None;
    let mut element: Option<OscElement> = None;
    let mut buffer = Vec::new();
    loop {
        let event = match xml_reader.read_event_into(&mut buffer) {
            Ok(event) => event,
            Err(_) => break,
        };
        let (name, empty, start) = match &event {
            Event::Start(e) => (String::from_utf8_lossy(e.name().as_ref()).into_owned(), false, Some(e)),
            Event::Empty(e) => (String::from_utf8_lossy(e.name().as_ref()).into_owned(), true, Some(e)),
            Event::End(e) => {
                let name = String::from_utf8_lossy(e.name().as_ref()).into_owned();
                if let Some(el) = element.take() {
                    if name == el.kind {
                        push(&mut changes, action.as_deref().unwrap_or(""), el);
                    } else {
                        element = Some(el);
                    }
                } else if action.as_deref() == Some(name.as_str()) {
                    action = None;
                }
                continue;
            }
            Event::Eof => break,
            _ => continue,
        };
        let start = start.unwrap();
        if let Some(el) = element.as_mut() {
            // Children of a way/relation element: only tags matter for the selector
            if name == "tag" {
                if let (Some(k), Some(v)) = (attr(start, b"k"), attr(start, b"v")) {
                    el.tags.insert(k, v);
                }
            }
            continue;
        }
        if action.is_none() {
            if matches!(name.as_str(), "create" | "modify" | "delete") {
                action = Some(name);
            }
            continue;
        }
        if !matches!(name.as_str(), "node" | "way" | "relation") {
            continue;
        }
        let mut parsed =
            OscElement { kind: name, id: attr(start, b"id").and_then(|v| v.parse().ok()).unwrap_or(0), version: 0, tags: BTreeMap::new() };
        parsed.version = attr(start, b"version").and_then(|v| v.parse().ok()).unwrap_or(0);
        if empty {
            push(&mut changes, action.as_deref().unwrap_or(""), parsed);
        } else {
            element = Some(parsed);
        }
    }
    changes
}


/// Ordered element index of a raw cache (`type/id` keys), preserving the cache's element order the
/// way the TS `Map` does: deletions remove entries, re-added ones move to the end.
pub struct ElementIndex {
    slots: Vec<Option<Obj>>,
    lookup: HashMap<String, usize>,
}

impl ElementIndex {
    pub fn new(elements: Vec<Obj>) -> Self {
        let mut index = Self { slots: Vec::with_capacity(elements.len()), lookup: HashMap::new() };
        for el in elements {
            index.insert_end(el);
        }
        index
    }

    pub fn get(&self, key: &str) -> Option<&Obj> {
        self.lookup.get(key).and_then(|&i| self.slots[i].as_ref())
    }

    pub fn remove(&mut self, key: &str) {
        if let Some(i) = self.lookup.remove(key) {
            self.slots[i] = None;
        }
    }

    pub fn insert_end(&mut self, el: Obj) {
        let key = el_key(&el);
        let i = self.slots.len();
        self.slots.push(Some(el));
        self.lookup.insert(key, i);
    }

    pub fn into_elements(self) -> Vec<Obj> {
        self.slots.into_iter().flatten().collect()
    }
}

///
/// Folds parsed changes onto the element index of a raw cache, in order. Returns the changed
/// elements that match `selector` and now wait for a coordinate re-fetch from Overpass (.osc files
/// only carry node references), removing them from the index: they are re-added when the re-fetch
/// returns. Elements whose new tags no longer match are pruned, deletions are applied, and changes
/// older than the cached version (an already-applied diff) are skipped.
pub fn apply_osc(
    index: &mut ElementIndex,
    changes: &OscChanges,
    selector: &dyn Fn(&BTreeMap<String, String>) -> bool,
    refetch: &mut BTreeMap<String, OscElement>,
) {
    for changed in changes.create.iter().chain(changes.modify.iter()) {
        let key = key_of(&changed.kind, changed.id);
        if let Some(existing) = index.get(&key) {
            if el_version(existing) >= changed.version {
                continue;
            }
        }
        index.remove(&key);
        if selector(&changed.tags) {
            refetch.insert(key, changed.clone());
        }
    }
    for removed in &changes.remove {
        let key = key_of(&removed.kind, removed.id);
        if let Some(existing) = index.get(&key) {
            if el_version(existing) <= removed.version {
                index.remove(&key);
            }
        }
    }
}
