import * as Schema from "effect/Schema";
import { MessageUpdateSchema } from "./schema/message.js";
import { ServerUpdateSchema } from "./schema/server.js";
import { ServerChannelUpdateSchema } from "./schema/channel.js";
import { HostSchema } from "./schema/host.js";
import { ExactStruct, Timestamp, Uuid } from "./schema/primitives.js";
import {
  ApiTokenUpdateSchema,
  AppAuthorizationPreviewSchema,
  AppAuthorizationRequestSchema,
  AppAuthorizationSchema,
  AssetIdSchema,
  AssetRefSchema,
  AssetSchema,
  AssetStoreLimitsSchema,
  AssetStoreLimitsUpdateSchema,
  AssetUploadSchema,
  AssetUrlSchema,
  AssetUrlsSchema,
  AuthTokenPasswordRequestSchema,
  AuthTokenRefreshRequestSchema,
  CallReplySchema,
  CallRequestSchema,
  ChannelCallSchema,
  ChannelTypingSchema,
  ChosenPresenceStatusSchema,
  CreatedApiTokenSchema,
  DmChannelIdSchema,
  DmChannelMemberSchema,
  DmChannelMembershipSchema,
  DmChannelRefSchema,
  DmChannelSchema,
  DmChannelUpdateSchema,
  FullDmChannelMembershipSchema,
  FullProfileSchema,
  FullServerMembershipSchema,
  DmChannelMembershipUpdateSchema,
  NewDmChannelMembershipSchema,
  NewDmChannelSchema,
  HostCallsSchema,
  JwksResponseSchema,
  LinkedAccountLoginSchema,
  LoginIdSchema,
  LoginSchema,
  LoginSessionIdSchema,
  LoginSessionSchema,
  MessageIdSchema,
  MessagePageSchema,
  MessageSchema,
  MessageWithAssetUrlsSchema,
  NewApiTokenSchema,
  NewAppAuthorizationSchema,
  NewAssetSchema,
  NewLinkedAccountSchema,
  NewMessageSchema,
  NewPasswordSchema,
  NewProfileSchema,
  NewServerInviteSchema,
  NewServerMembershipSchema,
  ServerMembershipUpdateSchema,
  NewServerChannelSchema,
  NewServerSchema,
  NewUserSchema,
  OidcDiscoveryDocumentSchema,
  OwnedProfileSchema,
  ProfileRefSchema,
  ProfileUpdateSchema,
  ReadPositionSchema,
  ReadPositionSummarySchema,
  CreatedServerThreadSchema,
  NewServerThreadSchema,
  ServerThreadIdSchema,
  ServerThreadRefSchema,
  ServerThreadPageSchema,
  ServerThreadSchema,
  ServerThreadUpdateSchema,
  ServerThreadPageQuerySchema,
  ThreadPageCursorCheck,
  MessageRefSchema,
  ServerChannelIdSchema,
  ServerIdSchema,
  TextChannelIdSchema,
  ServerChannelRefSchema,
  ServerRefSchema,
  TextChannelRefSchema,
  DocumentSchema,
  DocumentUpdateSchema,
  ServerChannelMoveSchema,
  ServerChannelSchema,
  ServerBanSchema,
  ServerBanTargetSchema,
  ServerInviteSchema,
  ServerInviteUpdateSchema,
  ServerMemberSchema,
  ServerMembershipSchema,
  ServerMoveSchema,
  ServerPreviewSchema,
  ServerSchema,
  ServerWithChannelsSchema,
  SignupRequestSchema,
  TokenResponseSchema,
  UserPresenceStatusSchema,
  UserAssetLimitsSchema,
  UserAssetLimitsUpdateSchema,
  UserRefSchema,
  UserProfileSchema,
  UserSchema,
  UserUpdateSchema,
  VoiceChannelRefSchema,
} from "./schema/index.js";
import {
  CapabilityHelloSchema,
  CapabilityWelcomeSchema,
} from "./capability.js";

export const RequestIdSchema = Uuid;
export const EventIdSchema = Uuid;

export const WsErrorSchema = Schema.Struct({
  code: Schema.String,
  message: Schema.String,
  details: Schema.Unknown,
});

function unitVariant<const Type extends string>(type: Type) {
  return Schema.Struct({
    type: Schema.Literal(type),
  });
}

function dataVariant<const Type extends string, Data extends Schema.Top>(
  type: Type,
  data: Data
) {
  return Schema.Struct({
    type: Schema.Literal(type),
    data,
  });
}

const TargetHostSchema = Schema.NullOr(HostSchema);

const ChosenPresenceStatusDataSchema = Schema.Struct({
  status: ChosenPresenceStatusSchema,
});

