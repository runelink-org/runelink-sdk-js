import * as Schema from "effect/Schema";
import { TextChannelRefSchema } from "./ref.js";
import { UserRefSchema } from "./user.js";

/**
 * How often to send `presence_typing_update` while the user is typing in any
 * text channel, even if they haven't changed.
 */
export const TYPING_HEARTBEAT_INTERVAL_MS = 5000;
/** The most text channels a user can be typing in at once. */
export const MAX_TYPING_CHANNELS = 10;

/** A user's presence status, as other users see it. */
export const PresenceStatusSchema = Schema.Literals([
  "online",
  "do_not_disturb",
  "offline",
]);

/**
 * The presence status a user chose for themselves while they are online.
 * `invisible` is shown to other users as offline. Users are online again
 * whenever they come back after being offline.
 */
export const ChosenPresenceStatusSchema = Schema.Literals([
  "online",
  "do_not_disturb",
  "invisible",
]);

export const UserPresenceStatusSchema = Schema.Struct({
  user_ref: UserRefSchema,
  status: PresenceStatusSchema,
});

/**
 * The users typing in a text channel, which may include the authenticated
 * user. A newer list replaces an older one, and channels with none sent have
 * no one typing.
 */
export const ChannelTypingSchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  user_refs: Schema.Array(UserRefSchema),
});

export type PresenceStatus = typeof PresenceStatusSchema.Type;
export type ChosenPresenceStatus = typeof ChosenPresenceStatusSchema.Type;
export type UserPresenceStatus = typeof UserPresenceStatusSchema.Type;
export type ChannelTyping = typeof ChannelTypingSchema.Type;
