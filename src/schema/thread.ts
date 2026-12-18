import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import {
  MessageReplyPreviewSchema,
  MessageSchema,
  NewMessageSchema,
} from "./message.js";
import { MetadataSchema } from "./metadata.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import { MessagePositionSchema } from "./read-position.js";
import {
  MessageIdSchema,
  ServerChannelIdSchema,
  ServerIdSchema,
  ServerThreadIdSchema,
  TextChannelIdSchema,
} from "./ref.js";
import { UserSchema } from "./user.js";

// How many characters of its starter message an untitled thread shows
const UNTITLED_THREAD_TITLE_LENGTH = 100;

// A conversation beneath a parent server channel, outside the category tree,
// with its own text channel on the same host. Access follows its server.
// Threads in text channels start from a message in the parent's text channel,
// which stays there.
export const ServerThreadSchema = Schema.Struct({
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  id: ServerThreadIdSchema,
  // The host of the thread's server
  host: HostSchema,
  server_id: ServerIdSchema,
  parent_channel_id: ServerChannelIdSchema,
  // The text channel that holds its messages
  text_channel_id: TextChannelIdSchema,
  // The message in the parent's text channel that it started from, if any
  starter_message_id: Schema.NullOr(MessageIdSchema),
  // The starter message as it is now, while it exists
  starter_preview: NullDefault(MessageReplyPreviewSchema),
  // Without one, clients show the start of the starter message instead
  title: NullDefault(Schema.String),
  // Who started it, unless they were deleted
  creator: Schema.NullOr(UserSchema),
  // Archived threads take no new messages until they are reopened
  archived_at: Schema.NullOr(Timestamp),
  // Its messages that aren't deleted, as of when it was read
  message_count: Schema.Finite.check(Schema.isUint32()),
  // Its latest message, as of when it was read
  latest_message: Schema.NullOr(MessagePositionSchema),
  created_at: Timestamp,
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
});

// A new thread beneath a parent server channel, started by the requesting
// user. Threads in text channels need a starter message in the parent's text
// channel, which can start only one thread.
export const NewServerThreadSchema = Schema.Struct({
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  starter_message_id: MessageIdSchema.pipe(Schema.NullOr, Schema.optional),
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
  // Sent along with the thread by its creator
  first_message: NewMessageSchema.pipe(Schema.NullOr, Schema.optional),
});

// A thread that was just created, with its first message if one was sent
export const CreatedServerThreadSchema = Schema.Struct({
  thread: ServerThreadSchema,
  first_message: NullDefault(MessageSchema),
});

// Omitted fields are unchanged, and null clears the title or metadata.
export const ServerThreadUpdateSchema = ExactStruct({
  expected_updated_at: Timestamp,
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  // Archives or reopens the thread
  archived: Schema.Boolean.pipe(Schema.optional),
});

export type ServerThread = typeof ServerThreadSchema.Type;
export type NewServerThread = typeof NewServerThreadSchema.Type;
export type CreatedServerThread = typeof CreatedServerThreadSchema.Type;
export type ServerThreadUpdate = typeof ServerThreadUpdateSchema.Type;

/**
 * The title to show for a thread: its own, or the first line of its starter
 * message with text, cut to 100 characters, as
 * hosts show it.
 */
export function threadTitle(
  thread: Pick<ServerThread, "title" | "starter_preview">
): string {
  if (thread.title !== null) return thread.title;
  const line = (thread.starter_preview?.body ?? "")
    .split("\n")
    .map((text) => text.trim())
    .find((text) => text !== "");
  if (line === undefined) return "Untitled thread";
  // oxlint-disable-next-line typescript/no-misused-spread -- Hosts count characters by code point.
  const characters = [...line];
  return characters.length > UNTITLED_THREAD_TITLE_LENGTH
    ? `${characters.slice(0, UNTITLED_THREAD_TITLE_LENGTH).join("")}…`
    : line;
}
