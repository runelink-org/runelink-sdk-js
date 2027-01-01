import * as Schema from "effect/Schema";
import { detailsUpdateFields } from "./edit.js";
import { MetadataSchema } from "./metadata.js";
import { HostSchema } from "./host.js";
import { ExactStruct, NullDefault, Timestamp } from "./primitives.js";
import {
  ServerChannelIdSchema,
  ServerIdSchema,
  TextChannelIdSchema,
  VoiceChannelIdSchema,
} from "./ref.js";

export const ServerChannelKindSchema = Schema.Literals([
  "text",
  "category",
  "forum",
  "document",
  "voice",
]);

const serverChannelFields = {
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  id: ServerChannelIdSchema,
  // The host of the channel's server
  host: HostSchema,
  server_id: ServerIdSchema,
  title: Schema.String,
  description: NullDefault(Schema.String),
  // The parent category, or null at the server root
  parent_channel_id: Schema.NullOr(ServerChannelIdSchema),
  // Ordering among siblings, by `position` then `id`
  position: Schema.Int,
  created_at: Timestamp,
  // Preserve sub-millisecond precision for edit preconditions.
  updated_at: Timestamp,
};

// A channel in a server's category tree. Text channels own exactly one
// underlying text channel; categories own none. Forums hold posts, each a
// titled thread created along with its starter message, and own one text
// channel that holds only those starter messages. Documents hold a single
// `Document` and own no underlying channel. Voice channels own exactly one
// underlying voice channel, which calls run in.
export const ServerChannelSchema = Schema.Union([
  Schema.Struct({
    ...serverChannelFields,
    kind: Schema.Literal("text"),
    text_channel_id: TextChannelIdSchema,
  }),
  Schema.Struct({
    ...serverChannelFields,
    kind: Schema.Literal("category"),
  }),
  Schema.Struct({
    ...serverChannelFields,
    kind: Schema.Literal("forum"),
    text_channel_id: TextChannelIdSchema,
  }),
  Schema.Struct({
    ...serverChannelFields,
    kind: Schema.Literal("document"),
  }),
  Schema.Struct({
    ...serverChannelFields,
    kind: Schema.Literal("voice"),
    voice_channel_id: VoiceChannelIdSchema,
  }),
]);

// The Markdown text of a document channel, which its members read and the
// server's admins edit. Changing it also changes its channel, which is how
// clients hear about it.
export const DocumentSchema = Schema.Struct({
  body: Schema.String,
  // When the text last changed, precise enough for edit preconditions
  updated_at: Timestamp,
});

// Replaces a document's text, unless it changed since `expected_updated_at`
export const DocumentUpdateSchema = ExactStruct({
  expected_updated_at: Timestamp,
  body: Schema.String,
});

// A new server channel, placed after its future siblings
export const NewServerChannelSchema = Schema.Struct({
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
  kind: ServerChannelKindSchema,
  title: Schema.String,
  description: Schema.String.pipe(Schema.NullOr, Schema.optional),
  parent_channel_id: Schema.NullOr(ServerChannelIdSchema),
});

// Moves a server channel, with its subtree, to an index among the children of
// `parent_channel_id`. Indices past the end place it last.
export const ServerChannelMoveSchema = Schema.Struct({
  parent_channel_id: Schema.NullOr(ServerChannelIdSchema),
  // A u32 on the host
  index: Schema.Finite.check(Schema.isUint32()),
});

export type ServerChannelKind = typeof ServerChannelKindSchema.Type;
export type ServerChannel = typeof ServerChannelSchema.Type;
export type NewServerChannel = typeof NewServerChannelSchema.Type;
export type Document = typeof DocumentSchema.Type;
export type DocumentUpdate = typeof DocumentUpdateSchema.Type;
export type ServerChannelMove = typeof ServerChannelMoveSchema.Type;

export const ServerChannelUpdateSchema = ExactStruct({
  ...detailsUpdateFields,
  metadata: MetadataSchema.pipe(Schema.NullOr, Schema.optional),
});
export type ServerChannelUpdate = typeof ServerChannelUpdateSchema.Type;
