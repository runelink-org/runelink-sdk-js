import * as Schema from "effect/Schema";
import type { WsRequest, WsUpdate } from "./protocol.js";

export const NEGOTIATION_VERSION = 1;

// CalVer: `YYYY.MM.DD`, with an optional `.N` revision for additional versions on
// the same day. Each version has exactly one spelling, so versions compare by
// string equality.
// Dates are not checked against the calendar, and revisions fit in 16 bits.
export const CapabilityVersionSchema = Schema.String.check(
  Schema.isPattern(
    // oxlint-disable-next-line eslint/require-unicode-regexp -- Effect emits a JSON Schema pattern for Unicode-flagged regexes, which changes this public schema.
    /^\d{4}\.(0[1-9]|1[0-2])\.(0[1-9]|[12]\d|3[01])(\.[1-9]\d{0,4})?$/
  ),
  Schema.makeFilter((version) => Number(version.split(".")[3] ?? 0) <= 65_535)
);

export const SupportedCapabilitiesSchema = Schema.Record(
  Schema.String,
  Schema.Array(CapabilityVersionSchema)
);
export const NegotiatedCapabilitiesSchema = Schema.Record(
  Schema.String,
  CapabilityVersionSchema
);

export const CapabilityHelloSchema = Schema.Struct({
  negotiation_version: Schema.Literal(NEGOTIATION_VERSION),
  capabilities: SupportedCapabilitiesSchema,
});

export const CapabilityWelcomeSchema = Schema.Struct({
  negotiation_version: Schema.Literal(NEGOTIATION_VERSION),
  capabilities: NegotiatedCapabilitiesSchema,
  rejected_capabilities: Schema.optional(SupportedCapabilitiesSchema),
  server_version: Schema.String,
});

export type SupportedCapabilities = typeof SupportedCapabilitiesSchema.Type;
export type NegotiatedCapabilities = typeof NegotiatedCapabilitiesSchema.Type;

function freezeCapabilities<T extends Record<string, string[]>>(
  capabilities: T
): Readonly<T> {
  for (const versions of Object.values(capabilities)) {
    Object.freeze(versions);
  }
  return Object.freeze(capabilities);
}

// All current implemented capability protocol versions
const capabilityVersion = {
  system: {
    ping: "2026.10.16",
    connectionState: "2026.10.16",
  },
  auth: {
    discovery: "2026.10.16",
    authenticate: "2026.10.16",
    signup: "2026.10.16",
    token: "2026.10.16",
  },
  logins: {
    read: "2026.12.26",
    write: "2027.01.01",
  },
  users: {
    create: "2026.10.16",
    read: "2026.12.30",
    update: "2026.12.30",
    delete: "2026.10.16",
    events: "2026.12.24",
  },
  memberships: {
    read: "2026.12.25",
    write: "2026.12.30",
    events: "2026.12.25",
  },
  servers: {
    update: "2026.12.25",
    create: "2026.12.25",
    read: "2026.12.26",
    delete: "2026.11.27",
    move: "2026.12.30",
    events: "2026.12.25",
  },
  serverInvites: {
    read: "2026.12.25",
    write: "2026.12.25",
  },
  serverBans: {
    read: "2026.12.25",
    write: "2026.12.25",
  },
  channels: {
    update: "2026.12.26",
    create: "2026.12.26",
    read: "2026.12.26",
    delete: "2026.11.27",
    move: "2026.12.26",
    events: "2026.12.26",
  },
  messages: {
    update: "2026.12.30",
    create: "2026.12.30",
    read: "2026.12.31",
    delete: "2026.12.18",
    events: "2026.12.18",
  },
  assets: {
    read: "2026.12.27",
    write: "2026.12.27",
    events: "2026.12.31",
  },
  dmChannels: {
    create: "2026.11.30",
    read: "2026.11.30",
    update: "2026.11.30",
    events: "2026.11.30",
  },
  dmMemberships: {
    read: "2026.11.30",
    write: "2026.12.25",
    events: "2026.12.25",
  },
  presence: {
    status: "2026.11.28",
    typing: "2026.11.28",
  },
  profiles: {
    read: "2026.12.30",
    write: "2026.12.30",
    events: "2026.12.30",
  },
  reactions: {
    read: "2027.01.01",
    write: "2026.12.31",
    events: "2026.12.31",
  },
  readPositions: {
    read: "2026.12.19",
    write: "2026.12.19",
    events: "2026.12.27",
  },
  threads: {
    create: "2026.12.30",
    read: "2026.12.19",
    update: "2026.12.18",
    delete: "2026.12.18",
    events: "2026.12.18",
  },
  threadMemberships: {
    write: "2026.12.19",
  },
} as const;

