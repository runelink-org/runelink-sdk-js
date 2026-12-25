import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import { ExactStruct, Timestamp } from "./primitives.js";
import { UserRefSchema } from "./user.js";

// Who a server's ban keeps out: a user, or everyone on a host.
export const ServerBanTargetSchema = ExactStruct({
  host: HostSchema,
  // Everyone on the host if omitted.
  user_name: Schema.optional(Schema.String),
});

export const ServerBanSchema = Schema.Struct({
  target: ServerBanTargetSchema,
  creator: UserRefSchema,
  created_at: Timestamp,
});

export type ServerBanTarget = typeof ServerBanTargetSchema.Type;
export type ServerBan = typeof ServerBanSchema.Type;
