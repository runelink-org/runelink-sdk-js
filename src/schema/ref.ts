import type * as Brand from "effect/Brand";
import * as Schema from "effect/Schema";
import { HostSchema } from "./host.js";
import type { Host } from "./host.js";
import { Uuid } from "./primitives.js";

// IDs are only unique among resources of one kind on one host. Each kind has
// its own type, so an ID of one kind can't be used for another.
export const ServerIdSchema = Uuid.pipe(Schema.brand("ServerId"));
export const ServerChannelIdSchema = Uuid.pipe(Schema.brand("ServerChannelId"));
export const TextChannelIdSchema = Uuid.pipe(Schema.brand("TextChannelId"));
export const VoiceChannelIdSchema = Uuid.pipe(Schema.brand("VoiceChannelId"));
export const MessageIdSchema = Uuid.pipe(Schema.brand("MessageId"));
export const DmChannelIdSchema = Uuid.pipe(Schema.brand("DmChannelId"));
export const ServerThreadIdSchema = Uuid.pipe(Schema.brand("ServerThreadId"));
export const AssetIdSchema = Uuid.pipe(Schema.brand("AssetId"));
export const ProfileIdSchema = Uuid.pipe(Schema.brand("ProfileId"));

export type ServerId = typeof ServerIdSchema.Type;
export type ServerChannelId = typeof ServerChannelIdSchema.Type;
export type TextChannelId = typeof TextChannelIdSchema.Type;
export type VoiceChannelId = typeof VoiceChannelIdSchema.Type;
export type MessageId = typeof MessageIdSchema.Type;
export type DmChannelId = typeof DmChannelIdSchema.Type;
export type ServerThreadId = typeof ServerThreadIdSchema.Type;
export type AssetId = typeof AssetIdSchema.Type;
export type ProfileId = typeof ProfileIdSchema.Type;

/** The ID of a resource of any kind. */
export type ResourceId =
  | ServerId
  | ServerChannelId
  | TextChannelId
  | VoiceChannelId
  | MessageId
  | DmChannelId
  | ServerThreadId
  | AssetId
  | ProfileId;

/**
 * A resource's owning host and its ID, which is only unique on that host.
 * Together they identify the resource across hosts.
 */
export interface ResourceRef<Id extends ResourceId> {
  readonly host: Host;
  readonly id: Id;
}

function resourceRefSchema<Id extends Schema.Top>(id: Id) {
  return Schema.Struct({ host: HostSchema, id });
}

export const ServerRefSchema = resourceRefSchema(ServerIdSchema);
export const ServerChannelRefSchema = resourceRefSchema(ServerChannelIdSchema);
export const TextChannelRefSchema = resourceRefSchema(TextChannelIdSchema);
export const VoiceChannelRefSchema = resourceRefSchema(VoiceChannelIdSchema);
export const MessageRefSchema = resourceRefSchema(MessageIdSchema);
export const DmChannelRefSchema = resourceRefSchema(DmChannelIdSchema);
export const ServerThreadRefSchema = resourceRefSchema(ServerThreadIdSchema);
export const AssetRefSchema = resourceRefSchema(AssetIdSchema);
export const ProfileRefSchema = resourceRefSchema(ProfileIdSchema);

export type ServerRef = ResourceRef<ServerId>;
export type ServerChannelRef = ResourceRef<ServerChannelId>;
export type TextChannelRef = ResourceRef<TextChannelId>;
export type VoiceChannelRef = ResourceRef<VoiceChannelId>;
export type MessageRef = ResourceRef<MessageId>;
export type DmChannelRef = ResourceRef<DmChannelId>;
export type ServerThreadRef = ResourceRef<ServerThreadId>;
export type AssetRef = ResourceRef<AssetId>;
export type ProfileRef = ResourceRef<ProfileId>;

declare const resourceKeyId: unique symbol;

/**
 * A string that identifies a resource across hosts, such as a map key. Keys
 * of different kinds of resources have different types.
 */
export type ResourceKey<Id extends ResourceId> = Brand.Branded<
  string,
  "ResourceKey"
> & { readonly [resourceKeyId]: Id };

/**
 * The key of a resource or reference. Servers, channels, threads, and
 * messages are their own references.
 */
export function resourceKey<Id extends ResourceId>(
  ref: ResourceRef<Id>
): ResourceKey<Id> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Keys are only made here, and the kind is a type-level marker.
  return `${ref.id}@${ref.host}` as ResourceKey<Id>;
}

/** The server that a channel is in, which is on the channel's host. */
export function serverRefOf(channel: {
  readonly host: Host;
  readonly server_id: ServerId;
}): ServerRef {
  return { host: channel.host, id: channel.server_id };
}

/**
 * The text channel that a server text channel or DM channel owns, or that a
 * message is in, which is on the same host.
 */
export function textChannelRefOf(owner: {
  readonly host: Host;
  readonly text_channel_id: TextChannelId;
}): TextChannelRef {
  return { host: owner.host, id: owner.text_channel_id };
}

/** The voice channel that a server voice channel owns, on the same host. */
export function voiceChannelRefOf(owner: {
  readonly host: Host;
  readonly voice_channel_id: VoiceChannelId;
}): VoiceChannelRef {
  return { host: owner.host, id: owner.voice_channel_id };
}