export const WsConnectionStateSchema = Schema.Union([
  unitVariant("unauthenticated"),
  dataVariant(
    "authenticated",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
]);

export const AuthTokenAccessRequestSchema = Schema.Struct({
  access_token: Schema.String,
});

export const WsRequestSchema = Schema.Union([
  unitVariant("ping"),
  unitVariant("oidc_discovery"),
  unitVariant("oidc_jwks"),
  unitVariant("connection_state"),
  dataVariant("auth_signup", SignupRequestSchema),
  dataVariant("auth_token_password", AuthTokenPasswordRequestSchema),
  dataVariant("auth_token_refresh", AuthTokenRefreshRequestSchema),
  dataVariant("auth_token_access", AuthTokenAccessRequestSchema),
  unitVariant("auth_userinfo"),
  unitVariant("auth_register_client"),
  unitVariant("logins_get_all"),
  dataVariant("logins_create_api_token", NewApiTokenSchema),
  dataVariant(
    "logins_update_api_token",
    Schema.Struct({
      login_id: LoginIdSchema,
      api_token_update: ApiTokenUpdateSchema,
    })
  ),
  dataVariant("logins_create_password", NewPasswordSchema),
  dataVariant(
    "logins_delete",
    Schema.Struct({
      login_id: LoginIdSchema,
    })
  ),
  unitVariant("login_sessions_get_all"),
  dataVariant(
    "login_sessions_delete",
    Schema.Struct({
      session_id: LoginSessionIdSchema,
    })
  ),
  unitVariant("linked_accounts_get_all"),
  dataVariant("linked_accounts_create", NewLinkedAccountSchema),
  dataVariant("linked_accounts_log_in", LinkedAccountLoginSchema),
  dataVariant("apps_preview_authorization", AppAuthorizationRequestSchema),
  dataVariant("apps_authorize", NewAppAuthorizationSchema),
  dataVariant("users_create", NewUserSchema),
  unitVariant("users_get_all"),
  dataVariant(
    "users_get_by_ref",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "users_update",
    Schema.Struct({
      user_ref: UserRefSchema,
      user_update: UserUpdateSchema,
    })
  ),
  dataVariant(
    "users_delete",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "memberships_get_by_user",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "memberships_get_members_by_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  dataVariant(
    "memberships_get_by_user_and_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "memberships_create",
    Schema.Struct({
      new_membership: NewServerMembershipSchema,
    })
  ),
  dataVariant(
    "memberships_update",
    Schema.Struct({
      server_ref: ServerRefSchema,
      user_ref: UserRefSchema,
      membership_update: ServerMembershipUpdateSchema,
    })
  ),
  // Changes the authenticated user's server profile, which they get with the
  // first change and lose once it is empty
  dataVariant(
    "memberships_update_profile",
    Schema.Struct({
      server_ref: ServerRefSchema,
      user_ref: UserRefSchema,
      profile_update: ProfileUpdateSchema,
    })
  ),
  dataVariant(
    "memberships_delete",
    Schema.Struct({
      server_ref: ServerRefSchema,
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "servers_update",
    Schema.Struct({
      server_ref: ServerRefSchema,
      server_update: ServerUpdateSchema,
    })
  ),
  dataVariant(
    "servers_create",
    Schema.Struct({
      new_server: NewServerSchema,
      target_host: TargetHostSchema,
    })
  ),
  dataVariant(
    "servers_get_all",
    Schema.Struct({
      target_host: TargetHostSchema,
    })
  ),
  dataVariant(
    "servers_get_by_id",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  dataVariant(
    "servers_get_with_channels",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  dataVariant(
    "servers_delete",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  // Moves a server among those the authenticated user is in
  dataVariant(
    "servers_move",
    Schema.Struct({
      server_ref: ServerRefSchema,
      server_move: ServerMoveSchema,
    })
  ),
  dataVariant(
    "servers_get_preview",
    Schema.Struct({
      server_ref: ServerRefSchema,
      invite_code: Schema.optional(Schema.String),
    })
  ),
  dataVariant(
    "invites_create",
    Schema.Struct({
      server_ref: ServerRefSchema,
      new_invite: NewServerInviteSchema,
    })
  ),
  // Those that were revoked or have no uses left only if asked for
  dataVariant(
    "invites_get_by_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
      include_spent: Schema.optional(Schema.Boolean),
    })
  ),
  dataVariant(
    "invites_update",
    Schema.Struct({
      server_ref: ServerRefSchema,
      invite_code: Schema.String,
      invite_update: ServerInviteUpdateSchema,
    })
  ),
  dataVariant(
    "invites_revoke",
    Schema.Struct({
      server_ref: ServerRefSchema,
      invite_code: Schema.String,
    })
  ),
  dataVariant(
    "bans_create",
    Schema.Struct({
      server_ref: ServerRefSchema,
      target: ServerBanTargetSchema,
    })
  ),
  dataVariant(
    "bans_get_by_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  dataVariant(
    "bans_delete",
    Schema.Struct({
      server_ref: ServerRefSchema,
      target: ServerBanTargetSchema,
    })
  ),
  dataVariant(
    "channels_update",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
      channel_update: ServerChannelUpdateSchema,
    })
  ),
  dataVariant(
    "channels_create",
    Schema.Struct({
      server_ref: ServerRefSchema,
      new_channel: NewServerChannelSchema,
    })
  ),
  dataVariant(
    "channels_get_all",
    Schema.Struct({
      target_host: TargetHostSchema,
    })
  ),
  dataVariant(
    "channels_get_by_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  dataVariant(
    "channels_get_by_id",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
    })
  ),
  dataVariant(
    "channels_get_document",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
    })
  ),
  dataVariant(
    "channels_update_document",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
      document_update: DocumentUpdateSchema,
    })
  ),
  dataVariant(
    "channels_delete",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
    })
  ),
  dataVariant(
    "channels_move",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
      channel_move: ServerChannelMoveSchema,
    })
  ),
  dataVariant(
    "messages_update",
    Schema.Struct({
      message_ref: MessageRefSchema,
      message_update: MessageUpdateSchema,
    })
  ),
  dataVariant(
    "messages_create",
    Schema.Struct({
      text_channel_ref: TextChannelRefSchema,
      new_message: NewMessageSchema,
      // Whether to also move the author's read position to the new message,
      // which may happen after the reply, and only on a best-effort basis.
      // Sending a message leaves it where it is otherwise.
      mark_read: Schema.Boolean.pipe(Schema.optional),
    })
  ),
  dataVariant(
    "messages_get_by_text_channel",
    Schema.Struct({
      text_channel_ref: TextChannelRefSchema,
      // At most one cursor, a message in the text channel or a time. Without
      // one, the page ends at the newest message.
      // Only messages before this one
      before: MessageIdSchema.pipe(Schema.optional),
      // Only messages after this one
      after: MessageIdSchema.pipe(Schema.optional),
      // This message and the messages on either side of it
      around: MessageIdSchema.pipe(Schema.optional),
      // Only messages sent before this time
      before_time: Timestamp.pipe(Schema.optional),
      // Only messages sent at or after this time
      after_time: Timestamp.pipe(Schema.optional),
      // The messages on either side of this time
      around_time: Timestamp.pipe(Schema.optional),
      // At most this many messages, at least 1. Without it, the channel's host
      // picks a default, and it lowers limits above its maximum.
      limit: Schema.Finite.check(
        Schema.isUint32(),
        Schema.isGreaterThanOrEqualTo(1)
      ).pipe(Schema.optional),
      // Whether the URLs of attachments may follow in an update, rather than
      // delay the reply
      allow_deferred_asset_urls: Schema.Boolean.pipe(Schema.optional),
    }).check(
      Schema.makeFilter(
        (page) =>
          [
            page.before,
            page.after,
            page.around,
            page.before_time,
            page.after_time,
            page.around_time,
          ].filter((cursor) => cursor !== undefined).length <= 1 ||
          "Expected at most one cursor"
      )
    )
  ),
  dataVariant(
    "messages_get_by_id",
    Schema.Struct({
      message_ref: MessageRefSchema,
      allow_deferred_asset_urls: Schema.Boolean.pipe(Schema.optional),
    })
  ),
  dataVariant(
    "messages_delete",
    Schema.Struct({
      message_ref: MessageRefSchema,
    })
  ),
  // Creates a message profile, which only admins of its server or group DM
  // channel can
  dataVariant(
    "profiles_create",
    Schema.Union([
      ExactStruct({
        host: HostSchema,
        server_id: ServerIdSchema,
        new_profile: NewProfileSchema,
      }),
      ExactStruct({
        host: HostSchema,
        dm_channel_id: DmChannelIdSchema,
        new_profile: NewProfileSchema,
      }),
    ])
  ),
  // Gets a server profile or message profile with its bio
  dataVariant(
    "profiles_get_by_ref",
    Schema.Struct({ profile_ref: ProfileRefSchema })
  ),
  // Changes a message profile, along with every message that shows it
  dataVariant(
    "profiles_update",
    Schema.Struct({
      profile_ref: ProfileRefSchema,
      profile_update: ProfileUpdateSchema,
    })
  ),
  // Starts uploading a file to the asset store that a text channel's messages
  // use
  dataVariant(
    "assets_create",
    Schema.Struct({
      text_channel_ref: TextChannelRefSchema,
      new_asset: NewAssetSchema,
    })
  ),
  // Finishes an upload, once its file was sent
  dataVariant("assets_complete", Schema.Struct({ asset_ref: AssetRefSchema })),
  // Deletes an asset of the user's that was never attached to a message
  dataVariant("assets_delete", Schema.Struct({ asset_ref: AssetRefSchema })),
  // Gets URLs to download assets of one host, which leaves out those that don't
  // exist or that the user can't read
  dataVariant(
    "assets_get_urls",
    Schema.Struct({
      host: HostSchema,
      asset_ids: Schema.Array(AssetIdSchema),
      // Whether browsers save the files, rather than show those they can
      download: Schema.Boolean.pipe(Schema.optional),
    })
  ),
  // Only host admins get and change limits, of their own host. These are how
  // much a user of any host can upload to it.
  dataVariant(
    "assets_get_user_limits",
    Schema.Struct({ user_ref: UserRefSchema })
  ),
  dataVariant(
    "assets_update_user_limits",
    Schema.Struct({
      user_ref: UserRefSchema,
      limits_update: UserAssetLimitsUpdateSchema,
    })
  ),
  // How much the asset store that a text channel's messages use can hold
  dataVariant(
    "assets_get_store_limits",
    Schema.Struct({ text_channel_ref: TextChannelRefSchema })
  ),
  dataVariant(
    "assets_update_store_limits",
    Schema.Struct({
      text_channel_ref: TextChannelRefSchema,
      limits_update: AssetStoreLimitsUpdateSchema,
    })
  ),
  dataVariant(
    "dm_channels_create",
    Schema.Struct({
      new_dm_channel: NewDmChannelSchema,
      target_host: TargetHostSchema,
    })
  ),
  dataVariant(
    "dm_channels_get_by_id",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
    })
  ),
  dataVariant(
    "dm_channels_update",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
      dm_channel_update: DmChannelUpdateSchema,
    })
  ),
  dataVariant(
    "dm_memberships_get_by_user",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
  dataVariant(
    "dm_memberships_get_members_by_dm_channel",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
    })
  ),
  dataVariant(
    "dm_memberships_create",
    Schema.Struct({
      new_membership: NewDmChannelMembershipSchema,
    })
  ),
  dataVariant(
    "dm_memberships_update",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
      user_ref: UserRefSchema,
      membership_update: DmChannelMembershipUpdateSchema,
    })
  ),
  dataVariant(
    "dm_memberships_delete",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
      user_ref: UserRefSchema,
    })
  ),
  dataVariant("presence_status_update", ChosenPresenceStatusDataSchema),
  dataVariant(
    "presence_typing_update",
    Schema.Struct({
      text_channel_refs: Schema.Array(TextChannelRefSchema),
    })
  ),
  unitVariant("read_positions_get_all"),
  dataVariant(
    "read_positions_get_by_text_channel",
    Schema.Struct({
      text_channel_ref: TextChannelRefSchema,
    })
  ),
  dataVariant(
    "read_positions_set",
    Schema.Struct({
      // Marks this message and the ones before it read. Positions only move
      // forward, so the reply is the later position if one is already set.
      message_ref: MessageRefSchema,
    })
  ),
  dataVariant(
    "read_positions_mark",
    Schema.Struct({
      // Marks this message read on its own, unless the position is already
      // past it. The reply is the position it ends up at.
      message_ref: MessageRefSchema,
    })
  ),
  // Starts a thread, which its creator joins
  dataVariant(
    "threads_create",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
      new_thread: NewServerThreadSchema,
    })
  ),
  // The threads in a server that aren't archived, leaving out those in
  // forums, which are listed by channel. `thread_upserted` updates still
  // include posts, so lists of these check the parent's kind.
  dataVariant(
    "threads_get_by_server",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  // A page of the threads beneath a channel, sorted and filtered as the page
  // fields say
  dataVariant(
    "threads_get_by_channel",
    Schema.Struct({
      channel_ref: ServerChannelRefSchema,
      ...ServerThreadPageQuerySchema.fields,
    }).check(ThreadPageCursorCheck)
  ),
  dataVariant(
    "threads_get_by_id",
    Schema.Struct({
      thread_ref: ServerThreadRefSchema,
    })
  ),
  dataVariant(
    "threads_update",
    Schema.Struct({
      thread_ref: ServerThreadRefSchema,
      thread_update: ServerThreadUpdateSchema,
    })
  ),
  // Deletes a thread and its messages. A post's starter message goes with it,
  // and its creator can delete it too.
  dataVariant(
    "threads_delete",
    Schema.Struct({
      thread_ref: ServerThreadRefSchema,
    })
  ),
  // Joins a thread, starting the user's read position at its latest message.
  // Sending a message in a thread also joins it. Joining a thread without
  // messages starts the position at no message.
  dataVariant(
    "threads_join",
    Schema.Struct({
      thread_ref: ServerThreadRefSchema,
    })
  ),
  // Leaves a thread, dropping the user's read position in it
  dataVariant(
    "threads_leave",
    Schema.Struct({
      thread_ref: ServerThreadRefSchema,
    })
  ),
  // The calls on a host, by default the one the client is connected to.
  // Updates only cover changes, so get them after authenticating.
  dataVariant(
    "calls_get_all",
    Schema.Struct({
      target_host: TargetHostSchema,
    })
  ),
  dataVariant(
    "calls",
    Schema.Struct({
      voice_channel_ref: VoiceChannelRefSchema,
      call_request: CallRequestSchema,
    })
  ),
]);

