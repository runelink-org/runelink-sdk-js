import * as Schema from "effect/Schema";
import { Timestamp } from "./primitives.js";
import { MessageIdSchema, TextChannelRefSchema } from "./ref.js";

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

/**
 * The latest message a user has read in a text channel. Only the user sees
 * their read positions, which their home host keeps and only moves forward.
 */
export const ReadPositionSchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  message: MessagePositionSchema,
});

/**
 * A user's read position in a text channel, with how far the channel has gone
 * past it.
 */
export const ReadPositionSummarySchema = Schema.Struct({
  text_channel_ref: TextChannelRefSchema,
  // The latest message the user has read, unless they have read none
  read_message: Schema.NullOr(MessagePositionSchema),
  // The channel's latest message, unless it has none
  latest_message: Schema.NullOr(MessagePositionSchema),
  // The messages after the read position, leaving out deleted messages and
  // the user's own, up to `UNREAD_COUNT_LIMIT`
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
 * then `id`. Read positions only move forward, so keep the later of two.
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
