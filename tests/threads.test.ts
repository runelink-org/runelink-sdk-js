import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import {
  ServerThreadUpdateSchema,
  WsReplySchema,
  WsRequestSchema,
  WsUpdateSchema,
  threadTitle,
} from "../src/index.ts";
import { ok, parseVariant } from "./schema-assertions.ts";

const user = {
  name: "alice",
  host: "localhost",
  role: "user",
  created_at: "2026-12-18T23:05:18.74624Z",
  updated_at: "2026-12-18T23:05:18.74624Z",
  synced_at: null,
};
const textChannelId = "5a4bb057-cf2d-4c3b-ae97-71715f16dc72";
const threadId = "7790055f-750d-47f6-aba2-506be6edcb32";
const firstMessage = {
  id: "68478e15-8606-4250-9d75-31a282ff82d2",
  host: "localhost",
  text_channel_id: textChannelId,
  author: user,
  reply_to: null,
  body: "Starting a thread on this",
  deleted_at: null,
  created_at: "2026-12-18T23:05:34.199094Z",
  updated_at: "2026-12-18T23:05:34.199094Z",
  edited_at: null,
};
// As a host sends it, leaving out the title and metadata it doesn't have
const thread = {
  id: threadId,
  host: "localhost",
  server_id: "a14b858e-b709-440d-b083-b6c54880aa3e",
  parent_channel_id: "92364d98-2f0e-4bf9-8720-0abecedf5092",
  text_channel_id: textChannelId,
  starter_message_id: "9c1c7676-0356-4ea5-90ba-324b86b36d33",
  starter_preview: {
    author: user,
    body: "Should we ship threads this week?",
    deleted_at: null,
  },
  creator: user,
  archived_at: null,
  message_count: 1,
  latest_message: { id: firstMessage.id, created_at: firstMessage.created_at },
  created_at: "2026-12-18T23:05:34.194107Z",
  updated_at: "2026-12-18T23:05:34.194107Z",
};

it("thread requests and updates use the hosts' wire shapes", () => {
  parseVariant(WsRequestSchema, {
    type: "threads_create",
    data: {
      channel_ref: { host: "localhost", id: thread.parent_channel_id },
      new_thread: {
        starter_message_id: thread.starter_message_id,
        first_message: {
          author: { name: "alice", host: "localhost" },
          body: "Starting a thread on this",
        },
      },
    },
  });
  parseVariant(WsUpdateSchema, {
    type: "thread_deleted",
    data: {
      server_ref: { host: "localhost", id: thread.server_id },
      channel_id: thread.parent_channel_id,
      thread_id: thread.id,
      text_channel_id: thread.text_channel_id,
    },
  });
  parseVariant(WsUpdateSchema, {
    type: "read_positions_deleted",
    data: {
      text_channel_refs: [{ host: "localhost", id: thread.text_channel_id }],
    },
  });
});

it("created threads decode with and without their first message", () => {
  const reply = parseVariant(WsReplySchema, {
    type: "threads_create",
    data: { thread, first_message: { ...firstMessage, thread_id: threadId } },
  });
  assert.equal(reply.data.first_message?.thread_id, threadId);
  // Hosts leave out the title and metadata of threads without them.
  assert.equal(reply.data.thread.title, null);
  const alone = parseVariant(WsReplySchema, {
    type: "threads_create",
    data: { thread },
  });
  assert.equal(alone.data.first_message, null);
});

it("thread updates reject fields hosts don't take", () => {
  const update = {
    expected_updated_at: thread.updated_at,
    title: null,
    archived: true,
  };
  assert.ok(ok(ServerThreadUpdateSchema, update));
  assert.equal(
    ok(ServerThreadUpdateSchema, { ...update, archived_at: null }),
    false
  );
});

it("untitled threads show the first line of their starter message", () => {
  for (const [body, title] of [
    ["Should we ship?\nI think so.", "Should we ship?"],
    // Blank lines are skipped, and lines end at either line break.
    ["\n  \r\nhello\r\nthere", "hello"],
    // Characters count by code point, as hosts count them.
    ["🧵".repeat(101), `${"🧵".repeat(100)}…`],
  ] as const) {
    assert.equal(
      threadTitle({
        title: null,
        starter_preview: {
          author: null,
          profile: null,
          body,
          deleted_at: null,
        },
      }),
      title
    );
  }
  // Deleted starter messages have no text to show.
  assert.equal(
    threadTitle({
      title: null,
      starter_preview: {
        author: null,
        profile: null,
        body: null,
        deleted_at: "2026-12-18T23:06:00Z",
      },
    }),
    "Untitled thread"
  );
});

it("thread pages use the hosts' wire shapes", () => {
  const request = {
    type: "threads_get_by_channel" as const,
    data: {
      channel_ref: { host: "localhost", id: thread.parent_channel_id },
      sort: "created",
      direction: "ascending",
      unread_first: true,
      archived: false,
      joined: true,
      title: "export",
      creator: "alice",
      creator_exact: true,
      after_time: thread.created_at,
      after_id: thread.id,
      after_unread: true,
      limit: 25,
    },
  };
  assert.deepEqual(parseVariant(WsRequestSchema, request).data, request.data);
  // A cursor needs both fields, and missing ones may be null.
  const { after_id: _, ...withoutId } = request.data;
  assert.equal(ok(WsRequestSchema, { ...request, data: withoutId }), false);
  assert.equal(
    ok(WsRequestSchema, {
      ...request,
      data: {
        ...request.data,
        after_time: null,
        after_id: null,
        after_unread: false,
        limit: null,
      },
    }),
    true
  );
  const next = {
    after_time: thread.created_at,
    after_id: thread.id,
    after_unread: true,
  };
  const first = parseVariant(WsReplySchema, {
    type: "threads_get_by_channel",
    data: { threads: [thread], next },
  });
  assert.deepEqual(first.data.next, next);
  // The next page continues from it.
  parseVariant(WsRequestSchema, {
    ...request,
    data: { ...request.data, ...first.data.next },
  });
  const last = parseVariant(WsReplySchema, {
    type: "threads_get_by_channel",
    data: { threads: [thread] },
  });
  assert.equal(last.data.next, null);
});

it("posts start with their starter message", () => {
  // In the parent's text channel, just after the post's thread
  const starter = {
    ...firstMessage,
    id: thread.starter_message_id,
    text_channel_id: "0c8f3a51-9d0e-4b8e-a4d8-2f6c1f5e9b77",
    created_at: "2026-12-18T23:05:34.196511Z",
    updated_at: "2026-12-18T23:05:34.196511Z",
    thread_id: threadId,
  };
  const post = {
    ...thread,
    starter_preview: { author: user, body: starter.body, deleted_at: null },
    title: "Should we ship?",
    starter_created_at: starter.created_at,
    message_count: 0,
    latest_message: null,
  };
  parseVariant(WsRequestSchema, {
    type: "threads_create",
    data: {
      channel_ref: { host: "localhost", id: thread.parent_channel_id },
      new_thread: {
        title: "Should we ship?",
        starter_message: {
          author: { name: "alice", host: "localhost" },
          body: starter.body,
        },
      },
    },
  });
  const reply = parseVariant(WsReplySchema, {
    type: "threads_create",
    data: { thread: post, starter_message: starter },
  });
  assert.equal(reply.data.starter_message?.thread_id, threadId);
  assert.equal(reply.data.thread.starter_created_at, starter.created_at);
  assert.equal(reply.data.first_message, null);
});