// The current supported protocol versions of each capability
// Protocol versions are grouped by capability name here
const capabilityVersions = {
  system: {
    ping: [capabilityVersion.system.ping],
    connectionState: [capabilityVersion.system.connectionState],
  },
  auth: {
    discovery: [capabilityVersion.auth.discovery],
    authenticate: [capabilityVersion.auth.authenticate],
    signup: [capabilityVersion.auth.signup],
    token: [capabilityVersion.auth.token],
    userinfo: [],
    registerClient: [],
  },
  logins: {
    read: [capabilityVersion.logins.read],
    write: [capabilityVersion.logins.write],
  },
  users: {
    create: [capabilityVersion.users.create],
    read: [capabilityVersion.users.read],
    update: [capabilityVersion.users.update],
    delete: [capabilityVersion.users.delete],
    events: [capabilityVersion.users.events],
  },
  memberships: {
    read: [capabilityVersion.memberships.read],
    write: [capabilityVersion.memberships.write],
    events: [capabilityVersion.memberships.events],
  },
  servers: {
    update: [capabilityVersion.servers.update],
    create: [capabilityVersion.servers.create],
    read: [capabilityVersion.servers.read],
    delete: [capabilityVersion.servers.delete],
    move: [capabilityVersion.servers.move],
    events: [capabilityVersion.servers.events],
  },
  serverInvites: {
    read: [capabilityVersion.serverInvites.read],
    write: [capabilityVersion.serverInvites.write],
  },
  serverBans: {
    read: [capabilityVersion.serverBans.read],
    write: [capabilityVersion.serverBans.write],
  },
  channels: {
    update: [capabilityVersion.channels.update],
    create: [capabilityVersion.channels.create],
    read: [capabilityVersion.channels.read],
    delete: [capabilityVersion.channels.delete],
    move: [capabilityVersion.channels.move],
    events: [capabilityVersion.channels.events],
  },
  messages: {
    update: [capabilityVersion.messages.update],
    create: [capabilityVersion.messages.create],
    read: [capabilityVersion.messages.read],
    delete: [capabilityVersion.messages.delete],
    events: [capabilityVersion.messages.events],
  },
  assets: {
    read: [capabilityVersion.assets.read],
    write: [capabilityVersion.assets.write],
    events: [capabilityVersion.assets.events],
  },
  dmChannels: {
    create: [capabilityVersion.dmChannels.create],
    read: [capabilityVersion.dmChannels.read],
    update: [capabilityVersion.dmChannels.update],
    events: [capabilityVersion.dmChannels.events],
  },
  dmMemberships: {
    read: [capabilityVersion.dmMemberships.read],
    write: [capabilityVersion.dmMemberships.write],
    events: [capabilityVersion.dmMemberships.events],
  },
  presence: {
    status: [capabilityVersion.presence.status],
    typing: [capabilityVersion.presence.typing],
  },
  profiles: {
    read: [capabilityVersion.profiles.read],
    write: [capabilityVersion.profiles.write],
    events: [capabilityVersion.profiles.events],
  },
  reactions: {
    read: [capabilityVersion.reactions.read],
    write: [capabilityVersion.reactions.write],
    events: [capabilityVersion.reactions.events],
  },
  readPositions: {
    read: [capabilityVersion.readPositions.read],
    write: [capabilityVersion.readPositions.write],
    events: [capabilityVersion.readPositions.events],
  },
  threads: {
    create: [capabilityVersion.threads.create],
    read: [capabilityVersion.threads.read],
    update: [capabilityVersion.threads.update],
    delete: [capabilityVersion.threads.delete],
    events: [capabilityVersion.threads.events],
  },
  threadMemberships: {
    write: [capabilityVersion.threadMemberships.write],
  },
};

