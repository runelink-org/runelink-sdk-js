import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { NullDefault, Timestamp } from "./primitives.js";
import {
  MessageIdSchema,
  ServerChannelIdSchema,
  ServerThreadIdSchema,
  TextChannelRefSchema,
} from "./ref.js";

/** Unread counts stop at this many messages. */
export const UNREAD_COUNT_LIMIT = 100;

/**
 * A message's place in its text channel, whose messages are ordered by
 * creation time, then ID.
 */
export const MessagePositionSchema = Schema.Struct({
  id: MessageIdSchema,
  created_at: Timestamp,
});

// Messages read on their own after a read position, oldest first, which
// hosts leave out when there are none
const MarksSchema = Schema.Array(MessagePositionSchema).pipe(
  Schema.withDecodingDefault(Effect.succeed([]))
);

/**
 * What a user has read in a text channel: every message up to the latest one
 * they have read, and the messages after it that they read on their own. Only
 * the user sees their read positions, which their home host keeps and only
 * moves forward.
 */
export const ReadPositionSchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  // The latest message up to which they have read every message, or null
  // before any, as in a thread they joined before it had messages. Marks are
  // kept either way.
  message: Schema.NullOr(MessagePositionSchema),
  // The messages after `message` that they read on their own. Moving
  // `message` past them drops them.
  marks: MarksSchema,
});

/**
 * A user's read position in a text channel, with how far the channel has gone
 * past it.
 */
export const ReadPositionSummarySchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  // The server channel that owns the text channel, or the thread's parent
  channel_id: NullDefault(ServerChannelIdSchema),
  // The thread that owns the text channel, if one does
  thread_id: NullDefault(ServerThreadIdSchema),
  // The latest message up to which the user has read every message, or null
  // before any
  read_message: Schema.NullOr(MessagePositionSchema),
  // The messages after `read_message` that the user read on their own
  read_marks: MarksSchema,
  // The channel's latest message, unless it has none
  latest_message: Schema.NullOr(MessagePositionSchema),
  // The unread messages after `read_message`, leaving out those in
  // `read_marks`, deleted messages, and the user's own, up to
  // `UNREAD_COUNT_LIMIT`. An archived thread counts none, and a forum leaves
  // out its closed posts.
  unread_count: Schema.Finite.check(Schema.isUint32()),
});

export type MessagePosition = typeof MessagePositionSchema.Type;
export type ReadPosition = typeof ReadPositionSchema.Type;
export type ReadPositionSummary = typeof ReadPositionSummarySchema.Type;

// The whole seconds, as milliseconds since the epoch, and the digits of the
// fraction past them, keeping the host's full precision
function positionTime(timestamp: string): [number, string] {
  const [, seconds = "", fraction = "", offset = ""] =
    /^(.*:\d\d)(?:\.(\d+))?(Z|[+-]\d\d:\d\d)$/u.exec(timestamp) ?? [];
  return [Date.parse(`${seconds}${offset}`), fraction.replace(/0+$/u, "")];
}

/**
 * Orders message positions in a text channel as hosts do, by `created_at`,
 * then `id`. Read positions only move forward, so keep the later of two, with
 * the marks of both that are after it.
 */
export function compareMessagePositions(
  a: MessagePosition,
  b: MessagePosition
): number {
  const [aSeconds, aFraction] = positionTime(a.created_at);
  const [bSeconds, bFraction] = positionTime(b.created_at);
  if (aSeconds !== bSeconds) return aSeconds - bSeconds;
  const width = Math.max(aFraction.length, bFraction.length);
  const [aDigits, bDigits] = [
    aFraction.padEnd(width, "0"),
    bFraction.padEnd(width, "0"),
  ];
  if (aDigits !== bDigits) return aDigits < bDigits ? -1 : 1;
  const [aId, bId] = [a.id.toLowerCase(), b.id.toLowerCase()];
  if (aId === bId) return 0;
  return aId < bId ? -1 : 1;
}