export const WsReplySchema = Schema.Union([
  unitVariant("pong"),
  dataVariant("oidc_discovery", OidcDiscoveryDocumentSchema),
  dataVariant("oidc_jwks", JwksResponseSchema),
  dataVariant("connection_state", WsConnectionStateSchema),
  dataVariant("auth_signup", UserSchema),
  dataVariant("auth_token", TokenResponseSchema),
  dataVariant("auth_token_access", WsConnectionStateSchema),
  dataVariant("logins_get_all", Schema.Array(LoginSchema)),
  dataVariant("logins_create_api_token", CreatedApiTokenSchema),
  dataVariant("logins_update_api_token", LoginSchema),
  dataVariant("logins_create_password", LoginSchema),
  unitVariant("logins_delete"),
  dataVariant("login_sessions_get_all", Schema.Array(LoginSessionSchema)),
  unitVariant("login_sessions_delete"),
  dataVariant("linked_accounts_get_all", Schema.Array(UserSchema)),
  dataVariant("linked_accounts_create", UserSchema),
  dataVariant("linked_accounts_log_in", TokenResponseSchema),
  dataVariant("apps_preview_authorization", AppAuthorizationPreviewSchema),
  dataVariant("apps_authorize", AppAuthorizationSchema),
  dataVariant("users_create", UserSchema),
  dataVariant("users_get_all", Schema.Array(UserSchema)),
  dataVariant("users_get_by_ref", UserProfileSchema),
  dataVariant("users_update", UserProfileSchema),
  unitVariant("users_delete"),
  dataVariant("memberships_get_by_user", Schema.Array(ServerMembershipSchema)),
  dataVariant(
    "memberships_get_members_by_server",
    Schema.Array(ServerMemberSchema)
  ),
  dataVariant("memberships_get_by_user_and_server", ServerMemberSchema),
  dataVariant("memberships_create", FullServerMembershipSchema),
  dataVariant("memberships_update", FullServerMembershipSchema),
  dataVariant("memberships_update_profile", FullServerMembershipSchema),
  unitVariant("memberships_delete"),
  dataVariant("servers_update", ServerSchema),
  dataVariant("servers_create", ServerSchema),
  // Only the discoverable servers
  dataVariant("servers_get_all", Schema.Array(ServerPreviewSchema)),
  dataVariant("servers_get_preview", ServerPreviewSchema),
  dataVariant("servers_get_by_id", ServerSchema),
  dataVariant("servers_get_with_channels", ServerWithChannelsSchema),
  unitVariant("servers_delete"),
  // The servers the user is in, in their new order
  dataVariant("servers_move", Schema.Array(ServerRefSchema)),
  dataVariant("invites_create", ServerInviteSchema),
  dataVariant("invites_get_by_server", Schema.Array(ServerInviteSchema)),
  dataVariant("invites_update", ServerInviteSchema),
  dataVariant("invites_revoke", ServerInviteSchema),
  dataVariant("bans_create", ServerBanSchema),
  dataVariant("bans_get_by_server", Schema.Array(ServerBanSchema)),
  unitVariant("bans_delete"),
  dataVariant("channels_update", ServerChannelSchema),
  dataVariant("channels_create", ServerChannelSchema),
  dataVariant("channels_get_all", Schema.Array(ServerChannelSchema)),
  dataVariant("channels_get_by_server", Schema.Array(ServerChannelSchema)),
  dataVariant("channels_get_by_id", ServerChannelSchema),
  dataVariant("channels_get_document", DocumentSchema),
  dataVariant("channels_update_document", DocumentSchema),
  unitVariant("channels_delete"),
  dataVariant("channels_move", Schema.Array(ServerChannelSchema)),
  dataVariant("messages_update", MessageSchema),
  dataVariant("messages_create", MessageSchema),
  dataVariant("messages_get_by_text_channel", MessagePageSchema),
  dataVariant("messages_get_by_id", MessageWithAssetUrlsSchema),
  dataVariant("messages_delete", MessageSchema),
  dataVariant("profiles_create", FullProfileSchema),
  dataVariant("profiles_get_by_ref", FullProfileSchema),
  dataVariant("profiles_update", FullProfileSchema),
  dataVariant("assets_create", AssetUploadSchema),
  dataVariant("assets_complete", AssetSchema),
  unitVariant("assets_delete"),
  dataVariant("assets_get_urls", Schema.Array(AssetUrlSchema)),
  dataVariant("assets_get_user_limits", UserAssetLimitsSchema),
  dataVariant("assets_update_user_limits", UserAssetLimitsSchema),
  dataVariant("assets_get_store_limits", AssetStoreLimitsSchema),
  dataVariant("assets_update_store_limits", AssetStoreLimitsSchema),
  dataVariant("dm_channels_create", DmChannelSchema),
  dataVariant("dm_channels_get_by_id", DmChannelSchema),
  dataVariant("dm_channels_update", DmChannelSchema),
  dataVariant(
    "dm_memberships_get_by_user",
    Schema.Array(DmChannelMembershipSchema)
  ),
  dataVariant(
    "dm_memberships_get_members_by_dm_channel",
    Schema.Array(DmChannelMemberSchema)
  ),
  dataVariant("dm_memberships_create", FullDmChannelMembershipSchema),
  dataVariant("dm_memberships_update", FullDmChannelMembershipSchema),
  unitVariant("dm_memberships_delete"),
  unitVariant("presence_status_update"),
  unitVariant("presence_typing_update"),
  dataVariant(
    "read_positions_get_all",
    Schema.Array(ReadPositionSummarySchema)
  ),
  dataVariant("read_positions_get_by_text_channel", ReadPositionSummarySchema),
  dataVariant("read_positions_set", ReadPositionSchema),
  dataVariant("read_positions_mark", ReadPositionSchema),
  dataVariant("threads_create", CreatedServerThreadSchema),
  dataVariant("threads_get_by_server", Schema.Array(ServerThreadSchema)),
  dataVariant("threads_get_by_channel", ServerThreadPageSchema),
  dataVariant("threads_get_by_id", ServerThreadSchema),
  dataVariant("threads_update", ServerThreadSchema),
  unitVariant("threads_delete"),
  unitVariant("threads_join"),
  unitVariant("threads_leave"),
  dataVariant("calls_get_all", HostCallsSchema),
  dataVariant("calls", CallReplySchema),
]);

