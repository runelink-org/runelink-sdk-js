import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import {
  DmChannelIdSchema,
  DmChannelRefSchema,
  TextChannelIdSchema,
} from "./ref.js";
import { UserRefSchema, UserSchema } from "./user.js";

const dmChannelFields = {
  id: DmChannelIdSchema,
  // The owning host, which need not be any member's home host
  host: HostSchema,
  // The text channel that holds its messages, on the same host
  text_channel_id: TextChannelIdSchema,
  created_at: Timestamp,
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
};

// A one-to-one DM channel names its two users, which never change. A group
// may have a title, which its admins set.
export const DmChannelSchema = Schema.Union([
  Schema.Struct({
    ...dmChannelFields,
    kind: Schema.Literal("one_to_one"),
    user_refs: Schema.Tuple([UserRefSchema, UserRefSchema]),
  }),
  Schema.Struct({
    ...dmChannelFields,
    kind: Schema.Literal("group"),
    title: NullDefault(Schema.String),
  }),
]);

// A new DM channel with the requesting user, who becomes a group's first
// admin. The user refs are the other users.
export const NewDmChannelSchema = Schema.Union([
  Schema.Struct({
    kind: Schema.Literal("one_to_one"),
    user_ref: UserRefSchema,
  }),
  Schema.Struct({
    kind: Schema.Literal("group"),
    title: Schema.String.pipe(Schema.NullOr, Schema.optional),
    user_refs: Schema.Array(UserRefSchema),
  }),
]);

// Changes a group's title. An omitted title is unchanged, and null clears it.
export const DmChannelUpdateSchema = ExactStruct({
  expected_updated_at: Timestamp,
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
});

export const DmChannelRoleSchema = Schema.Literals(["member", "admin"]);

// A user's membership of a DM channel, as their home host lists it
export const DmChannelMembershipSchema = Schema.Struct({
  dm_channel: DmChannelSchema,
  user_ref: UserRefSchema,
  role: DmChannelRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
  synced_at: Schema.NullOr(Timestamp),
});

export const FullDmChannelMembershipSchema = Schema.Struct({
  dm_channel: DmChannelSchema,
  user: UserSchema,
  role: DmChannelRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
  synced_at: Schema.NullOr(Timestamp),
});

export const DmChannelMemberSchema = Schema.Struct({
  user: UserSchema,
  role: DmChannelRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
});

// Adds a member to a group DM channel
export const NewDmChannelMembershipSchema = Schema.Struct({
  dm_channel_ref: DmChannelRefSchema,
  user_ref: UserRefSchema,
  role: DmChannelRoleSchema,
});

export const DmChannelMembershipUpdateSchema = ExactStruct({
  role: DmChannelRoleSchema,
});

export type DmChannel = typeof DmChannelSchema.Type;
export type NewDmChannel = typeof NewDmChannelSchema.Type;
export type DmChannelUpdate = typeof DmChannelUpdateSchema.Type;
export type DmChannelRole = typeof DmChannelRoleSchema.Type;
export type DmChannelMembership = typeof DmChannelMembershipSchema.Type;
export type FullDmChannelMembership = typeof FullDmChannelMembershipSchema.Type;
export type DmChannelMember = typeof DmChannelMemberSchema.Type;
export type NewDmChannelMembership = typeof NewDmChannelMembershipSchema.Type;
export type DmChannelMembershipUpdate =
  typeof DmChannelMembershipUpdateSchema.Type;
