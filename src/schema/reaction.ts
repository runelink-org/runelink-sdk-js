import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Timestamp } from "./primitives.js";
import { MessageIdSchema, TextChannelRefSchema } from "./ref.js";
import { UserRefSchema } from "./user.js";

// How many users reacted to a message with an emoji
export const ReactionCountSchema = Schema.Struct({
  emoji: Schema.String,
  count: Schema.Int,
});

const reactionFields = {
  // In the order of the oldest reaction that each emoji still has
  counts: Schema.Array(ReactionCountSchema),
  // When someone last reacted or took a reaction back. Replies and updates may
  // arrive out of order, so keep the later ones. Deleting an account removes
  // its reactions without changing this, so on a tie, keep the one that arrived
  // last. The Unix epoch if no one ever reacted.
  updated_at: Timestamp,
};

export const MessageReactionsSchema = Schema.Struct({
  ...reactionFields,
  // The emoji that the user who asked reacted with
  own: Schema.Array(Schema.String).pipe(
    Schema.withDecodingDefault(Effect.succeed([]))
  ),
});

export const ReactionChangeSchema = Schema.Struct({
  user_ref: UserRefSchema,
  emoji: Schema.String,
  // Whether the user now reacts with the emoji, or no longer does
  reacted: Schema.Boolean,
});

// Changed reactions to messages of a text channel, which are sent together if
// they change in quick succession
export const ReactionsUpdateSchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  messages: Schema.Array(
    Schema.Struct({
      message_id: MessageIdSchema,
      ...reactionFields,
      // What led to these reactions, with only the latest change of each user
      // and emoji. Updates are the same for everyone, so they have this in
      // place of `own`.
      changes: Schema.Array(ReactionChangeSchema),
    })
  ),
});

export type ReactionCount = typeof ReactionCountSchema.Type;
export type MessageReactions = typeof MessageReactionsSchema.Type;
export type ReactionChange = typeof ReactionChangeSchema.Type;
export type ReactionsUpdate = typeof ReactionsUpdateSchema.Type;