export const WsUpdateSchema = Schema.Union([
  // URLs of attachments on a host. They are sent with each new and edited
  // message, which may arrive before or after them, and once those that a reply
  // or an earlier update promised are signed.
  dataVariant(
    "asset_urls_updated",
    Schema.Struct({ host: HostSchema, ...AssetUrlsSchema.fields })
  ),
  dataVariant("user_upserted", UserSchema),
  dataVariant(
    "user_deleted",
    Schema.Struct({
      user_ref: UserRefSchema,
    })
  ),
  dataVariant("membership_upserted", FullServerMembershipSchema),
  dataVariant(
    "membership_deleted",
    Schema.Struct({
      server_ref: ServerRefSchema,
      user_ref: UserRefSchema,
    })
  ),
  dataVariant("server_upserted", ServerSchema),
  dataVariant(
    "server_deleted",
    Schema.Struct({
      server_ref: ServerRefSchema,
    })
  ),
  // The servers the authenticated user is in, in the order they moved them to.
  // Any others come after these, in the order they joined them.
  dataVariant(
    "servers_moved",
    Schema.Struct({
      server_refs: Schema.Array(ServerRefSchema),
    })
  ),
  dataVariant("channel_upserted", ServerChannelSchema),
  // The channel's threads and the read positions in them were deleted too
  dataVariant(
    "channel_deleted",
    Schema.Struct({
      server_ref: ServerRefSchema,
      channel_id: ServerChannelIdSchema,
    })
  ),
  dataVariant("message_upserted", MessageSchema),
  // A message profile that messages link to was changed. Server profiles change
  // with `membership_upserted` instead.
  dataVariant("profile_upserted", OwnedProfileSchema),
  dataVariant("dm_channel_upserted", DmChannelSchema),
  dataVariant(
    "dm_channel_deleted",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
    })
  ),
  dataVariant("dm_membership_upserted", FullDmChannelMembershipSchema),
  dataVariant(
    "dm_membership_deleted",
    Schema.Struct({
      dm_channel_ref: DmChannelRefSchema,
      user_ref: UserRefSchema,
    })
  ),
  dataVariant("presence_status_updated", UserPresenceStatusSchema),
  dataVariant("chosen_presence_status_updated", ChosenPresenceStatusDataSchema),
  dataVariant("presence_typing_updated", ChannelTypingSchema),
  // The user's read positions that moved or gained marks, sent to all of
  // their clients. They may arrive out of order and leave out marks, so keep
  // the later position with the marks of both that are after it.
  dataVariant("read_positions_updated", Schema.Array(ReadPositionSchema)),
  // The user's read positions that were dropped because they left the
  // threads that own their text channels, sent to all of their clients
  dataVariant(
    "read_positions_deleted",
    Schema.Struct({
      text_channel_refs: Schema.Array(TextChannelRefSchema),
    })
  ),
  // The user's home host connected to a peer host with some of their text
  // channels, possibly after it couldn't be reached. Fetch all read positions
  // again, since those there may have been left out or missed updates.
  unitVariant("read_positions_stale"),
  // Sent to every member of the thread's server
  dataVariant("thread_upserted", ServerThreadSchema),
  // The thread's text channel and the read positions in it were deleted too
  dataVariant(
    "thread_deleted",
    Schema.Struct({
      server_ref: ServerRefSchema,
      channel_id: ServerChannelIdSchema,
      thread_id: ServerThreadIdSchema,
      text_channel_id: TextChannelIdSchema,
    })
  ),
  // Sent to every member of the voice channel's server
  dataVariant("call_updated", ChannelCallSchema),
  // The user's home host connected to a host of some of their servers. Updates
  // of its calls may have been missed, so get them again.
  dataVariant("calls_stale", Schema.Struct({ host: HostSchema })),
]);