const clientWsCapabilityCatalog = freezeCapabilities({
  ping: capabilityVersions.system.ping,
  "connection.state": capabilityVersions.system.connectionState,
  "auth.discovery": capabilityVersions.auth.discovery,
  "auth.authenticate": capabilityVersions.auth.authenticate,
  "auth.signup": capabilityVersions.auth.signup,
  "auth.token": capabilityVersions.auth.token,
  "auth.userinfo": capabilityVersions.auth.userinfo,
  "auth.register-client": capabilityVersions.auth.registerClient,
  "logins.read": capabilityVersions.logins.read,
  "logins.write": capabilityVersions.logins.write,
  "users.create": capabilityVersions.users.create,
  "users.read": capabilityVersions.users.read,
  "users.update": capabilityVersions.users.update,
  "users.delete": capabilityVersions.users.delete,
  "memberships.read": capabilityVersions.memberships.read,
  "memberships.write": capabilityVersions.memberships.write,
  "servers.update": capabilityVersions.servers.update,
  "servers.create": capabilityVersions.servers.create,
  "servers.read": capabilityVersions.servers.read,
  "servers.delete": capabilityVersions.servers.delete,
  "servers.move": capabilityVersions.servers.move,
  "server-invites.read": capabilityVersions.serverInvites.read,
  "server-invites.write": capabilityVersions.serverInvites.write,
  "server-bans.read": capabilityVersions.serverBans.read,
  "server-bans.write": capabilityVersions.serverBans.write,
  "channels.update": capabilityVersions.channels.update,
  "channels.create": capabilityVersions.channels.create,
  "channels.read": capabilityVersions.channels.read,
  "channels.delete": capabilityVersions.channels.delete,
  "channels.move": capabilityVersions.channels.move,
  "messages.update": capabilityVersions.messages.update,
  "messages.create": capabilityVersions.messages.create,
  "messages.read": capabilityVersions.messages.read,
  "messages.delete": capabilityVersions.messages.delete,
  "assets.read": capabilityVersions.assets.read,
  "assets.write": capabilityVersions.assets.write,
  "dm-channels.create": capabilityVersions.dmChannels.create,
  "dm-channels.read": capabilityVersions.dmChannels.read,
  "dm-channels.update": capabilityVersions.dmChannels.update,
  "dm-memberships.read": capabilityVersions.dmMemberships.read,
  "dm-memberships.write": capabilityVersions.dmMemberships.write,
  "users.events": capabilityVersions.users.events,
  "memberships.events": capabilityVersions.memberships.events,
  "servers.events": capabilityVersions.servers.events,
  "channels.events": capabilityVersions.channels.events,
  "messages.events": capabilityVersions.messages.events,
  "assets.events": capabilityVersions.assets.events,
  "dm-channels.events": capabilityVersions.dmChannels.events,
  "dm-memberships.events": capabilityVersions.dmMemberships.events,
  "presence.status": capabilityVersions.presence.status,
  "presence.typing": capabilityVersions.presence.typing,
  "profiles.read": capabilityVersions.profiles.read,
  "profiles.write": capabilityVersions.profiles.write,
  "profiles.events": capabilityVersions.profiles.events,
  "reactions.read": capabilityVersions.reactions.read,
  "reactions.write": capabilityVersions.reactions.write,
  "reactions.events": capabilityVersions.reactions.events,
  "read-positions.read": capabilityVersions.readPositions.read,
  "read-positions.write": capabilityVersions.readPositions.write,
  "read-positions.events": capabilityVersions.readPositions.events,
  "threads.create": capabilityVersions.threads.create,
  "threads.read": capabilityVersions.threads.read,
  "threads.update": capabilityVersions.threads.update,
  "threads.delete": capabilityVersions.threads.delete,
  "threads.events": capabilityVersions.threads.events,
  "thread-memberships.write": capabilityVersions.threadMemberships.write,
});

