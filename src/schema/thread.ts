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
// which stays there. In a forum, threads are posts, whose starter message is
// sent along with the thread.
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
  // When the starter message was sent, which places it in the parent's text
  // channel along with its ID
  starter_created_at: NullDefault(Timestamp),
  // The starter message as it is now, while it exists
  starter_preview: NullDefault(MessageReplyPreviewSchema),
  // Without one, clients show the start of the starter message instead
  title: NullDefault(Schema.String),
  // Who started it, unless they were deleted
  creator: Schema.NullOr(UserSchema),
  // A new message in an archived thread reopens it
  archived_at: Schema.NullOr(Timestamp),
  // Its messages that aren't deleted, as of when it was read
  message_count: Schema.Finite.check(Schema.isUint32()),
  // Its latest message, as of when it was read
  latest_message: Schema.NullOr(MessagePositionSchema),
  created_at: Timestamp,
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
});

// A new thread beneath a parent server channel, started and joined by the
// requesting user. Threads in text channels need a `starter_message_id` in the
// parent's text channel, which can start only one thread. Posts in forums
// need a `title` and a `starter_message`.
export const NewServerThreadSchema = Schema.Struct({
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  starter_message_id: MessageIdSchema.pipe(Schema.NullOr, Schema.optional),
  // Sent in the parent's text channel along with the thread by its creator.
  // Its idempotency key keeps retries from starting the thread twice.
  starter_message: NewMessageSchema.pipe(Schema.NullOr, Schema.optional),
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
  // Sent in the thread along with it by its creator, only in text channels
  first_message: NewMessageSchema.pipe(Schema.NullOr, Schema.optional),
});

// A thread that was just created, with the messages sent along with it
export const CreatedServerThreadSchema = Schema.Struct({
  thread: ServerThreadSchema,
  starter_message: NullDefault(MessageSchema),
  first_message: NullDefault(MessageSchema),
});

// What a page of threads is sorted by. `latest_activity`: when its latest
// message was sent, or when it was created if it has none. `created`: when it
// was created.
export const ServerThreadSortSchema = Schema.Literals([
  "latest_activity",
  "created",
]);

export const SortDirectionSchema = Schema.Literals(["descending", "ascending"]);

// Requires a thread page query's whole cursor or none of it, as hosts do,
// also for schemas that spread the query's fields
export const ThreadPageCursorCheck = Schema.makeFilter(
  (page: {
    readonly after_time?: string | null;
    readonly after_id?: string | null;
  }) =>
    (page.after_time == null) === (page.after_id == null) ||
    "A thread page cursor needs both after_time and after_id"
);

// Which page of the threads beneath a server channel to get, and how they are
// sorted and filtered. Pages continue after the `next` cursor of the page
// before them, with the same sorting and filters.
export const ServerThreadPageQuerySchema = Schema.Struct({
  // Defaults to latest activity
  sort: ServerThreadSortSchema.pipe(Schema.optional),
  // Defaults to descending, newest first
  direction: SortDirectionSchema.pipe(Schema.optional),
  // Whether the requesting user's unread threads come before the others, each
  // sorted the same way. As in read position summaries, a thread is unread if
  // its starter message is, or, if they are in it, its other messages, unless
  // it is archived. One read between pages is listed again among the read ones.
  // Defaults to false.
  unread_first: Schema.Boolean.pipe(Schema.optional),
  // Only archived threads, or only those that aren't. Without it, both.
  archived: Schema.Boolean.pipe(Schema.NullOr, Schema.optional),
  // Only threads the requesting user is in, or only those they aren't.
  // Without it, both.
  joined: Schema.Boolean.pipe(Schema.NullOr, Schema.optional),
  // Only threads with this text in their title, ignoring case. Blank text
  // filters nothing.
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
  // Only threads started by users with this text in their username or the name
  // shown for them, ignoring case: that of the profile that the starter message
  // links to, if it is theirs, or else their display name in the server. If it
  // has an `@`, usernames are searched as `name@host`. Blank text filters
  // nothing.
  creator: Schema.String.pipe(Schema.NullOr, Schema.optional),
  // Whether `creator` is a whole display name, username, `@host`, or
  // `name@host`, rather than part of one. Defaults to false.
  creator_exact: Schema.Boolean.pipe(Schema.optional),
  // The cursor to continue after, both of these fields or neither
  after_time: Timestamp.pipe(Schema.NullOr, Schema.optional),
  after_id: ServerThreadIdSchema.pipe(Schema.NullOr, Schema.optional),
  // The cursor's `after_unread`, for pages with unread threads first
  after_unread: Schema.Boolean.pipe(Schema.optional),
  // At most this many threads, at least 1. Without it, the channel's host
  // picks a default, and it lowers limits above its maximum.
  limit: Schema.Finite.check(
    Schema.isUint32(),
    Schema.isGreaterThanOrEqualTo(1)
  ).pipe(Schema.NullOr, Schema.optional),
}).check(ThreadPageCursorCheck);

// Where a page of threads ends: the sorted time and ID of its last thread, and,
// with unread threads first, whether it was one of them
export const ServerThreadPageCursorSchema = Schema.Struct({
  after_time: Timestamp,
  after_id: ServerThreadIdSchema,
  after_unread: Schema.Boolean,
});

// A page of threads beneath a server channel
export const ServerThreadPageSchema = Schema.Struct({
  threads: Schema.Array(ServerThreadSchema),
  // Where the next page starts, unless this is the last
  next: NullDefault(ServerThreadPageCursorSchema),
});

// Omitted fields are unchanged, and null clears the title or metadata.
export const ServerThreadUpdateSchema = ExactStruct({
  expected_updated_at: Timestamp,
  title: Schema.String.pipe(Schema.NullOr, Schema.optional),
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  // Archives or reopens the thread
  archived: Schema.Boolean.pipe(Schema.NullOr, Schema.optional),
});

export type ServerThread = typeof ServerThreadSchema.Type;
export type NewServerThread = typeof NewServerThreadSchema.Type;
export type CreatedServerThread = typeof CreatedServerThreadSchema.Type;
export type ServerThreadUpdate = typeof ServerThreadUpdateSchema.Type;
export type ServerThreadSort = typeof ServerThreadSortSchema.Type;
export type SortDirection = typeof SortDirectionSchema.Type;
export type ServerThreadPageQuery = typeof ServerThreadPageQuerySchema.Type;
export type ServerThreadPageCursor = typeof ServerThreadPageCursorSchema.Type;
export type ServerThreadPage = typeof ServerThreadPageSchema.Type;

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