export const WsRequestEnvelopeSchema = dataVariant(
  "request",
  Schema.Struct({
    request_id: RequestIdSchema,
    request: WsRequestSchema,
  })
);

export const WsHelloEnvelopeSchema = dataVariant(
  "hello",
  CapabilityHelloSchema
);

export const WsWelcomeEnvelopeSchema = dataVariant(
  "welcome",
  CapabilityWelcomeSchema
);

export const WsReplyEnvelopeSchema = dataVariant(
  "reply",
  Schema.Struct({
    request_id: RequestIdSchema,
    event_id: EventIdSchema,
    reply: WsReplySchema,
  })
);

export const WsErrorEnvelopeSchema = dataVariant(
  "error",
  Schema.Struct({
    request_id: Schema.NullOr(RequestIdSchema),
    event_id: EventIdSchema,
    error: WsErrorSchema,
  })
);

export const WsUpdateEnvelopeSchema = dataVariant(
  "update",
  Schema.Struct({
    event_id: EventIdSchema,
    update: WsUpdateSchema,
  })
);

export const WsEnvelopeSchema = Schema.Union([
  WsHelloEnvelopeSchema,
  WsWelcomeEnvelopeSchema,
  WsRequestEnvelopeSchema,
  WsReplyEnvelopeSchema,
  WsErrorEnvelopeSchema,
  WsUpdateEnvelopeSchema,
]);

