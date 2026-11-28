import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import {
  WsReplySchema,
  WsRequestSchema,
  WsUpdateSchema,
} from "../src/index.ts";
import { ok, parseVariant } from "./schema-assertions.ts";

const userRef = { name: "alice", host: "localhost" };

it("presence statuses decode with the hosts' wire names", () => {
  const update = parseVariant(WsUpdateSchema, {
    type: "presence_status_updated",
    data: { user_ref: userRef, status: "do_not_disturb" },
  });
  assert.deepEqual(update.data, {
    user_ref: userRef,
    status: "do_not_disturb",
  });
  // Others never see a user as invisible.
  assert.equal(
    ok(WsUpdateSchema, {
      type: "presence_status_updated",
      data: { user_ref: userRef, status: "invisible" },
    }),
    false
  );
  const chosen = parseVariant(WsUpdateSchema, {
    type: "chosen_presence_status_updated",
    data: { status: "invisible" },
  });
  assert.equal(chosen.data.status, "invisible");
});

it("users choose their status, but not to be offline", () => {
  parseVariant(WsRequestSchema, {
    type: "presence_status_update",
    data: { status: "invisible" },
  });
  assert.equal(
    ok(WsRequestSchema, {
      type: "presence_status_update",
      data: { status: "offline" },
    }),
    false
  );
  assert.ok(ok(WsReplySchema, { type: "presence_status_update" }));
});

it("typing indicators use the hosts' wire names", () => {
  const textChannelRef = {
    host: "localhost:7001",
    id: "0198f4d2-3c1a-7b6e-9f00-000000000001",
  };
  const request = parseVariant(WsRequestSchema, {
    type: "presence_typing_update",
    data: { text_channel_refs: [textChannelRef] },
  });
  assert.equal(request.data.text_channel_refs.length, 1);
  // An empty list stops typing everywhere.
  parseVariant(WsRequestSchema, {
    type: "presence_typing_update",
    data: { text_channel_refs: [] },
  });
  assert.ok(ok(WsReplySchema, { type: "presence_typing_update" }));
  const update = parseVariant(WsUpdateSchema, {
    type: "presence_typing_updated",
    data: { text_channel_ref: textChannelRef, user_refs: [userRef] },
  });
  assert.deepEqual(update.data.user_refs, [userRef]);
});
