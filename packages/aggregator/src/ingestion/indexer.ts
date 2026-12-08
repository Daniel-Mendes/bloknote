import { Jetstream, LexIndexer } from "@bsky/jetstream";
import { org } from "@bloknote/common";

import { createSqliteCursorStore } from "../database/cursor-store";
import * as ratingsRepository from "../repositories/osm/ratings";
import * as commentsRepository from "../repositories/osm/comments";
import * as bookmarksRepository from "../repositories/osm/bookmarks";
import * as ticksRepository from "../repositories/osm/ticks";

export async function startIndexer() {
  const jetstreamUrl = process.env.JETSTREAM_URL;
  if (!jetstreamUrl) throw new Error("JETSTREAM_URL is not set");

  const js = new Jetstream({
    service: jetstreamUrl,
    apiKey: process.env.JETSTREAM_API_KEY,
  });

  const indexer = new LexIndexer()
    .commit(org.bloknote.osm.rating, {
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
    })
    .commit(org.bloknote.osm.comment, {
      put: async (event) => {
        await commentsRepository.upsert({
          uri: event.uri,
          cid: event.cid,
          author: event.did,
          value: event.record,
        });
      },
      del: async (event) => {
        await commentsRepository.remove(event.uri);
      },
    })
    .commit(org.bloknote.osm.bookmark, {
      put: async (event) => {
        await bookmarksRepository.upsert({
          uri: event.uri,
          cid: event.cid,
          author: event.did,
          value: event.record,
        });
      },
      del: async (event) => {
        await bookmarksRepository.remove(event.uri);
      },
    })
    .commit(org.bloknote.logbook.tick, {
      put: async (event) => {
        await ticksRepository.upsert({
          uri: event.uri,
          cid: event.cid,
          author: event.did,
          value: event.record,
        });
      },
      del: async (event) => {
        await ticksRepository.remove(event.uri);
      },
    });

  const cursor = createSqliteCursorStore(process.env.CURSOR_STORE_ID);

  await js.runner(indexer).replay({ afterSeq: 0, cursor });
}
