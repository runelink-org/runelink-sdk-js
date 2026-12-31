import * as Schema from "effect/Schema";
import * as Effect from "effect/Effect";
import { AssetSchema, AssetUrlsSchema } from "./asset.js";
import { MetadataSchema } from "./metadata.js";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp, Uuid } from "./primitives.js";
import { ProfileSchema } from "./profile.js";
import { MessageReactionsSchema } from "./reaction.js";
import {
  AssetIdSchema,
  MessageIdSchema,
  ProfileIdSchema,
  ServerThreadIdSchema,
  TextChannelIdSchema,
} from "./ref.js";
import { UserRefSchema, UserSchema } from "./user.js";

const replyPreviewFields = {
  author: Schema.NullOr(UserSchema),
  profile: NullDefault(ProfileSchema),
};

// The message that a reply is to, as of when the reply was read
export const MessageReplyPreviewSchema = Schema.Union([
  Schema.Struct({
    ...replyPreviewFields,
    body: Schema.String,
    deleted_at: Schema.Null,
  }),
  Schema.Struct({
    ...replyPreviewFields,
    body: Schema.Null,
    deleted_at: Timestamp,
  }),
]);

const messageFields = {
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  id: MessageIdSchema,
  // The host of the message's text channel
  host: HostSchema,
  text_channel_id: TextChannelIdSchema,
  author: Schema.NullOr(UserSchema),
  // The message profile that is shown in place of the author's own
  profile: NullDefault(ProfileSchema),
  // A message in the same text channel
  reply_to: Schema.NullOr(MessageIdSchema),
  // Set whenever `reply_to` is, by hosts that send it
  reply_preview: NullDefault(MessageReplyPreviewSchema),
  // The thread this message started, if it started one. Hosts don't send the
  // message again when the thread is created or deleted, since
  // `thread_upserted` and `thread_deleted` say so.
  thread_id: NullDefault(ServerThreadIdSchema),
  // In the order that the author chose. They are on the message's host, and any
  // that were deleted are left out, as are empty lists by hosts.
  attachments: Schema.Array(AssetSchema).pipe(
    Schema.withDecodingDefault(Effect.succeed([]))
  ),
  // Only in replies to requests for messages, and null if no one ever reacted.
  // Creating, editing, or deleting a message doesn't send them, since they
  // change with `reactions_updated`.
  reactions: NullDefault(MessageReactionsSchema),
  edited_at: NullDefault(Timestamp),
  created_at: Timestamp,
  // The time to show in place of `created_at`, which messages stay ordered by
  displayed_created_at: NullDefault(Timestamp),
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
};

export const ActiveMessageSchema = Schema.Struct({
  ...messageFields,
  body: Schema.String,
  deleted_at: Schema.Null,
});

export const DeletedMessageSchema = Schema.Struct({
  ...messageFields,
  body: Schema.Null,
  deleted_at: Timestamp,
});

// Both runtime validation and TypeScript narrowing enforce the content state.
export const MessageSchema = Schema.Union([
  ActiveMessageSchema,
  DeletedMessageSchema,
]);

// A message with the URLs of its attachments
export const MessageWithAssetUrlsSchema = Schema.Union([
  Schema.Struct({ ...ActiveMessageSchema.fields, ...AssetUrlsSchema.fields }),
  Schema.Struct({ ...DeletedMessageSchema.fields, ...AssetUrlsSchema.fields }),
]);

// Chosen by a message's sender so that a retry can't create it twice. Each key
// is used at most once on the text channel's host.
export const MessageIdempotencyKeySchema = Uuid.pipe(
  Schema.brand("MessageIdempotencyKey")
);
export type MessageIdempotencyKey = typeof MessageIdempotencyKeySchema.Type;

export const NewMessageSchema = Schema.Struct({
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  author: UserRefSchema,
  body: Schema.String,
  reply_to: MessageIdSchema.pipe(Schema.NullOr, Schema.optional),
  // Completed uploads to the asset store of the message's channel, in order
  attachments: Schema.Array(AssetIdSchema).pipe(Schema.optional),
  // A retry with the same key fails with a `RunelinkDuplicateMessageError`
  // instead of creating the message again, without comparing their contents.
  // Retrying a thread or post with the same key returns it instead. Never
  // returned in messages.
  idempotency_key: MessageIdempotencyKeySchema.pipe(
    Schema.NullOr,
    Schema.optional
  ),
  // A message profile of the server or DM channel to show in place of the
  // author's own. Only its admins can set this or `displayed_created_at`, and
  // neither can be changed afterwards.
  profile_id: ProfileIdSchema.pipe(Schema.NullOr, Schema.optional),
  // A time to show in place of when the message is sent, such as that of what
  // it was copied from
  displayed_created_at: Timestamp.pipe(Schema.NullOr, Schema.optional),
});

// A page of a text channel's messages, newest first, with the URLs of their
// attachments
export const MessagePageSchema = Schema.Struct({
  messages: Schema.Array(MessageSchema),
  // Whether the channel has messages before the oldest on this page
  has_more_before: Schema.Boolean,
  // Whether the channel has messages after the newest on this page
  has_more_after: Schema.Boolean,
  ...AssetUrlsSchema.fields,
});

export type ActiveMessage = typeof ActiveMessageSchema.Type;
export type DeletedMessage = typeof DeletedMessageSchema.Type;
export type Message = typeof MessageSchema.Type;
export type MessageWithAssetUrls = typeof MessageWithAssetUrlsSchema.Type;
export type NewMessage = typeof NewMessageSchema.Type;
export type MessagePage = typeof MessagePageSchema.Type;
export type MessageReplyPreview = typeof MessageReplyPreviewSchema.Type;

export const MessageUpdateSchema = ExactStruct({
  body: Schema.String.pipe(Schema.NullOr, Schema.optional),
  // Omitted preserves metadata; null clears it; an object replaces it.
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  // Omitted preserves the attachments; a list replaces them, in order. It may
  // have both the message's own and new ones, as in `NewMessageSchema`. Files
  // that were uploaded with the message are deleted if it leaves them out.
  attachments: Schema.Array(AssetIdSchema).pipe(Schema.optional),
  expected_updated_at: Timestamp,
});
export type MessageUpdate = typeof MessageUpdateSchema.Type;
