import * as Schema from "effect/Schema";
import { Uuid } from "./primitives.js";
import { VoiceChannelRefSchema } from "./ref.js";
import { UserRefSchema } from "./user.js";

export const CallIdSchema = Uuid.pipe(Schema.brand("CallId"));
/**
 * One user's place in a call from one device. It stays the same when their
 * media connection is replaced.
 */
export const CallParticipantIdSchema = Uuid.pipe(
  Schema.brand("CallParticipantId")
);
/**
 * The SFU (selective forwarding unit) that forwards a call's media. It is new
 * each time that process starts.
 */
export const SfuIdSchema = Uuid.pipe(Schema.brand("SfuId"));

/** Media that a participant sends. */
export const CallStreamSchema = Schema.Struct({
  // Names the stream within its call. It has no other meaning.
  id: Schema.String,
  kind: Schema.Literal("audio"),
});

export const CallParticipantSchema = Schema.Struct({
  id: CallParticipantIdSchema,
  user_ref: UserRefSchema,
  // As their client says
  is_muted: Schema.Boolean,
  streams: Schema.Array(CallStreamSchema),
});

export const CallSchema = Schema.Struct({
  id: CallIdSchema,
  // Changes when the SFU is replaced, which ends every media connection.
  // Participants then join again with their `participant_id`.
  sfu_id: SfuIdSchema,
  // In the order they joined
  participants: Schema.Array(CallParticipantSchema),
});

/**
 * Who is in a voice channel's call, or `null` if it has none. It is always
 * sent whole. Keep the one with the highest `revision`, since replies and
 * updates can arrive out of order.
 */
export const ChannelCallSchema = Schema.Struct({
  voice_channel_ref: VoiceChannelRefSchema,
  revision: Schema.Int,
  call: Schema.NullOr(CallSchema),
});

/** The calls on a host in the servers that the user is in. */
export const HostCallsSchema = Schema.Struct({
  // Whether the host has calls, and so voice channels can be created on it
  is_available: Schema.Boolean,
  // Of channels that aren't listed, which have no call. Every newer update about
  // any call on the host has a higher one.
  revision: Schema.Int,
  calls: Schema.Array(ChannelCallSchema),
});

export const CallRequestSchema = Schema.Union([
  // Asks for a place in the call. A participant who lost their media
  // connection names their place to keep it, and gets a new one if it is gone.
  Schema.Struct({
    type: Schema.Literal("join"),
    participant_id: Schema.optional(CallParticipantIdSchema),
    is_muted: Schema.Boolean,
  }),
  Schema.Struct({
    type: Schema.Literal("negotiate"),
    participant_id: CallParticipantIdSchema,
    // Opens a new media connection, which replaces the participant's last.
    // Later offers for it leave this out.
    join_token: Schema.optional(Schema.String),
    // The offer as SDP
    offer: Schema.String,
    // The ID of the stream to receive in each receiving media section, by MID.
    // Streams of earlier offers that it leaves out are no longer received.
    receive: Schema.Record(Schema.String, Schema.String),
  }),
  // Tells others whether the participant is muted. Their client is what mutes
  // them.
  Schema.Struct({
    type: Schema.Literal("set_muted"),
    participant_id: CallParticipantIdSchema,
    is_muted: Schema.Boolean,
  }),
  Schema.Struct({
    type: Schema.Literal("leave"),
    participant_id: CallParticipantIdSchema,
  }),
]);

export const CallReplySchema = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("joined"),
    call: ChannelCallSchema,
    participant_id: CallParticipantIdSchema,
    // For one connection, within 30 seconds
    join_token: Schema.String,
    // The SFU that the token is for. If the call moves to another, join again.
    sfu_id: SfuIdSchema,
  }),
  // The answer as SDP
  Schema.Struct({
    type: Schema.Literal("negotiated"),
    answer: Schema.String,
  }),
  Schema.Struct({ type: Schema.Literal("muted_set") }),
  Schema.Struct({ type: Schema.Literal("left") }),
]);

export type CallId = typeof CallIdSchema.Type;
export type CallParticipantId = typeof CallParticipantIdSchema.Type;
export type SfuId = typeof SfuIdSchema.Type;
export type CallStream = typeof CallStreamSchema.Type;
export type CallParticipant = typeof CallParticipantSchema.Type;
export type Call = typeof CallSchema.Type;
export type ChannelCall = typeof ChannelCallSchema.Type;
export type HostCalls = typeof HostCallsSchema.Type;
export type CallRequest = typeof CallRequestSchema.Type;
export type CallReply = typeof CallReplySchema.Type;
