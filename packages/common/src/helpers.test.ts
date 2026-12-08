import { expect, test } from "bun:test";
import { getAtUriRecordCreatedAt } from "./helpers.ts";

test("extracts a record creation timestamp from a TID-keyed AT-URI", () => {
  expect(
    getAtUriRecordCreatedAt(
      "at://did:plc:lri6yn6y7crlvk477cdgaikd/org.bloknote.osm.rating/3n3u4ipgbfr2s",
    ),
  ).toBe("2026-12-04T15:34:41.022Z");
});

test("returns undefined for AT-URIs without a valid TID record key", () => {
  expect(
    getAtUriRecordCreatedAt("at://did:plc:example/app.record/record-key"),
  ).toBeUndefined();
  expect(
    getAtUriRecordCreatedAt("not-an-at-uri/3n3u4ipgbfr2s"),
  ).toBeUndefined();
  expect(
    getAtUriRecordCreatedAt(
      "at://did:plc:example/app.record/3n3u4ipgbfr2s/extra",
    ),
  ).toBeUndefined();
});
