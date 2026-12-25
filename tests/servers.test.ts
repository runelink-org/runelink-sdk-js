import assert from "node:assert/strict";
import { it } from "@effect/vitest";
import {
  NewServerSchema,
  ServerBanSchema,
  ServerInviteSchema,
  WsRequestSchema,
} from "../src/index.ts";
import { ok, parse, roundTripJson } from "./schema-assertions.ts";

const id = "00000000-0000-4000-8000-000000000001";
const timestamp = "2026-12-25T00:00:00Z";
const user_ref = { name: "alice", host: "example.com" };
const newServer = { title: "test", visibility: "private" };

it("server creation opts in to default channels only when asked", () => {
  assert.equal(parse(NewServerSchema, newServer).default_channels, undefined);
  assert.equal(
    parse(NewServerSchema, { ...newServer, default_channels: true })
      .default_channels,
    true
  );
});

it("servers can't be created without choosing who can join", () => {
  assert.ok(ok(NewServerSchema, newServer));
  assert.equal(ok(NewServerSchema, { title: "test" }), false);
});

it("invites decode with what the host leaves out as null", () => {
  const invite = parse(ServerInviteSchema, {
    code: "code",
    creator: user_ref,
    created_at: timestamp,
    uses: [{ user_ref, used_at: timestamp }],
  });
  assert.equal(invite.user_ref, null);
  assert.equal(invite.max_uses, null);
  assert.equal(invite.expires_at, null);
  assert.equal(invite.revoked_at, null);
});

it("invite requests tell never expiring from the default", () => {
  const server_ref = { host: "example.com", id };
  for (const new_invite of [{}, { expires_at: null }, { max_uses: 5 }]) {
    const request = {
      type: "invites_create",
      data: { server_ref, new_invite },
    };
    assert.deepEqual(roundTripJson(parse(WsRequestSchema, request)), request);
  }
  const update = (invite_update: unknown) => ({
    type: "invites_update",
    data: { server_ref, invite_code: "code", invite_update },
  });
  assert.ok(ok(WsRequestSchema, update({ expires_at: null })));
  assert.equal(ok(WsRequestSchema, update({})), false);
  // Only the expiry can change
  assert.equal(
    ok(WsRequestSchema, update({ expires_at: null, max_uses: 5 })),
    false
  );
});

it("bans name a user or a whole host", () => {
  for (const target of [
    { host: "example.com" },
    { host: "example.com", user_name: "alice" },
  ]) {
    const ban = { target, creator: user_ref, created_at: timestamp };
    assert.deepEqual(roundTripJson(parse(ServerBanSchema, ban)), ban);
  }
});
