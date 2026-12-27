import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import * as Schema from "effect/Schema";
import {
  REPLY_TYPE_BY_REQUEST_TYPE,
  WsReplySchema,
  MessagePositionSchema,
  WsRequestSchema,
  WsUpdateSchema,
  compareMessagePositions,
  requestCapability,
  updateCapability,
} from "../src/index.ts";
import { ok, parseVariant } from "./schema-assertions.ts";

const textChannelRef = {
  host: "localhost:7001",
  id: "0198f4d2-3c1a-7b6e-9f00-000000000001",
};
const message = {
  id: "0198f4d2-3c1a-7b6e-9f00-000000000002",
  created_at: "2026-12-06T12:00:00.123456Z",
};
const readPosition = { text_channel_ref: textChannelRef, message };

it("read position requests use the hosts' wire names", () => {
  assert.equal(
    requestCapability({ type: "read_positions_get_all" }),
    "read-positions.read"
  );
  assert.ok(ok(WsRequestSchema, { type: "read_positions_get_all" }));
  const get = parseVariant(WsRequestSchema, {
    type: "read_positions_get_by_text_channel",
    data: { text_channel_ref: textChannelRef },
  });
  assert.equal(requestCapability(get), "read-positions.read");
  const set = parseVariant(WsRequestSchema, {
    type: "read_positions_set",
    data: { message_ref: { host: "localhost:7001", id: message.id } },
  });
  assert.equal(requestCapability(set), "read-positions.write");
  assert.equal(
    REPLY_TYPE_BY_REQUEST_TYPE.read_positions_set,
    "read_positions_set"
  );
});

it("read position summaries decode with or without positions", () => {
  const reply = parseVariant(WsReplySchema, {
    type: "read_positions_get_all",
    data: [
      {
        text_channel_ref: textChannelRef,
        read_message: message,
        latest_message: message,
        unread_count: 0,
      },
      {
        text_channel_ref: textChannelRef,
        read_message: null,
        latest_message: null,
        unread_count: 0,
      },
    ],
  });
  assert.equal(reply.data.length, 2);
  // Timestamps keep the host's full precision.
  assert.equal(reply.data[0]?.read_message?.created_at, message.created_at);
  assert.equal(
    ok(WsReplySchema, {
      type: "read_positions_get_by_text_channel",
      data: {
        text_channel_ref: textChannelRef,
        read_message: null,
        latest_message: null,
        unread_count: -1,
      },
    }),
    false
  );
  parseVariant(WsReplySchema, {
    type: "read_positions_set",
    data: readPosition,
  });
});

it("read position updates decode under the events capability", () => {
  const update = parseVariant(WsUpdateSchema, {
    type: "read_positions_updated",
    data: [readPosition],
  });
  assert.equal(updateCapability(update), "read-positions.events");
  // Positions without marks leave them out
  assert.deepEqual(update.data, [{ ...readPosition, marks: [] }]);
  assert.ok(ok(WsUpdateSchema, { type: "read_positions_stale" }));
});

it("read positions may be at no message, with marks after them", () => {
  const update = parseVariant(WsUpdateSchema, {
    type: "read_positions_updated",
    data: [
      { text_channel_ref: textChannelRef, message: null, marks: [message] },
    ],
  });
  assert.equal(update.data[0]?.message, null);
  assert.deepEqual(update.data[0]?.marks, [message]);
  const summary = parseVariant(WsReplySchema, {
    type: "read_positions_get_by_text_channel",
    data: {
      text_channel_ref: textChannelRef,
      channel_id: "0198f4d2-3c1a-7b6e-9f00-000000000004",
      thread_id: "0198f4d2-3c1a-7b6e-9f00-000000000005",
      read_message: null,
      read_marks: [message],
      latest_message: message,
      unread_count: 0,
    },
  });
  assert.equal(summary.data.channel_id, "0198f4d2-3c1a-7b6e-9f00-000000000004");
  assert.equal(summary.data.thread_id, "0198f4d2-3c1a-7b6e-9f00-000000000005");
  assert.deepEqual(summary.data.read_marks, [message]);
  // Server channels' summaries have no thread, and DM channels' no channel
  const dm = parseVariant(WsReplySchema, {
    type: "read_positions_get_by_text_channel",
    data: {
      text_channel_ref: textChannelRef,
      read_message: null,
      latest_message: null,
      unread_count: 0,
    },
  });
  assert.equal(dm.data.channel_id, null);
  assert.equal(dm.data.thread_id, null);
  assert.deepEqual(dm.data.read_marks, []);
});

it("creating a message takes an optional mark_read", () => {
  const newMessage = {
    author: { name: "alice", host: "localhost" },
    body: "hi",
  };
  const plain = parseVariant(WsRequestSchema, {
    type: "messages_create",
    data: { text_channel_ref: textChannelRef, new_message: newMessage },
  });
  assert.equal(plain.data.mark_read, undefined);
  const marked = parseVariant(WsRequestSchema, {
    type: "messages_create",
    data: {
      text_channel_ref: textChannelRef,
      new_message: newMessage,
      mark_read: true,
    },
  });
  assert.equal(marked.data.mark_read, true);
});

const decodePosition = Schema.decodeUnknownSync(MessagePositionSchema);
const at = (created_at: string, id = message.id) =>
  decodePosition({ id, created_at });

it("message positions compare by time at full precision, then ID", () => {
  const whole = at("2026-12-06T12:00:00Z");
  const later = at("2026-12-06T12:00:00.000001Z");
  assert.ok(compareMessagePositions(whole, later) < 0);
  assert.ok(compareMessagePositions(later, whole) > 0);
  // The same instant in another offset
  assert.equal(
    compareMessagePositions(whole, at("2026-12-06T13:00:00+01:00")),
    0
  );
  const nextId = at(
    "2026-12-06T12:00:00Z",
    "0198f4d2-3c1a-7b6e-9f00-000000000003"
  );
  assert.ok(compareMessagePositions(whole, nextId) < 0);
  // Past nanoseconds, and with trailing zeroes
  const finer = at("2026-12-06T12:00:00.0000010001Z");
  assert.ok(compareMessagePositions(later, finer) < 0);
  assert.equal(
    compareMessagePositions(later, at("2026-12-06T12:00:00.00000100Z")),
    0
  );
});