export type ClientWsCapabilityId = keyof typeof clientWsCapabilityCatalog;

export const CLIENT_WS_SUPPORTED_CAPABILITIES: SupportedCapabilities =
  clientWsCapabilityCatalog;

export function requestCapability(request: WsRequest): ClientWsCapabilityId {
  switch (request.type) {
    case "ping": {
      return "ping";
    }
    case "oidc_discovery":
    case "oidc_jwks": {
      return "auth.discovery";
    }
    case "connection_state": {
      return "connection.state";
    }
    case "auth_signup": {
      return "auth.signup";
    }
    case "auth_token_password":
    case "auth_token_refresh": {
      return "auth.token";
    }
    case "auth_token_access": {
      return "auth.authenticate";
    }
    case "auth_userinfo": {
      return "auth.userinfo";
    }
    case "auth_register_client": {
      return "auth.register-client";
    }
    case "logins_get_all":
    case "login_sessions_get_all":
    case "linked_accounts_get_all":
    case "apps_preview_authorization": {
      return "logins.read";
    }
    case "logins_create_api_token":
    case "logins_update_api_token":
    case "logins_create_password":
    case "logins_delete":
    case "login_sessions_delete":
    case "linked_accounts_create":
    case "linked_accounts_log_in":
    case "apps_authorize": {
      return "logins.write";
    }
    case "users_create": {
      return "users.create";
    }
    case "users_get_all":
    case "users_get_by_ref": {
      return "users.read";
    }
    case "users_update": {
      return "users.update";
    }
    case "users_delete": {
      return "users.delete";
    }
    case "memberships_get_by_user":
    case "memberships_get_members_by_server":
    case "memberships_get_by_user_and_server": {
      return "memberships.read";
    }
    case "memberships_create":
    case "memberships_update":
    case "memberships_update_profile":
    case "memberships_delete": {
      return "memberships.write";
    }
    case "servers_update": {
      return "servers.update";
    }
    case "servers_create": {
      return "servers.create";
    }
    case "servers_get_all":
    case "servers_get_preview":
    case "servers_get_by_id":
    case "servers_get_with_channels": {
      return "servers.read";
    }
    case "servers_delete": {
      return "servers.delete";
    }
    case "servers_move": {
      return "servers.move";
    }
    case "invites_get_by_server": {
      return "server-invites.read";
    }
    case "invites_create":
    case "invites_update":
    case "invites_revoke": {
      return "server-invites.write";
    }
    case "bans_get_by_server": {
      return "server-bans.read";
    }
    case "bans_create":
    case "bans_delete": {
      return "server-bans.write";
    }
    case "channels_update":
    case "channels_update_document": {
      return "channels.update";
    }
    case "channels_create": {
      return "channels.create";
    }
    case "channels_get_all":
    case "channels_get_by_server":
    case "channels_get_by_id":
    case "channels_get_document": {
      return "channels.read";
    }
    case "channels_delete": {
      return "channels.delete";
    }
    case "channels_move": {
      return "channels.move";
    }
    case "messages_update": {
      return "messages.update";
    }
    case "messages_create": {
      return "messages.create";
    }
    case "messages_get_by_text_channel":
    case "messages_get_by_id": {
      return "messages.read";
    }
    case "messages_delete": {
      return "messages.delete";
    }
    case "reactions_set": {
      return "reactions.write";
    }
    case "reactions_get_users": {
      return "reactions.read";
    }
    case "profiles_get_by_ref": {
      return "profiles.read";
    }
    case "profiles_create":
    case "profiles_update": {
      return "profiles.write";
    }
    case "assets_get_urls":
    case "assets_get_user_limits":
    case "assets_get_store_limits": {
      return "assets.read";
    }
    case "assets_create":
    case "assets_complete":
    case "assets_delete":
    case "assets_update_user_limits":
    case "assets_update_store_limits": {
      return "assets.write";
    }
    case "dm_channels_create": {
      return "dm-channels.create";
    }
    case "dm_channels_get_by_id": {
      return "dm-channels.read";
    }
    case "dm_channels_update": {
      return "dm-channels.update";
    }
    case "dm_memberships_get_by_user":
    case "dm_memberships_get_members_by_dm_channel": {
      return "dm-memberships.read";
    }
    case "dm_memberships_create":
    case "dm_memberships_update":
    case "dm_memberships_delete": {
      return "dm-memberships.write";
    }
    case "presence_status_update": {
      return "presence.status";
    }
    case "presence_typing_update": {
      return "presence.typing";
    }
    case "read_positions_get_all":
    case "read_positions_get_by_text_channel": {
      return "read-positions.read";
    }
    case "read_positions_set":
    case "read_positions_mark": {
      return "read-positions.write";
    }
    case "threads_create": {
      return "threads.create";
    }
    case "threads_get_by_server":
    case "threads_get_by_channel":
    case "threads_get_by_id": {
      return "threads.read";
    }
    case "threads_update": {
      return "threads.update";
    }
    case "threads_delete": {
      return "threads.delete";
    }
    case "threads_join":
    case "threads_leave": {
      return "thread-memberships.write";
    }
  }
}