export type RequestId = typeof RequestIdSchema.Type;
export type EventId = typeof EventIdSchema.Type;
export type WsError = typeof WsErrorSchema.Type;
export type WsConnectionState = typeof WsConnectionStateSchema.Type;
export type AuthTokenAccessRequest = typeof AuthTokenAccessRequestSchema.Type;
export type WsRequest = typeof WsRequestSchema.Type;
export type WsReply = typeof WsReplySchema.Type;
export type WsUpdate = typeof WsUpdateSchema.Type;
export type WsRequestEnvelope = typeof WsRequestEnvelopeSchema.Type;
export type WsHelloEnvelope = typeof WsHelloEnvelopeSchema.Type;
export type WsWelcomeEnvelope = typeof WsWelcomeEnvelopeSchema.Type;
export type WsReplyEnvelope = typeof WsReplyEnvelopeSchema.Type;
export type WsErrorEnvelope = typeof WsErrorEnvelopeSchema.Type;
export type WsUpdateEnvelope = typeof WsUpdateEnvelopeSchema.Type;
export type WsEnvelope = typeof WsEnvelopeSchema.Type;

/** The reply type the host sends for each request type. */
export const REPLY_TYPE_BY_REQUEST_TYPE = {
  ping: "pong",
  oidc_discovery: "oidc_discovery",
  oidc_jwks: "oidc_jwks",
  connection_state: "connection_state",
  auth_signup: "auth_signup",
  auth_token_password: "auth_token",
  auth_token_refresh: "auth_token",
  auth_token_access: "auth_token_access",
  auth_userinfo: null,
  auth_register_client: null,
  logins_get_all: "logins_get_all",
  logins_create_api_token: "logins_create_api_token",
  logins_update_api_token: "logins_update_api_token",
  logins_create_password: "logins_create_password",
  logins_delete: "logins_delete",
  login_sessions_get_all: "login_sessions_get_all",
  login_sessions_delete: "login_sessions_delete",
  linked_accounts_get_all: "linked_accounts_get_all",
  linked_accounts_create: "linked_accounts_create",
  linked_accounts_log_in: "linked_accounts_log_in",
  apps_preview_authorization: "apps_preview_authorization",
  apps_authorize: "apps_authorize",
  users_create: "users_create",
  users_get_all: "users_get_all",
  users_get_by_ref: "users_get_by_ref",
  users_update: "users_update",
  users_delete: "users_delete",
  memberships_get_by_user: "memberships_get_by_user",
  memberships_get_members_by_server: "memberships_get_members_by_server",
  memberships_get_by_user_and_server: "memberships_get_by_user_and_server",
  memberships_create: "memberships_create",
  memberships_update: "memberships_update",
  memberships_update_profile: "memberships_update_profile",
  memberships_delete: "memberships_delete",
  servers_update: "servers_update",
  servers_create: "servers_create",
  servers_get_all: "servers_get_all",
  servers_get_by_id: "servers_get_by_id",
  servers_get_with_channels: "servers_get_with_channels",
  servers_delete: "servers_delete",
  servers_move: "servers_move",
  servers_get_preview: "servers_get_preview",
  invites_create: "invites_create",
  invites_get_by_server: "invites_get_by_server",
  invites_update: "invites_update",
  invites_revoke: "invites_revoke",
  bans_create: "bans_create",
  bans_get_by_server: "bans_get_by_server",
  bans_delete: "bans_delete",
  channels_update: "channels_update",
  channels_create: "channels_create",
  channels_get_all: "channels_get_all",
  channels_get_by_server: "channels_get_by_server",
  channels_get_by_id: "channels_get_by_id",
  channels_get_document: "channels_get_document",
  channels_update_document: "channels_update_document",
  channels_delete: "channels_delete",
  channels_move: "channels_move",
  messages_update: "messages_update",
  messages_create: "messages_create",
  messages_get_by_text_channel: "messages_get_by_text_channel",
  messages_get_by_id: "messages_get_by_id",
  messages_delete: "messages_delete",
  profiles_create: "profiles_create",
  profiles_get_by_ref: "profiles_get_by_ref",
  profiles_update: "profiles_update",
  assets_create: "assets_create",
  assets_complete: "assets_complete",
  assets_delete: "assets_delete",
  assets_get_urls: "assets_get_urls",
  assets_get_user_limits: "assets_get_user_limits",
  assets_update_user_limits: "assets_update_user_limits",
  assets_get_store_limits: "assets_get_store_limits",
  assets_update_store_limits: "assets_update_store_limits",
  dm_channels_create: "dm_channels_create",
  dm_channels_get_by_id: "dm_channels_get_by_id",
  dm_channels_update: "dm_channels_update",
  dm_memberships_get_by_user: "dm_memberships_get_by_user",
  dm_memberships_get_members_by_dm_channel:
    "dm_memberships_get_members_by_dm_channel",
  dm_memberships_create: "dm_memberships_create",
  dm_memberships_update: "dm_memberships_update",
  dm_memberships_delete: "dm_memberships_delete",
  presence_status_update: "presence_status_update",
  presence_typing_update: "presence_typing_update",
  read_positions_get_all: "read_positions_get_all",
  read_positions_get_by_text_channel: "read_positions_get_by_text_channel",
  read_positions_set: "read_positions_set",
  read_positions_mark: "read_positions_mark",
  threads_create: "threads_create",
  threads_get_by_server: "threads_get_by_server",
  threads_get_by_channel: "threads_get_by_channel",
  threads_get_by_id: "threads_get_by_id",
  threads_update: "threads_update",
  threads_delete: "threads_delete",
  threads_join: "threads_join",
  threads_leave: "threads_leave",
  calls_get_all: "calls_get_all",
  calls: "calls",
} as const satisfies Record<WsRequest["type"], WsReply["type"] | null>;

/** The reply to a request of the given type. */
export type ReplyFor<Type extends WsRequest["type"]> = Extract<
  WsReply,
  { type: (typeof REPLY_TYPE_BY_REQUEST_TYPE)[Type] }
>;
