import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { ExactStruct, HttpUrl, Timestamp } from "./primitives.js";
import { AssetIdSchema } from "./ref.js";

/** The most assets that can be attached to a message. */
export const MAX_ATTACHMENTS = 10;

const ByteCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));

export const NewAssetSchema = Schema.Struct({
  // Never a path
  name: Schema.String,
  // The media type that the uploader said it has, which nothing checks, such as
  // "application/octet-stream" if it isn't known
  content_type: Schema.String,
  // An upload of any other size is refused.
  size: ByteCount,
});

// A file in the asset store of a channel, which whoever can read the channel
// can download
export const AssetSchema = Schema.Struct({
  id: AssetIdSchema,
  ...NewAssetSchema.fields,
});

// Where to upload a new asset's file, with a `PUT` request whose body is the
// file. The asset can be used once `assets_complete` succeeds after that. The
// URL works without logging in, so it must be kept secret.
export const AssetUploadSchema = Schema.Struct({
  asset: AssetSchema,
  url: HttpUrl,
  // When the URL stops working for new requests
  expires_at: Timestamp,
});

// Where to download an asset's file, which supports ranges. The URL works
// without logging in, so it must be kept secret.
export const AssetUrlSchema = Schema.Struct({
  asset_id: AssetIdSchema,
  url: HttpUrl,
  // When the URL stops working for new requests
  expires_at: Timestamp,
});

// URLs to download attachments of messages with, without requesting them. The
// URLs of any others can still be requested.
export const AssetUrlsSchema = Schema.Struct({
  asset_urls: Schema.Array(AssetUrlSchema).pipe(
    Schema.withDecodingDefault(Effect.succeed([]))
  ),
  // Assets whose URLs take longer to sign, so they follow in an
  // `asset_urls_updated`, unless that fails. Replies only have these if their
  // request allowed it, and wait for the URLs otherwise.
  deferred_asset_urls: Schema.Array(AssetIdSchema).pipe(
    Schema.withDecodingDefault(Effect.succeed([]))
  ),
});

export const AssetLimitSchema = Schema.Struct({
  bytes: ByteCount,
  // Whether it is the host's default, which its configuration sets
  is_default: Schema.Boolean,
});

// How much a user can upload to a host
export const UserAssetLimitsSchema = Schema.Struct({
  // For each file
  file_size: AssetLimitSchema,
  // For each day, in UTC
  daily_upload: AssetLimitSchema,
  // What counts towards the daily limit so far. Small files count as a few KiB.
  uploaded_today_bytes: ByteCount,
});

// How much an asset store can hold
export const AssetStoreLimitsSchema = Schema.Struct({
  // In bytes, or null without a limit, which is the default
  total_size: Schema.NullOr(ByteCount),
  // What counts towards the limit now. Small files count as a few KiB.
  used_bytes: ByteCount,
});

// In bytes. Omitted preserves the limit; null restores the host's default,
// which is no limit for asset stores.
const LimitUpdate = ByteCount.pipe(Schema.NullOr, Schema.optional);

export const UserAssetLimitsUpdateSchema = ExactStruct({
  file_size: LimitUpdate,
  daily_upload: LimitUpdate,
});

export const AssetStoreLimitsUpdateSchema = ExactStruct({
  total_size: LimitUpdate,
});

export type AssetLimit = typeof AssetLimitSchema.Type;
export type UserAssetLimits = typeof UserAssetLimitsSchema.Type;
export type AssetStoreLimits = typeof AssetStoreLimitsSchema.Type;
export type UserAssetLimitsUpdate = typeof UserAssetLimitsUpdateSchema.Type;
export type AssetStoreLimitsUpdate = typeof AssetStoreLimitsUpdateSchema.Type;
export type Asset = typeof AssetSchema.Type;
export type NewAsset = typeof NewAssetSchema.Type;
export type AssetUpload = typeof AssetUploadSchema.Type;
export type AssetUrl = typeof AssetUrlSchema.Type;
export type AssetUrls = typeof AssetUrlsSchema.Type;
