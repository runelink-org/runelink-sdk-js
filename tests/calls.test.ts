import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import {
  WsReplySchema,
  WsRequestSchema,
  WsUpdateSchema,
} from "../src/index.ts";
import { ok, parseVariant } from "./schema-assertions.ts";

const callId = "00000000-0000-4000-8000-000000000001";
const sfuId = "00000000-0000-4000-8000-000000000002";
const participantId = "00000000-0000-4000-8000-000000000003";
const streamId = `${participantId}:0`;
const voiceChannelRef = {
  host: "localhost:7001",
  id: "00000000-0000-4000-8000-000000000004",
};
const channelCall = {
  voice_channel_ref: voiceChannelRef,
  revision: 1_798_707_600_000_000,
  call: {
    id: callId,
    sfu_id: sfuId,
    participants: [
      {
        id: participantId,
        user_ref: { name: "alice", host: "localhost" },
        is_muted: true,
        streams: [{ id: streamId, kind: "audio" }],
      },
    ],
  },
};

it("requests about calls use the hosts' wire names", () => {
  for (const callRequest of [
    { type: "join", is_muted: false },
    { type: "join", participant_id: participantId, is_muted: true },
    {
      type: "negotiate",
      participant_id: participantId,
      join_token: "token",
      offer: "v=0",
      receive: { "1": streamId },
    },
    {
      type: "negotiate",
      participant_id: participantId,
      offer: "v=0",
      receive: {},
    },
    { type: "set_muted", participant_id: participantId, is_muted: true },
    { type: "leave", participant_id: participantId },
  ]) {
    const { data } = parseVariant(WsRequestSchema, {
      type: "calls",
      data: { voice_channel_ref: voiceChannelRef, call_request: callRequest },
    });
    assert.deepEqual(data.call_request, callRequest);
  }
  parseVariant(WsRequestSchema, {
    type: "calls_get_all",
    data: { target_host: "localhost:7001" },
  });
});

it("replies and updates about calls use the hosts' wire names", () => {
  for (const data of [
    {
      type: "joined",
      call: { ...channelCall, call: null },
      participant_id: participantId,
      join_token: "token",
      sfu_id: sfuId,
    },
    { type: "negotiated", answer: "v=0" },
    { type: "muted_set" },
    { type: "left" },
  ]) {
    const reply = parseVariant(WsReplySchema, { type: "calls", data });
    assert.deepEqual(reply.data, data);
  }
  const calls = parseVariant(WsReplySchema, {
    type: "calls_get_all",
    data: { is_available: true, revision: 8, calls: [channelCall] },
  });
  assert.deepEqual(calls.data.calls, [channelCall]);
  const update = parseVariant(WsUpdateSchema, {
    type: "call_updated",
    data: channelCall,
  });
  assert.deepEqual(update.data, channelCall);
  assert.ok(
    ok(WsUpdateSchema, { type: "calls_stale", data: { host: "localhost" } })
  );
});