export function updateCapability(update: WsUpdate): ClientWsCapabilityId {
  switch (update.type) {
    case "asset_urls_updated": {
      return "assets.events";
    }
    case "user_upserted":
    case "user_deleted": {
      return "users.events";
    }
    case "membership_upserted":
    case "membership_deleted": {
      return "memberships.events";
    }
    case "server_upserted":
    case "server_deleted": {
      return "servers.events";
    }
    case "servers_moved": {
      return "servers.move";
    }
    case "channel_upserted":
    case "channel_deleted": {
      return "channels.events";
    }
    case "message_upserted": {
      return "messages.events";
    }
    case "reactions_updated": {
      return "reactions.events";
    }
    case "profile_upserted": {
      return "profiles.events";
    }
    case "dm_channel_upserted":
    case "dm_channel_deleted": {
      return "dm-channels.events";
    }
    case "dm_membership_upserted":
    case "dm_membership_deleted": {
      return "dm-memberships.events";
    }
    case "presence_status_updated":
    case "chosen_presence_status_updated": {
      return "presence.status";
    }
    case "presence_typing_updated": {
      return "presence.typing";
    }
    case "read_positions_updated":
    case "read_positions_deleted":
    case "read_positions_stale": {
      return "read-positions.events";
    }
    case "thread_upserted":
    case "thread_deleted": {
      return "threads.events";
    }
  }
}

export type CapabilityIssue = {
  capability: string;
  offeredVersions: string[];
  supportedVersions: string[] | null;
  reason:
    | "unknown"
    | "missing"
    | "outdated-host"
    | "outdated-client"
    | "incompatible";
  message: string;
};

function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let i = 0; i < 4; i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function describeCapabilityIssue(
  capability: string,
  offeredVersions: readonly string[],
  supportedVersions: readonly string[] | null
): CapabilityIssue {
  let reason: CapabilityIssue["reason"] = "incompatible";
  let explanation = "incompatible versions";
  if (supportedVersions === null) {
    reason = "unknown";
    explanation = "compatibility details unavailable";
  } else if (supportedVersions.length === 0) {
    reason = "missing";
    explanation = "capability missing";
  } else if (offeredVersions.length > 0) {
    if (
      supportedVersions.every((host) =>
        offeredVersions.every((client) => compareVersions(host, client) < 0)
      )
    ) {
      reason = "outdated-host";
      explanation = "host needs updating";
    } else if (
      offeredVersions.every((client) =>
        supportedVersions.every((host) => compareVersions(client, host) < 0)
      )
    ) {
      reason = "outdated-client";
      explanation = "client needs updating";
    }
  }
  const details =
    supportedVersions === null
      ? ""
      : ` (client offers ${offeredVersions.join(", ") || "none"}; host supports ${supportedVersions.join(", ") || "none"})`;
  return {
    capability,
    offeredVersions: [...offeredVersions],
    supportedVersions:
      supportedVersions === null ? null : [...supportedVersions],
    reason,
    message: `${capability}: ${explanation}${details}`,
  };
}
