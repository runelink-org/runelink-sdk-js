import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import {
  AssetUrlSchema,
  MessageSchema,
  MessageWithAssetUrlsSchema,
  NewMessageSchema,
  ReactionUsersPageSchema,
  WsReplySchema,
  WsRequestSchema,
  WsUpdateSchema,
} from "../src/index.ts";
import { parseVariant, parse, ok, roundTripJson } from "./schema-assertions.ts";

const base = {
  id: "00000000-0000-4000-8000-000000000001",
  host: "localhost",
  text_channel_id: "00000000-0000-4000-8000-000000000002",
  author: null,
  reply_to: "00000000-0000-4000-8000-000000000003",
  created_at: "2026-10-19T12:00:00Z",
  updated_at: "2026-10-19T12:00:00Z",
};

it("message state validates body and deletion together", () => {
  const active = parse(MessageSchema, {
    ...base,
    body: "hello",
    deleted_at: null,
  });
  assert.equal(active.body, "hello");
  assert.equal(active.deleted_at, null);
  const deleted = parse(MessageSchema, {
    ...base,
    body: null,
    deleted_at: base.updated_at,
  });
  assert.equal(deleted.body, null);
  assert.equal(deleted.deleted_at, base.updated_at);
  for (const fields of [
    { body: null, deleted_at: null },
    { body: "leaked text", deleted_at: base.updated_at },
    { body: "hello" },
    { body: null, deleted_at: false },
    { body: null, deleted_at: 0 },
  ]) {
    assert.equal(ok(MessageSchema, { ...base, ...fields }), false);
  }
});

it("deletions carry tombstones in replies and updates", () => {
  const data = { ...base, body: null, deleted_at: base.updated_at };
  assert.equal(
    parseVariant(WsReplySchema, { type: "messages_delete", data }).data.body,
    null
  );
  assert.equal(
    parseVariant(WsUpdateSchema, { type: "message_upserted", data }).data.body,
    null
  );
});

it("attachments that a host leaves out decode as an empty list", () => {
  const message = { ...base, body: "", deleted_at: null };
  assert.deepEqual(parse(MessageSchema, message).attachments, []);
  const asset = {
    id: "00000000-0000-4000-8000-000000000004",
    name: "photo.png",
    content_type: "image/png",
    size: 5,
  };
  assert.deepEqual(
    parse(MessageSchema, { ...message, attachments: [asset] }).attachments,
    [asset]
  );
});

it("messages come with the URLs of their attachments, if any", () => {
  const message = { ...base, body: "", deleted_at: null };
  const reply = parse(MessageWithAssetUrlsSchema, message);
  assert.deepEqual(reply.asset_urls, []);
  assert.deepEqual(reply.deferred_asset_urls, []);
  const { data } = parseVariant(WsUpdateSchema, {
    type: "asset_urls_updated",
    data: { host: base.host, deferred_asset_urls: [base.id] },
  });
  assert.deepEqual(data, {
    host: base.host,
    asset_urls: [],
    deferred_asset_urls: [base.id],
  });
});

it("asset URLs can only be opened over HTTP", () => {
  const asset = {
    asset_id: base.id,
    expires_at: base.created_at,
  };
  assert.ok(ok(AssetUrlSchema, { ...asset, url: "https://a.com/file" }));
  assert.equal(
    ok(AssetUrlSchema, { ...asset, url: "ftp://a.com/file" }),
    false
  );
});

it("asset limits are kept, replaced, or restored to the default", () => {
  for (const limits_update of [
    {},
    { file_size: null },
    { file_size: 5, daily_upload: 0 },
  ]) {
    const data = {
      user_ref: { name: "test", host: "localhost" },
      limits_update,
    };
    assert.deepEqual(
      parseVariant(WsRequestSchema, { type: "assets_update_user_limits", data })
        .data,
      data
    );
  }
});

it("new messages accept omitted, null, and explicit reply targets", () => {
  const message = {
    author: { name: "test", host: "localhost" },
    body: "hello",
  };
  for (const reply of [{}, { reply_to: null }, { reply_to: base.id }]) {
    assert.ok(ok(NewMessageSchema, { ...message, ...reply }));
  }
});

it("updated_at retains microseconds through parsing and serialization", () => {
  const timestamp = "2026-10-28T12:00:00.123456Z";
  const message = parse(MessageSchema, {
    ...base,
    updated_at: timestamp,
    body: "hello",
    deleted_at: null,
    edited_at: timestamp,
  });
  assert.equal(message.updated_at, timestamp);
  assert.equal(message.created_at, base.created_at);
  assert.equal(message.edited_at, timestamp);
  assert.equal("update_version" in message, false);
  assert.equal(parse(MessageSchema, message).updated_at, timestamp);
  assert.equal(
    parse(MessageSchema, roundTripJson(message)).updated_at,
    timestamp
  );
});

