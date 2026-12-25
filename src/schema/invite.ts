import * as Schema from "effect/Schema";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import { UserRefSchema } from "./user.js";

/** How many days an invite for one person lasts by default. */
export const SINGLE_USE_INVITE_LIFETIME_DAYS = 30;
/** How many days an invite for several people lasts by default. */
export const MULTI_USE_INVITE_LIFETIME_DAYS = 90;

export const ServerInviteUseSchema = Schema.Struct({
  user_ref: UserRefSchema,
  used_at: Timestamp,
});

// An invite to a private server, which only its admins see.
export const ServerInviteSchema = Schema.Struct({
  code: Schema.String,
  // The only user who can use it, if it is for one.
  user_ref: NullDefault(UserRefSchema),
  // Unlimited if null.
  max_uses: NullDefault(Schema.Int),
  creator: UserRefSchema,
  created_at: Timestamp,
  // Never if null.
  expires_at: NullDefault(Timestamp),
  revoked_at: NullDefault(Timestamp),
  // Who joined with it, in order.
  uses: Schema.Array(ServerInviteUseSchema),
});

export const NewServerInviteSchema = ExactStruct({
  // Only lets this user join, once.
  user_ref: Schema.optional(UserRefSchema),
  // Unlimited if omitted, unless the invite is for one user.
  max_uses: Schema.optional(Schema.Int),
  // Null for never. If omitted, it lasts the default time.
  expires_at: Timestamp.pipe(Schema.NullOr, Schema.optional),
});

// Can be made after the invite expired, which makes it work again.
export const ServerInviteUpdateSchema = ExactStruct({
  // Null for never.
  expires_at: Schema.NullOr(Timestamp),
});

export type ServerInviteUse = typeof ServerInviteUseSchema.Type;
export type ServerInvite = typeof ServerInviteSchema.Type;
export type NewServerInvite = typeof NewServerInviteSchema.Type;
export type ServerInviteUpdate = typeof ServerInviteUpdateSchema.Type;
