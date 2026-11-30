import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import * as Schema from "effect/Schema";
import {
  DmChannelMembershipSchema,
  DmChannelSchema,
  DmChannelUpdateSchema,
  NewDmChannelSchema,
  WsUpdateSchema,
} from "../src/index.ts";
import { ok, parse, parseVariant } from "./schema-assertions.ts";

const alice = { name: "alice", host: "b.example" };
const bob = { name: "bob", host: "c.example" };
const fields = {
  id: "00000000-0000-4000-8000-000000000001",
  host: "a.example",
  text_channel_id: "00000000-0000-4000-8000-000000000002",
  created_at: "2026-11-30T00:00:00Z",
  updated_at: "2026-11-30T00:00:00Z",
};

it("one-to-one DM channels name exactly their two users", () => {
  const oneToOne = { ...fields, kind: "one_to_one", user_refs: [alice, bob] };
  assert.ok(ok(DmChannelSchema, oneToOne));
  for (const user_refs of [[alice], [alice, bob, alice], undefined]) {
    assert.equal(ok(DmChannelSchema, { ...oneToOne, user_refs }), false);
  }
  for (const group of [
    { ...fields, kind: "group" },
    { ...fields, kind: "group", title: "Plans" },
  ]) {
    assert.ok(ok(DmChannelSchema, group));
  }
});

it("groups without a title decode it as null", () => {
  for (const group of [
    { ...fields, kind: "group" },
    { ...fields, kind: "group", title: null },
  ]) {
    const dmChannel = parse(DmChannelSchema, group);
    assert.ok(dmChannel.kind === "group");
    assert.equal(dmChannel.title, null);
  }
});

it("memberships the home host never synced decode", () => {
  const membership = parse(DmChannelMembershipSchema, {
    dm_channel: { ...fields, kind: "group", title: null },
    user_ref: alice,
    role: "admin",
    joined_at: "2026-11-30T00:00:00Z",
    updated_at: "2026-11-30T00:00:00Z",
    synced_at: null,
  });
  assert.equal(membership.synced_at, null);
});

it("DM channel updates decode with the hosts' wire names", () => {
  const dmChannel = { ...fields, kind: "one_to_one", user_refs: [alice, bob] };
  const dmChannelRef = { host: fields.host, id: fields.id };
  const upserted = parseVariant(WsUpdateSchema, {
    type: "dm_channel_upserted",
    data: dmChannel,
  });
  assert.equal(upserted.data.kind, "one_to_one");
  const deleted = parseVariant(WsUpdateSchema, {
    type: "dm_channel_deleted",
    data: { dm_channel_ref: dmChannelRef },
  });
  assert.equal(deleted.data.dm_channel_ref.id, fields.id);
  const membership = parseVariant(WsUpdateSchema, {
    type: "dm_membership_upserted",
    data: {
      dm_channel: dmChannel,
      user: {
        ...alice,
        role: "user",
        created_at: "2026-11-30T00:00:00Z",
        updated_at: "2026-11-30T00:00:00Z",
        synced_at: null,
      },
      role: "member",
      joined_at: "2026-11-30T00:00:00Z",
      updated_at: "2026-11-30T00:00:00Z",
      synced_at: null,
    },
  });
  assert.equal(membership.data.role, "member");
  const left = parseVariant(WsUpdateSchema, {
    type: "dm_membership_deleted",
    data: { dm_channel_ref: dmChannelRef, user_ref: bob },
  });
  assert.equal(left.data.user_ref.name, "bob");
});

it("new DM channels match the host's shapes", () => {
  assert.ok(ok(NewDmChannelSchema, { kind: "one_to_one", user_ref: alice }));
  for (const title of [undefined, null, "Plans"]) {
    assert.ok(
      ok(NewDmChannelSchema, { kind: "group", title, user_refs: [alice] })
    );
  }
  assert.equal(
    ok(NewDmChannelSchema, { kind: "one_to_one", user_refs: [alice] }),
    false
  );
});

it("title updates keep missing, null, and a value apart", () => {
  const encode = Schema.encodeSync(DmChannelUpdateSchema);
  for (const title of [undefined, null, "x"]) {
    const wire = {
      expected_updated_at: "2026-11-30T00:00:00Z",
      ...(title === undefined ? {} : { title }),
    };
    assert.deepEqual(encode(parse(DmChannelUpdateSchema, wire)), wire);
  }
  assert.equal(
    ok(DmChannelUpdateSchema, {
      expected_updated_at: "2026-11-30T00:00:00Z",
      description: "x",
    }),
    false
  );
});
