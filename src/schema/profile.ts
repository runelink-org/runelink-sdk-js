import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import { DmChannelIdSchema, ProfileIdSchema, ServerIdSchema } from "./ref.js";

// How a server or group DM channel shows someone, in place of the profile of a
// user's account. A server profile, which a member has in one server, only
// replaces the fields it has. A message profile, which messages link to,
// replaces every field and always has a display name. Neither changes who
// someone is, so show the username where you show a profile on its own.
export const ProfileSchema = Schema.Struct({
  id: ProfileIdSchema,
  display_name: NullDefault(Schema.String),
  updated_at: Timestamp,
});

// A profile with what is only shown where it is looked at on its own
export const FullProfileSchema = Schema.Struct({
  ...ProfileSchema.fields,
  // Plain text that can have several lines
  bio: NullDefault(Schema.String),
});

// A new message profile. Those that no message links to are deleted, from an
// hour after their last change.
export const NewProfileSchema = ExactStruct({
  display_name: Schema.String,
  bio: Schema.String.pipe(Schema.NullOr, Schema.optional),
});

// Changes a profile. Omitted fields are unchanged, and null clears one, except
// for a message profile's display name.
export const ProfileUpdateSchema = ExactStruct({
  display_name: Schema.String.pipe(Schema.NullOr, Schema.optional),
  bio: Schema.String.pipe(Schema.NullOr, Schema.optional),
});

// A message profile with the server or DM channel whose messages use it
export const OwnedProfileSchema = Schema.Union([
  Schema.Struct({
    host: HostSchema,
    server_id: ServerIdSchema,
    profile: ProfileSchema,
  }),
  Schema.Struct({
    host: HostSchema,
    dm_channel_id: DmChannelIdSchema,
    profile: ProfileSchema,
  }),
]);

export type Profile = typeof ProfileSchema.Type;
export type FullProfile = typeof FullProfileSchema.Type;
export type NewProfile = typeof NewProfileSchema.Type;
export type ProfileUpdate = typeof ProfileUpdateSchema.Type;
export type OwnedProfile = typeof OwnedProfileSchema.Type;
