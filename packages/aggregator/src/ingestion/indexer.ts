import { Jetstream, LexIndexer } from "@bsky/jetstream";
import { org } from "@bloknote/common";

import { createSqliteCursorStore } from "../database/cursor-store";
import * as ratingsRepository from "../repositories/ratings";

export async function startIndexer() {
  const js = new Jetstream({
    service: "https://jetstream.us-east.bsky.network",
    apiKey: process.env.JETSTREAM_API_KEY,
  });

  const indexer = new LexIndexer().commit(org.bloknote.osm.rating, {
    put: async (event) => {
      await ratingsRepository.upsert({
        uri: event.uri,
        cid: event.cid,
        author: event.did,
        value: event.record,
      });
    },
    del: async (event) => {
      await ratingsRepository.remove(event.uri);
    },
  });

  const cursor = createSqliteCursorStore("osm-indexer");

  await js.runner(indexer).replay({ afterSeq: 0, cursor });
}