it("message pages are requested with optional fields and say if there are more", () => {
  const text_channel_ref = { host: "localhost", id: base.text_channel_id };
  const latest = parseVariant(WsRequestSchema, {
    type: "messages_get_by_text_channel",
    data: { text_channel_ref },
  });
  assert.deepEqual(roundTripJson(latest.data), { text_channel_ref });
  const older = parseVariant(WsRequestSchema, {
    type: "messages_get_by_text_channel",
    data: { text_channel_ref, before: base.id, limit: 20 },
  });
  assert.equal(older.data.before, base.id);
  assert.equal(older.data.limit, 20);
  for (const [limit, isValid] of [
    [1, true],
    [2 ** 32 - 1, true],
    [0, false],
    [-1, false],
    [1.5, false],
    [2 ** 32, false],
  ] as const) {
    assert.equal(
      ok(WsRequestSchema, {
        type: "messages_get_by_text_channel",
        data: { text_channel_ref, limit },
      }),
      isValid,
      `limit ${limit}`
    );
  }
  for (const cursor of ["after", "around"] as const) {
    const page = parseVariant(WsRequestSchema, {
      type: "messages_get_by_text_channel",
      data: { text_channel_ref, [cursor]: base.id },
    });
    assert.equal(page.data[cursor], base.id);
  }
  for (const cursor of ["before_time", "after_time", "around_time"] as const) {
    const time = "2026-01-01T09:00:00+09:00";
    const page = parseVariant(WsRequestSchema, {
      type: "messages_get_by_text_channel",
      data: { text_channel_ref, [cursor]: time },
    });
    assert.equal(page.data[cursor], time);
  }
  for (const data of [
    { before: base.id, after: base.id },
    { before: base.id, after_time: "2026-01-01T00:00:00Z" },
    { around_time: "yesterday" },
  ]) {
    assert.equal(
      ok(WsRequestSchema, {
        type: "messages_get_by_text_channel",
        data: { text_channel_ref, ...data },
      }),
      false,
      JSON.stringify(data)
    );
  }
  const page = parseVariant(WsReplySchema, {
    type: "messages_get_by_text_channel",
    data: {
      messages: [{ ...base, body: "hello", deleted_at: null }],
      has_more_before: true,
      has_more_after: false,
    },
  }).data;
  assert.equal(page.messages.length, 1);
  assert.equal(page.has_more_before, true);
  assert.equal(page.has_more_after, false);
});

it("a reply's preview is optional and validates its content state", () => {
  const reply = { ...base, body: "reply", deleted_at: null };
  assert.equal(parse(MessageSchema, reply).reply_preview, null);
  assert.deepEqual(
    parse(MessageSchema, {
      ...reply,
      reply_preview: { author: null, body: "original", deleted_at: null },
    }).reply_preview,
    { author: null, profile: null, body: "original", deleted_at: null }
  );
  assert.equal(
    parse(MessageSchema, {
      ...reply,
      reply_preview: { author: null, body: null, deleted_at: base.updated_at },
    }).reply_preview?.deleted_at,
    base.updated_at
  );
  for (const preview of [
    { author: null, body: null, deleted_at: null },
    { author: null, body: "leaked", deleted_at: base.updated_at },
  ]) {
    assert.equal(
      ok(MessageSchema, { ...reply, reply_preview: preview }),
      false
    );
  }
});

it("changed profiles name the server or DM channel they belong to", () => {
  const profile = {
    id: "00000000-0000-4000-8000-000000000005",
    display_name: "Ada",
    updated_at: base.updated_at,
  };
  const server = { host: "localhost", server_id: base.id, profile };
  assert.deepEqual(
    parseVariant(WsUpdateSchema, { type: "profile_upserted", data: server })
      .data,
    server
  );
  assert.equal(
    ok(WsUpdateSchema, {
      type: "profile_upserted",
      data: { host: "localhost", profile },
    }),
    false
  );
});

it("reactions leave out empty lists of the user's own, and updates have none", () => {
  const counts = [{ emoji: "👍", count: 2 }];
  const reactions = { counts, updated_at: base.updated_at };
  const message = { ...base, body: "hello", deleted_at: null };
  assert.equal(parse(MessageSchema, message).reactions, null);
  assert.deepEqual(parse(MessageSchema, { ...message, reactions }).reactions, {
    ...reactions,
    own: [],
  });
  const changes = [
    {
      user_ref: { name: "alice", host: "localhost" },
      emoji: "👍",
      reacted: true,
    },
  ];
  const update = parseVariant(WsUpdateSchema, {
    type: "reactions_updated",
    data: {
      text_channel_ref: { host: base.host, id: base.text_channel_id },
      messages: [{ message_id: base.id, ...reactions, changes }],
    },
  });
  assert.deepEqual(update.data.messages, [
    { message_id: base.id, ...reactions, changes },
  ]);
});

it("the last page of who reacted has no next one, and pages hold someone", () => {
  const user = { name: "alice", host: "localhost" };
  const page = { users: [] };
  const request = (limit: number) => ({
    type: "reactions_get_users" as const,
    data: {
      message_ref: { host: base.host, id: base.id },
      emoji: "👍",
      after: user,
      limit,
    },
  });
  assert.equal(parse(ReactionUsersPageSchema, page).next, null);
  assert.deepEqual(
    parse(ReactionUsersPageSchema, { ...page, next: user }).next,
    user
  );
  parseVariant(WsRequestSchema, request(1));
  assert.equal(ok(WsRequestSchema, request(0)), false);
});
