import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { ServerChannelSchema } from "./channel.js";
import { detailsUpdateFields } from "./edit.js";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import { ProfileSchema } from "./profile.js";
import { ServerIdSchema, ServerRefSchema } from "./ref.js";
import { ServerThreadSchema } from "./thread.js";
import { UserRefSchema, UserSchema } from "./user.js";

// Anyone can look up and join a public server. Only members can look up a
// private one, and joining it takes an invite.
export const ServerVisibilitySchema = Schema.Literals(["public", "private"]);

export const ServerSchema = Schema.Struct({
  id: ServerIdSchema,
  host: HostSchema,
  title: Schema.String,
  description: NullDefault(Schema.String),
  visibility: ServerVisibilitySchema,
  // Whether its host lists a preview of it to people who aren't in it.
  discoverable: Schema.Boolean,
  created_at: Timestamp,
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
});

// What people who aren't in a server see of it, if it is public or
// discoverable or they have an invite.
export const ServerPreviewSchema = Schema.Struct({
  id: ServerIdSchema,
  host: HostSchema,
  title: Schema.String,
  description: NullDefault(Schema.String),
  visibility: ServerVisibilitySchema,
  // Whether it is private and the user who asked, who isn't in it, has an
  // invite to it: the one whose code they gave, or without a code, one for them.
  invited: Schema.Boolean.pipe(
    Schema.withDecodingDefault(Effect.succeed(false))
  ),
});

export const NewServerSchema = Schema.Struct({
  title: Schema.String,
  description: Schema.String.pipe(Schema.NullOr, Schema.optional),
  visibility: ServerVisibilitySchema,
  // Defaults to whether the server is public.
  discoverable: Schema.optional(Schema.Boolean),
  // Also create the default channels: a "general" text channel.
  default_channels: Schema.optional(Schema.Boolean),
});

export const ServerWithChannelsSchema = Schema.Struct({
  server: ServerSchema,
  channels: Schema.Array(ServerChannelSchema),
});

// What to show of a server that a user is in before they open it
export const JoinedServerSchema = Schema.Struct({
  server: ServerSchema,
  channels: Schema.Array(ServerChannelSchema),
  // Those that aren't archived, except for forum posts
  threads: Schema.Array(ServerThreadSchema),
});

export const ServerRoleSchema = Schema.Literals(["member", "admin"]);

export const ServerMembershipSchema = Schema.Struct({
  server: ServerSchema,
  user_ref: UserRefSchema,
  role: ServerRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
  synced_at: Schema.NullOr(Timestamp),
});

export const FullServerMembershipSchema = Schema.Struct({
  server: ServerSchema,
  user: UserSchema,
  // Their server profile, if they have one
  profile: NullDefault(ProfileSchema),
  role: ServerRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
  synced_at: Schema.NullOr(Timestamp),
});

export const ServerMemberSchema = Schema.Struct({
  user: UserSchema,
  // Their server profile, if they have one
  profile: NullDefault(ProfileSchema),
  role: ServerRoleSchema,
  joined_at: Timestamp,
  updated_at: Timestamp,
});

export const NewServerMembershipSchema = Schema.Struct({
  user_ref: UserRefSchema,
  server_ref: ServerRefSchema,
  // Needed to join a private server, unless an invite is for the user.
  invite_code: Schema.optional(Schema.String),
});

export const ServerMembershipUpdateSchema = ExactStruct({
  role: ServerRoleSchema,
});

// Moves a server to an index among the servers a user is in, which only changes
// the order they see. Indices past the end place it last.
export const ServerMoveSchema = ExactStruct({
  // A u32 on the host
  index: Schema.Finite.check(Schema.isUint32()),
});

export type Server = typeof ServerSchema.Type;
export type ServerVisibility = typeof ServerVisibilitySchema.Type;
export type ServerPreview = typeof ServerPreviewSchema.Type;
export type NewServer = typeof NewServerSchema.Type;
export type ServerWithChannels = typeof ServerWithChannelsSchema.Type;
export type JoinedServer = typeof JoinedServerSchema.Type;
export type ServerRole = typeof ServerRoleSchema.Type;
export type ServerMembership = typeof ServerMembershipSchema.Type;
export type FullServerMembership = typeof FullServerMembershipSchema.Type;
export type ServerMember = typeof ServerMemberSchema.Type;
export type NewServerMembership = typeof NewServerMembershipSchema.Type;
export type ServerMembershipUpdate = typeof ServerMembershipUpdateSchema.Type;
export type ServerMove = typeof ServerMoveSchema.Type;

export const ServerUpdateSchema = ExactStruct({
  ...detailsUpdateFields,
  // Changing it also resets `discoverable` to its default unless that is given
  // too.
  visibility: Schema.optional(ServerVisibilitySchema),
  discoverable: Schema.optional(Schema.Boolean),
});
export type ServerUpdate = typeof ServerUpdateSchema.Type;
