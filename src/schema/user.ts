import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";

export const UserRoleSchema = Schema.Literals(["user", "admin"]);

export const UserRefSchema = Schema.Struct({
  name: Schema.String,
  host: HostSchema,
});

export const UserSchema = Schema.Struct({
  name: Schema.String,
  host: HostSchema,
  // Shown in place of the name, and not unique
  display_name: NullDefault(Schema.String),
  role: UserRoleSchema,
  created_at: Timestamp,
  updated_at: Timestamp,
  synced_at: Schema.NullOr(Timestamp),
});

export const NewUserSchema = Schema.Struct({
  name: Schema.String,
  host: HostSchema,
  display_name: Schema.String.pipe(Schema.NullOr, Schema.optional),
  role: UserRoleSchema,
});

// Changes a user. An omitted display name is unchanged, and null clears it.
export const UserUpdateSchema = ExactStruct({
  display_name: Schema.String.pipe(Schema.NullOr, Schema.optional),
});

export type UserRole = typeof UserRoleSchema.Type;
export type UserRef = typeof UserRefSchema.Type;
export type User = typeof UserSchema.Type;
export type NewUser = typeof NewUserSchema.Type;
export type UserUpdate = typeof UserUpdateSchema.Type;
